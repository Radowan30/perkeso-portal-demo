import time
from llm import embed_client as emb, ollama_client
from features import pair_features
from scorer import score as lgbm_score
import vectorstore, keyword_index, db
import trace as tracelog


def _qtext(profile: dict) -> str:
    return (profile.get("profile_text", "") + " " + " ".join(profile.get("skills", []))).strip() \
        or (profile.get("title", "") + " " + " ".join(profile.get("skills", [])))


def _rrf(id_lists, k: int = 60):
    """Reciprocal-Rank Fusion of several ranked id lists → one fused id order."""
    scores = {}
    for ids in id_lists:
        for rank, _id in enumerate(ids):
            scores[_id] = scores.get(_id, 0.0) + 1.0 / (k + rank + 1)
    return [i for i, _ in sorted(scores.items(), key=lambda x: x[1], reverse=True)]


def _fetch(collection: str, _id):
    return db.get_job(_id) if collection == "jobs" else db.get_seeker(_id)


def match(direction: str, query_profile: dict, top_n: int = 6):
    """SYNCHRONOUS — all blocking work, no LLM. Call from a sync FastAPI endpoint so
    it runs in a threadpool. direction = 'seeker_to_jobs' | 'employer_to_candidates'."""
    t0 = time.monotonic()
    collection = "jobs" if direction == "seeker_to_jobs" else "seekers"
    qtext = _qtext(query_profile)

    # 1) hybrid retrieve: dense (Qdrant, bge-m3) + keyword (BM25S), fused by RRF → ids
    dense_ids = vectorstore.dense_ids(collection, qtext, limit=15)
    kw_ids = keyword_index.search(collection, qtext, k=15)
    fused_ids = _rrf([dense_ids, kw_ids])[:15]

    # 2) fetch full records from Postgres, then rerank the shortlist (cross-encoder)
    cands = [c for c in (_fetch(collection, i) for i in fused_ids) if c]
    cand_texts = [f"{c.get('title') or c.get('name','')} {' '.join(c.get('skills', []))}" for c in cands]
    rr = emb.rerank(qtext, cand_texts) if cand_texts else []
    order = sorted(range(len(cands)), key=lambda i: rr[i] if i < len(rr) else 0.0, reverse=True)[:12]

    # 3) explicit features + 4) LightGBM (LambdaMART) score, per candidate
    scored = []
    for i in order:
        cand = cands[i]
        pf = pair_features(cand, query_profile) if direction == "seeker_to_jobs" \
            else pair_features(query_profile, cand)
        scored.append((cand, lgbm_score(pf["vector"]), pf))

    scored.sort(key=lambda x: x[1], reverse=True)
    out = []
    for cand, sc, pf in scored[:top_n]:
        out.append({
            "id": cand.get("id"), "title": cand.get("title"), "name": cand.get("name"),
            "company": cand.get("company"), "loc_lat": cand.get("lat"), "loc_lng": cand.get("lng"),
            "mode": cand.get("mode"), "salaryLo": cand.get("salary_lo"), "salaryHi": cand.get("salary_hi"),
            "masco": cand.get("masco"), "skills": cand.get("skills", []),
            "score": sc, "placement": max(20, min(95, sc - 4)),  # simple placement-probability read
            "features": pf["features"], "matched": pf["matched"],
            "missing": pf["missing"], "distance_km": pf["distance_km"],
        })

    tracelog.log(feature="match", lane="local", model="bge-m3+bm25s+bge-reranker+lightgbm",
                 ms=int((time.monotonic() - t0) * 1000), grounded=True, direction=direction)
    return out


async def explain(title: str, matched: list, missing: list, distance_km: float, features: dict) -> str:
    """Lazy 'why-it-fits' — generated on demand when a user opens a card, so a match
    request never waits on the 32B model. SEA-LION narrates ONLY the computed facts;
    it invents no numbers (the golden rule)."""
    facts = (f"Kemahiran sepadan: {', '.join(matched) or 'sedikit'}. "
             f"Jurang: {', '.join(missing) or 'tiada ketara'}. "
             f"Jarak: {distance_km}km. "
             f"Pertindihan kemahiran {round(features.get('skill_overlap', 0)*100)}%, "
             f"kesesuaian pengalaman {round(features.get('exp_fit', 0)*100)}%.")
    messages = [
        {"role": "system", "content": "Anda BotCounsellor. Tulis 1-2 ayat 'kenapa ia sesuai' berdasarkan HANYA "
                                      "fakta yang diberi. Jangan cipta nombor baharu."},
        {"role": "user", "content": f"Jawatan: {title}. Fakta: {facts}"},
    ]
    try:
        return await ollama_client.chat("sealion", messages)
    except Exception:
        return "Peranan ini sepadan dengan kemahiran dan lokasi anda berdasarkan ciri yang dikira."

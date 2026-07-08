import bm25s
import db

_INDEX = {}  # collection -> {"ids": [...], "retriever": BM25 | None}


def _job_text(j):
    return f"{j['title']} {j.get('company','')} {j.get('description','')} {' '.join(j.get('skills', []))}"

def _seeker_text(s):
    return f"{s.get('profile_text','')} {' '.join(s.get('skills', []))}"


def rebuild(collection: str):
    rows = db.all_jobs() if collection == "jobs" else db.all_seekers()
    ids = [r["id"] for r in rows]
    texts = [(_job_text(r) if collection == "jobs" else _seeker_text(r)) for r in rows]
    if not ids:
        _INDEX[collection] = {"ids": [], "retriever": None}; return
    retriever = bm25s.BM25()
    retriever.index(bm25s.tokenize(texts, stopwords="en"))
    _INDEX[collection] = {"ids": ids, "retriever": retriever}


def search(collection: str, query: str, k: int = 25) -> list:
    idx = _INDEX.get(collection)
    if not idx or not idx["ids"]:
        return []
    k = min(k, len(idx["ids"]))
    results, _ = idx["retriever"].retrieve(bm25s.tokenize(query, stopwords="en"), k=k)
    # results is shape (1, k) of CORPUS INDICES → map to ids (verified in bm25s docs)
    return [idx["ids"][i] for i in results[0]]

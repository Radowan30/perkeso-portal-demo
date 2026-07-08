import time
import json
import asyncio
from fastapi import FastAPI
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

app = FastAPI(title="PERKESO AI Service")


@app.get("/health")
def health():
    return {"status": "ok", "service": "perkeso-ai", "time": time.strftime("%H:%M:%S")}


import trace as tracelog

@app.get("/ai/traces")
def traces():
    return tracelog.recent(50)


from router import route
from grounding import build_context, check_grounded
from llm import ollama_client
from llm.anthropic_client import generate as cloud_generate
import trace as tracelog


class ChatRequest(BaseModel):
    message: str
    history: list = []          # [{"role":"user"/"assistant","content":"..."}]
    has_profile: bool = False   # true when a signed-in user is chatting


def _sse(obj: dict) -> str:
    return f"data: {json.dumps(obj, ensure_ascii=False)}\n\n"


def _system_prompt(context: str) -> str:
    return (
        "Anda ialah BotCounsellor, pembantu kerjaya AI PERKESO. "
        "Jawab dalam bahasa pengguna (BM/EN/Mandarin/Tamil, termasuk Manglish). "
        "PENTING: gunakan HANYA nombor/fakta daripada BUKTI di bawah. "
        "Jangan cipta gaji, peratusan atau statistik yang tiada dalam bukti. "
        "Ringkas, mesra dan membantu.\n\nBUKTI:\n" + context
    )


@app.post("/ai/chat")
async def chat(req: ChatRequest):
    async def stream():
        t0 = time.monotonic()
        decision = route(req.message, has_profile=req.has_profile)
        context, evidence = build_context(req.message)
        system = _system_prompt(context)
        yield _sse({"type": "start", "lane": decision["lane"]})

        full = ""
        try:
            if decision["lane"] == "local":
                messages = [{"role": "system", "content": system}] + req.history + \
                           [{"role": "user", "content": req.message}]
                async for piece in ollama_client.chat_stream(decision["model_key"], messages):
                    full += piece
                    yield _sse({"type": "delta", "text": piece})
            else:
                # Cloud lane (non-personal only). Non-streaming; emit word-by-word.
                text = await asyncio.to_thread(cloud_generate, system, req.message)
                for word in text.split(" "):
                    full += word + " "
                    yield _sse({"type": "delta", "text": word + " "})
                    await asyncio.sleep(0.02)
        except Exception as e:
            yield _sse({"type": "delta", "text": "Maaf, perkhidmatan AI tidak tersedia sekarang."})
            full = full or "error"

        grounded = check_grounded(full, context)
        tracelog.log(feature="botcounsellor", lane=decision["lane"],
                     model=decision["model_key"] if decision["lane"] == "local" else "claude-opus-4-8",
                     ms=int((time.monotonic() - t0) * 1000), grounded=grounded)
        yield _sse({"type": "done", "evidence": evidence, "grounded": grounded})

    return StreamingResponse(stream(), media_type="text/event-stream")


from llm import ollama_client
import trace as tracelog


class CvParseRequest(BaseModel):
    text: str


_CV_SCHEMA = {
    "type": "object",
    "properties": {
        "name": {"type": "string"},
        "email": {"type": "string"},
        "phone": {"type": "string"},
        "location": {"type": "string"},
        "skills": {"type": "array", "items": {
            "type": "object",
            "properties": {"t": {"type": "string"},
                           "c": {"type": "string", "enum": ["tech", "soft", "cert"]}},
            "required": ["t", "c"]}},
        "experience": {"type": "array", "items": {
            "type": "object",
            "properties": {"title": {"type": "string"}, "company": {"type": "string"},
                           "period": {"type": "string"}},
            "required": ["title"]}},
        "education": {"type": "array", "items": {
            "type": "object",
            "properties": {"degree": {"type": "string"}, "institution": {"type": "string"},
                           "year": {"type": "string"}},
            "required": ["degree"]}},
        "languages": {"type": "array", "items": {"type": "string"}},
        "years_experience": {"type": "integer"},
        "education_level": {"type": "integer",
                            "description": "0 none,1 SPM/cert,2 diploma,3 degree,4 master,5 phd"}
    },
    "required": ["skills", "experience", "education"]
}


def _cv_strength(d: dict) -> int:
    """COMPUTED score (a matchmaker-style truth), not invented by the LLM."""
    skills = d.get("skills", [])
    yrs = d.get("years_experience", 0) or 0
    edu = d.get("education_level", 0) or 0
    s = 28 + min(38, len(skills) * 2.4) + min(16, yrs * 4) + edu * 5
    if d.get("email"): s += 3
    if d.get("phone"): s += 3
    if d.get("experience"): s += 4
    return max(38, min(100, round(s)))


def _cv_tips(d: dict) -> list:
    tips = []
    if not any(s.get("c") == "soft" for s in d.get("skills", [])):
        tips.append("Serlahkan kemahiran insaniah (cth: Kepimpinan, Komunikasi).")
    if not any(s.get("c") == "cert" for s in d.get("skills", [])):
        tips.append("Senaraikan sijil profesional (cth: AWS, ACCA) jika ada.")
    if not d.get("experience"):
        tips.append("Nyatakan pengalaman kerja dengan julat tarikh.")
    return tips


_CATS = {"tech", "soft", "cert"}
def _clean_skills(skills) -> list:
    """The LLM occasionally mis-structures a skill as {t:'tech', c:'Python'} (name/category
    swapped) or leaves the name empty. Repair the swap when possible, else drop the entry —
    so the UI never shows a junk 'tech'/'soft'/'cert' chip. De-dupes by name."""
    out, seen = [], set()
    for s in (skills or []):
        if not isinstance(s, dict):
            continue
        t = (s.get("t") or "").strip()
        c = (s.get("c") or "").strip().lower()
        if t.lower() in _CATS:                      # name field holds a category
            if c and c not in _CATS:                # ...and category field holds the real name -> swap
                t, c = c, (s.get("t") or "").strip().lower()
            else:
                continue                            # unrecoverable -> drop
        if not t:
            continue
        if c not in _CATS:
            c = "tech"
        key = t.lower()
        if key in seen:
            continue
        seen.add(key)
        out.append({"t": t, "c": c})
    return out


@app.post("/ai/cv-parse")
async def cv_parse(req: CvParseRequest):
    t0 = time.monotonic()
    year = time.strftime("%Y")
    messages = [
        {"role": "system", "content": "Anda mengekstrak data resume berstruktur. "
                                       "Kembalikan JSON sahaja mengikut skema. "
                                       "Kelaskan setiap kemahiran sebagai tech/soft/cert. "
                                       f"Tahun semasa ialah {year}. Kira 'years_experience' sebagai JUMLAH "
                                       "tahun pengalaman kerja merentas SEMUA jawatan (guna tahun semasa untuk "
                                       "jawatan 'Kini'/'Present'; bundarkan ke integer terdekat, minimum 0). "
                                       "Tetapkan 'education_level': 0=tiada, 1=SPM/sijil, 2=diploma, 3=ijazah, "
                                       "4=sarjana, 5=PhD."},
        {"role": "user", "content": "Ekstrak data daripada resume ini:\n\n" + req.text},
    ]
    raw = await ollama_client.chat("sealion", messages, fmt=_CV_SCHEMA)
    d = json.loads(raw)
    d["skills"] = _clean_skills(d.get("skills"))   # drop/repair malformed skill chips
    # Add COMPUTED fields expected by the UI:
    d["strength"] = _cv_strength(d)
    d["tips"] = _cv_tips(d)
    d["expYears"] = d.get("years_experience", 0)
    d["eduLevel"] = d.get("education_level", 0)
    d["langs"] = d.get("languages", [])
    tracelog.log(feature="cv-parser", lane="local", model="sealion",
                 ms=int((time.monotonic() - t0) * 1000), grounded=True)
    return d


from llm import ollama_client
import trace as tracelog


class ResumeWriteRequest(BaseModel):
    section: str            # "summary" or "bullets"
    profile: dict           # { name, title, skills:[...], experience:[...] }
    lang: str = "BM"        # "BM" (Bahasa Malaysia) or "EN" (English)


@app.post("/ai/resume-write")
async def resume_write(req: ResumeWriteRequest):
    t0 = time.monotonic()
    p = req.profile
    en = (req.lang or "BM").upper() == "EN"
    title = p.get("title", "profesional")
    skills = ", ".join(p.get("skills", [])[:6])
    if req.section == "summary":
        schema = {"type": "object", "properties": {"text": {"type": "string"}}, "required": ["text"]}
        if en:
            ask = (f"Write a professional résumé summary (2-3 sentences) in ENGLISH for a {title} "
                   f"with skills {skills}. Return JSON {{\"text\": ...}}.")
            sysmsg = "You are an ATS-friendly résumé writer. Write in English. Return JSON only."
        else:
            ask = (f"Tulis ringkasan resume profesional (2-3 ayat) dalam BAHASA MALAYSIA untuk {title} "
                   f"dengan kemahiran {skills}. Kembalikan JSON {{\"text\": ...}}.")
            sysmsg = "Anda penulis resume ATS-friendly. Tulis dalam Bahasa Malaysia. Kembalikan JSON sahaja."
    else:  # bullets
        schema = {"type": "object", "properties": {"bullets": {"type": "array", "items": {"type": "string"}}},
                  "required": ["bullets"]}
        if en:
            ask = (f"Write 3 strong résumé achievement bullet points in ENGLISH for the role of {title}. "
                   f"Return JSON {{\"bullets\": [...]}}.")
            sysmsg = "You are an ATS-friendly résumé writer. Write in English. Return JSON only."
        else:
            ask = (f"Tulis 3 bullet pencapaian resume yang kuat dalam BAHASA MALAYSIA untuk peranan {title}. "
                   f"Kembalikan JSON {{\"bullets\": [...]}}.")
            sysmsg = "Anda penulis resume ATS-friendly. Tulis dalam Bahasa Malaysia. Kembalikan JSON sahaja."
    messages = [
        {"role": "system", "content": sysmsg},
        {"role": "user", "content": ask},
    ]
    raw = await ollama_client.chat("sealion", messages, fmt=schema)
    data = json.loads(raw)
    tracelog.log(feature="resume-writer", lane="local", model="sealion",
                 ms=int((time.monotonic() - t0) * 1000), grounded=True)
    return data


import seed, db, vectorstore, keyword_index, matcher, scorer, train_matcher
# (Matching is ALWAYS personal → local model only; there is no lane decision to make here,
#  so no pii_gate import is needed. `BaseModel` comes from the Phase 1.5 canonical imports.)

# Startup: (1) make sure the ranking model exists, (2) seed Postgres + (re)build the
# in-memory Qdrant + BM25S indexes. Both steps are BEST-EFFORT (wrapped in try/except)
# so the service still BOOTS if Ollama/Postgres are momentarily down — chat/parser keep
# working and matching simply degrades until you hit /ai/reseed.
# (`@app.on_event` is deprecated in favour of a `lifespan` handler; swap it when you
#  refactor the Phase-1 app factory. Wrapping the body already prevents boot-abort.)
@app.on_event("startup")
def _startup():
    # (1) Bootstrap the LambdaMART model on first boot if it isn't trained yet. Training
    #     is the canonical OFFLINE step (Task 8.5); this is just a safety net so a fresh
    #     checkout never 500s. Deterministic (seed=42), ~2s, first boot only.
    if not scorer._PATH.exists():
        try:
            train_matcher.main()
        except Exception as e:
            print(f"[startup] model bootstrap failed: {e}")
    # (2) Seed Postgres + rebuild the in-memory indexes (needs Postgres + Ollama up).
    try:
        seed.run()
    except Exception as e:
        print(f"[startup] seed/index skipped (is Postgres/Ollama up?): {e}")


@app.post("/ai/reseed")
def reseed():
    """Manual retry of seeding+indexing if startup ran before Postgres/Ollama were up."""
    seed.run()
    return {"ok": True, "jobs": len(db.all_jobs()), "seekers": len(db.all_seekers())}


class JobIn(BaseModel):
    title: str
    description: str = ""
    company: str = ""
    skills: list = []
    salary_lo: int = 0
    salary_hi: int = 0
    mode: str = "Hibrid"
    masco: str = ""
    lat: float = 3.14
    lng: float = 101.69


@app.post("/ai/jobs")
def create_job(job: JobIn):
    jid = db.add_job(job.dict())
    j = db.get_job(jid)
    text = f"{j['title']} {j.get('company','')} {j.get('description','')} {' '.join(j.get('skills',[]))}"
    vectorstore.index("jobs", jid, text)        # embed + index in Qdrant immediately
    keyword_index.rebuild("jobs")               # refresh the BM25S index so it's matchable now
    return {"id": jid, "indexed": True}


@app.get("/ai/jobs")
def list_jobs():
    return db.all_jobs()


class MatchJobsRequest(BaseModel):
    skills: list = []
    years: int = 0
    salary_expectation: int = 0
    profile_text: str = ""
    lat: float = 3.14
    lng: float = 101.69


# SYNC `def` (not async): FastAPI runs it in a threadpool, so the blocking match
# pipeline never freezes the event loop.
@app.post("/ai/match/jobs")
def match_jobs(req: MatchJobsRequest):
    return {"results": matcher.match("seeker_to_jobs", req.dict())}


class MatchCandidatesRequest(BaseModel):
    title: str = ""
    skills: list = []
    salary_lo: int = 0
    salary_hi: int = 0
    lat: float = 3.14
    lng: float = 101.69


@app.post("/ai/match/candidates")
def match_candidates(req: MatchCandidatesRequest):
    return {"results": matcher.match("employer_to_candidates", req.dict())}


# Lazy "why-it-fits": the front-end calls this ONCE, when a user opens a match card,
# passing back the already-computed facts. `async` because it awaits the 32B model.
class WhyRequest(BaseModel):
    title: str = ""
    matched: list = []
    missing: list = []
    distance_km: float = 0.0
    features: dict = {}


@app.post("/ai/match/why")
async def match_why(req: WhyRequest):
    text = await matcher.explain(req.title, req.matched, req.missing, req.distance_km, req.features)
    return {"whyItFits": text}


import os, tempfile
from fastapi import UploadFile, File       # File uploads need `python-multipart` (Task 9.0)
import doc_readers, skill_extractor
try:
    import voice                            # optional — only needed for audio résumés
except Exception:
    voice = None

_AUDIO_EXT = {"wav", "mp3", "m4a", "ogg", "flac", "webm"}


@app.post("/ai/cv-parse-file")
async def cv_parse_file(file: UploadFile = File(...)):
    """Upload a PDF/DOCX or a voice recording -> structured résumé JSON.
    Same output shape as /ai/cv-parse, so the front-end renders it identically."""
    t0 = time.monotonic()
    data = await file.read()
    name = file.filename or "upload"
    ext = name.lower().rsplit(".", 1)[-1] if "." in name else ""

    # 1) save the upload to a temp file (readers + Whisper take a path)
    with tempfile.NamedTemporaryFile(delete=False, suffix="." + ext if ext else "") as tmp:
        tmp.write(data); path = tmp.name
    try:
        # 2) READ -> text  (Whisper for voice; Docling/pypdf/docx2txt for documents)
        if ext in _AUDIO_EXT:
            if voice is None:
                return {"error": "Transkripsi suara tidak tersedia di pelayan ini."}
            text = voice.transcribe(path); source = "malaysian-whisper"
        else:
            text = doc_readers.read_document(path, name); source = "docling/pypdf/docx2txt"
    finally:
        try: os.remove(path)
        except Exception: pass

    if not text.strip():
        return {"error": "Tiada teks boleh diekstrak daripada fail ini."}

    # 3) spaCy NER hints  +  4) SEA-LION structured extraction (reuse the 3B schema)
    try: hints = skill_extractor.ner_hints(text)
    except Exception: hints = {}
    year = time.strftime("%Y")
    messages = [
        {"role": "system", "content": "Anda mengekstrak data resume berstruktur. Kembalikan JSON sahaja "
                                       "mengikut skema. Kelaskan setiap kemahiran sebagai tech/soft/cert. "
                                       f"Tahun semasa ialah {year}. Kira 'years_experience' sebagai JUMLAH tahun "
                                       "pengalaman kerja merentas SEMUA jawatan (guna tahun semasa untuk 'Kini'). "
                                       "Tetapkan 'education_level' 0-5."},
        {"role": "user", "content": "Ekstrak data daripada resume ini:\n\n"
                                    + text[:12000] + skill_extractor.hints_text(hints)},
    ]
    raw = await ollama_client.chat("sealion", messages, fmt=_CV_SCHEMA)
    d = json.loads(raw)
    d["skills"] = _clean_skills(d.get("skills"))   # drop/repair malformed skill chips
    # same COMPUTED fields the UI expects (reused from Task 3B):
    d["strength"] = _cv_strength(d); d["tips"] = _cv_tips(d)
    d["expYears"] = d.get("years_experience", 0); d["eduLevel"] = d.get("education_level", 0)
    d["langs"] = d.get("languages", []); d["_source"] = source
    reader = "malaysian-whisper" if source == "malaysian-whisper" else "docling/pypdf/docx2txt"
    tracelog.log(feature="cv-parser-file", lane="local", model=reader + "+spacy+sealion",
                 ms=int((time.monotonic() - t0) * 1000), grounded=True)
    return d


@app.post("/ai/transcribe")
async def transcribe_audio(file: UploadFile = File(...)):
    """Voice input -> text via the local Malaysian Whisper (faster-whisper). Sovereign:
    the audio is transcribed on PERKESO's own server and immediately discarded. Powers
    BotCounsellor voice input, voice search, and voice-résumé recording.
    VOICE ONLY; video résumés remain out of scope."""
    t0 = time.monotonic()
    if voice is None:
        return {"text": "", "error": "Transkripsi suara tidak tersedia di pelayan ini."}
    data = await file.read()
    name = file.filename or "voice.webm"
    ext = name.lower().rsplit(".", 1)[-1] if "." in name else "webm"
    with tempfile.NamedTemporaryFile(delete=False, suffix="." + ext) as tmp:
        tmp.write(data); path = tmp.name
    try:
        text = voice.transcribe(path)
    except Exception:
        text = ""
    finally:
        try: os.remove(path)
        except Exception: pass
    tracelog.log(feature="voice-transcribe", lane="local", model="malaysian-whisper",
                 ms=int((time.monotonic() - t0) * 1000), grounded=True)
    return {"text": text}

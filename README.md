# Portal Pekerjaan PERKESO — AI Proof-of-Concept

A working, **spec-faithful** proof-of-concept for the PERKESO national employment portal
(*Portal Pekerjaan PERKESO / SOCSO Employment Portal*). It takes the frozen visual prototype
and wires its buttons to a **real, open-source, sovereign AI stack** — the exact components
named in the architecture proposal (SEA-LION v4, BGE-M3, Qdrant, BM25S, a BGE reranker,
LightGBM, Docling, Malaysian Whisper, spaCy, PostgreSQL).

Everything runs **locally / on-premises** — no Docker, no licence fees, and (with no cloud key)
no data ever leaves the machine. The same technology and stack are designed to run on
**PERKESO-owned hardware** in production.

> **Scope:** this is Milestone-0. It is a live, end-to-end working prototype; some pieces are
> deliberate Milestone-0 stand-ins (see [Honest scope](#honest-scope)). It runs today on a
> single developer workstation.

---

## Table of contents

1. [What it does (AI features)](#what-it-does-ai-features)
2. [Architecture at a glance](#architecture-at-a-glance)
3. [Prerequisites](#prerequisites)
4. [Setup — step by step](#setup--step-by-step)
5. [Running the app](#running-the-app)
6. [How it's implemented](#how-its-implemented)
7. [Project structure](#project-structure)
8. [Configuration reference](#configuration-reference)
9. [Troubleshooting](#troubleshooting)
10. [Honest scope](#honest-scope)

---

## What it does (AI features)

| Feature | Layer | What it does |
|---|---|---|
| **BotCounsellor** | L4 | Multilingual (BM · EN · 中文 · தமிழ்) career/salary chatbot. Streams live from SEA-LION v4 over Server-Sent Events, answers **only** from supplied evidence, shows evidence chips. Supports **voice input**. |
| **AI job matching** | L3 | Deterministic matchmaker: BGE-M3 semantic search + BM25S keyword search (RRF-fused) → BGE reranker → **LightGBM (LambdaMART)** computes an auditable match % from 4 explicit features (skill overlap, experience, salary fit, distance). SEA-LION only **narrates** the numbers — it never invents them. |
| **Résumé parser** | L2 | Reads a real **PDF / Word / voice** résumé on the server (Docling · pypdf · docx2txt for documents; faster-whisper + Malaysian Whisper for voice), then spaCy NER + SEA-LION extract structured skills / experience / education. |
| **AI résumé maker** | L4 | 5-step wizard: SEA-LION drafts a professional summary + achievement bullets, in BM or English. |
| **Employer tools** | L3/L4 | JD writer + MASCO mapping, candidate matching (same deterministic engine, reversed), interview-question generator. |
| **Voice input** | L2 | Speak into the BotCounsellor, the job search, or the résumé uploader; the local Malaysian Whisper transcribes it on-prem. The transcription lands in the box for you to review, then you send it. |
| **Admin / sovereignty** | L1/L5 | A deterministic PII gate keeps personal data local; the AI-activity trace log shows, per request, that it was handled `LOCAL`. |

The central design rule (**two specialists**): a deterministic engine **computes** the numbers
(auditable, reproducible); the language model only **writes the words** (grounded, fact-checked).

---

## Architecture at a glance

A request flows left → right. Everything except the optional cloud lane runs on one machine.

```
┌──────────────┐   HTTPS/SSE   ┌──────────────┐    HTTP     ┌───────────────┐   local   ┌──────────────────────────┐
│  ① CLIENT    │──────────────▶│  ② GATEWAY   │────────────▶│ ③ AI SERVICE  │──────────▶│ ④ LOCAL MODELS & DATA    │
│  React+Vite  │               │  Express     │             │  FastAPI      │           │  Ollama → SEA-LION v4     │
│  (browser)   │◀──────────────│  Node :4000  │◀────────────│  Python :8000 │           │           + BGE-M3        │
└──────────────┘   HTML/JSON   └──────────────┘   JSON/SSE  └───────────────┘           │  Qdrant (embedded)        │
                                                                                        │  BM25S · LightGBM         │
                                                                                        │  faster-whisper (Whisper) │
                                                                                        │  Docling·pypdf·docx2txt   │
                                                                                        │  spaCy · PostgreSQL       │
                                                                                        └──────────────────────────┘
```

**Ports**

| Port | Service | Notes |
|---|---|---|
| `5173` | Vite dev server (client) | dev only; proxies `/api` → 4000 |
| `4000` | Express gateway (`server/`) | serves the built client **and** `/api/*`; streams chat SSE |
| `8000` | FastAPI AI service (`server-ai/`) | all AI logic |
| `11434` | Ollama | serves SEA-LION v4 + BGE-M3 |
| `5432` | PostgreSQL | system of record |
| — | Qdrant | **embedded in-process** (no port); re-indexed on startup |

- **Client → Gateway:** the browser only ever talks to the gateway. No AI keys reach the browser.
- **Gateway → AI service:** a thin proxy. It forwards JSON, streams SSE for chat, and (for the
  built app) serves `client/dist` with an SPA fallback so the whole thing is one origin.
- **AI service → models/data:** talks to Ollama (HTTP), PostgreSQL (pg8000), and runs Qdrant,
  BM25S, LightGBM, faster-whisper, Docling and spaCy **in-process**.

---

## Prerequisites

Install these first (all free, all cross-platform):

| Tool | Version | Why |
|---|---|---|
| **Node.js** | 18+ (tested on 22) | client build + Express gateway |
| **Python** | 3.11+ | FastAPI AI service |
| **PostgreSQL** | 16 or 17 | system of record |
| **Ollama** | latest — <https://ollama.com/download> | serves the local LLM + embeddings |
| **Git** | any | clone the repo |

**Disk & memory:** budget **~25–30 GB** free (SEA-LION ~20 GB, Malaysian Whisper ~1.5 GB source +
~770 MB converted, BGE-M3 ~1.2 GB, Docling layout models a few hundred MB, Python/Node deps a few GB).
The 32B model runs fastest with a capable GPU but **also runs on CPU** (just slower).

You do **not** need Docker, and you do **not** need ffmpeg (faster-whisper decodes audio via a
bundled PyAV).

---

## Setup — step by step

Clone the repo, then follow the four parts in order. Copy-paste each block.

```bash
git clone https://github.com/Radowan30/perkeso-portal-demo.git
cd perkeso-portal-demo
```

### Part 1 — Ollama + models (the LLM and embeddings)

1. Install Ollama and make sure it's running (`ollama --version`).
2. Pull the two models named in the spec (this takes a while — ~21 GB total):

```bash
ollama pull aisingapore/Qwen-SEA-LION-v4-32B-IT:latest   # the main language model (SEA-LION v4)
ollama pull bge-m3                                        # multilingual embeddings (BGE-M3)
```

Ollama serves them on `http://localhost:11434`. Leave it running.

### Part 2 — PostgreSQL (system of record)

Create the role and database the AI service expects (they must match `POSTGRES_DSN`, which
defaults to `postgresql://perkeso:perkeso@localhost:5432/perkeso`):

```bash
# using the postgres superuser (adjust -U / host as needed for your install)
psql -U postgres -c "CREATE ROLE perkeso WITH LOGIN PASSWORD 'perkeso';"
psql -U postgres -c "CREATE DATABASE perkeso OWNER perkeso;"
```

You **don't** need to create any tables — the AI service creates and seeds them automatically
on first boot (see [How it's implemented](#the-ai-service-server-ai)).

### Part 3 — AI service (`server-ai/`, FastAPI)

```bash
cd server-ai

# 3a) create + activate a virtual environment
python -m venv .venv
# Windows (PowerShell):   .venv\Scripts\Activate.ps1
# Windows (cmd):          .venv\Scripts\activate.bat
# macOS / Linux:          source .venv/bin/activate

# 3b) install the Python dependencies (large: pulls PyTorch CPU, Docling, faster-whisper, …)
pip install -r requirements.txt

# 3c) download the spaCy multilingual NER model
python -m spacy download xx_ent_wiki_sm

# 3d) convert the Malaysian Whisper model to the faster-whisper (CTranslate2) format — ONE TIME.
#     Downloads the mesolitica model (~1.5 GB) and writes a quantized int8 model into models/ (~770 MB).
ct2-transformers-converter --model mesolitica/malaysian-whisper-medium \
  --output_dir models/malaysian-whisper-ct2 --quantization int8 \
  --copy_files tokenizer.json preprocessor_config.json

# 3e) create your local env file (safe defaults; no secrets required)
cp .env.example .env      # Windows PowerShell: Copy-Item .env.example .env
```

> **First `pip install` is heavy** (PyTorch, Docling, Transformers). This is normal. The first
> time you parse a PDF, Docling also downloads its layout models (a few hundred MB).

Run the AI service (keep the venv active):

```bash
python -m uvicorn main:app --port 8000
```

On first boot it **auto-trains** the LightGBM ranking model (if `match_model.txt` is missing,
~2 s, deterministic), then **seeds** PostgreSQL with sample jobs/seekers and builds the in-memory
**Qdrant + BM25S** indexes. If Postgres or Ollama weren't up yet, it boots anyway and you can
re-run seeding with `POST http://localhost:8000/ai/reseed`.

### Part 4 — Gateway + client (Node)

Open a **second terminal** for the gateway:

```bash
cd server
npm install
cp .env.example .env       # points at the AI service on :8000
npm start                  # Express gateway on http://localhost:4000
```

Open a **third terminal** for the client. You have two options:

```bash
cd client
npm install

# Option A — dev server with hot reload (recommended while developing):
npm run dev                # http://localhost:5173  (proxies /api → :4000)

# Option B — production build served by the gateway (single origin):
npm run build              # outputs client/dist/, which server/ serves at http://localhost:4000
```

---

## Running the app

- **Dev:** browser → **http://localhost:5173** (Vite) → `/api` proxied to the gateway (:4000) → AI service (:8000).
- **Built / single origin:** run `npm run build` in `client/`, then open **http://localhost:4000**
  (Express serves both the UI and the API — this is also what you'd expose through a tunnel).

**Log in (demo auth):** the prototype uses client-side demo authentication. On the landing page
open **Log Masuk** and click a demo role — **Pencari** (jobseeker), **Majikan** (employer) or
**Admin** — or sign in with the demo accounts using password **`demo1234`**.

**Try each feature:**
- *Pencari →* **Padanan Kerja AI** → *Padankan* (real AI-ranked jobs; click one for the computed
  feature bars + "why it fits"). **Muat Naik Resume** → drop a PDF/Word/voice file or *Rakam resume
  suara*. **Bina Resume AI** → generate a summary. **BotCounsellor** (bubble) → ask by text or 🎙 voice.
- *Majikan →* JD writer + MASCO, **Padanan Calon AI**.
- *Admin →* System Health → AI-activity log (every request shows a green `LOCAL` badge).

---

## How it's implemented

### The three tiers

**① Client — `client/` (React 18 + Vite + Tailwind 3).**
The original single-file HTML prototype is preserved **verbatim**: each screen renders the frozen
section markup (raw-imported and injected) and runs a ported engine (`src/engine/portalEngine.js`)
on mount. The engine's buttons were rewired to call the real API via `src/api/aiClient.js`
(`postJson` for JSON, `streamChat` for SSE). Chart.js/Tailwind/Font Awesome are bundled at the
original versions. The visual theme is **frozen** — no colours, spacing or CSS were changed.

**② Gateway — `server/` (Express, CommonJS).**
A thin, secure Backend-for-Frontend on `:4000`:
- `routes/ai.js` — proxies `/api/ai/*` to the FastAPI service; **streams** the chat SSE
  passthrough; multipart passthrough for file/voice uploads (`/cv-parser-file`, `/transcribe`).
- `routes/jobs.js`, `routes/users.js` — supporting REST.
- `app.js` — mounts routers, and (for the built app) serves `client/dist` via `express.static`
  with an SPA fallback that skips `/api`. No AI keys ever reach the browser.

**③ AI service — `server-ai/` (FastAPI, Python).**
All AI logic lives here on `:8000`. It realises the proposal's **five layers**:

| Layer | Modules | What happens |
|---|---|---|
| **L1 · Entry & safety** | `pii_gate.py`, `router.py` | Deterministic **default-deny** PII gate decides local vs. cloud lane (personal data → always local). Config-driven fast-lane router. |
| **L2 · Understanding docs** | `doc_readers.py`, `voice.py`, `skill_extractor.py` | Docling (OCR off) + pypdf + docx2txt read documents (keeps the longer extraction); **faster-whisper** runs the converted Malaysian Whisper for voice; spaCy NER hints + SEA-LION extract structured skills. |
| **L3 · Matching engine** | `vectorstore.py`, `keyword_index.py`, `matcher.py`, `features.py`, `scorer.py`, `train_matcher.py` | BGE-M3 dense vectors in **Qdrant** + **BM25S** keyword search, **RRF-fused** → BGE reranker (fastembed/ONNX) → **LightGBM LambdaMART** scores 4 explicit features (skill overlap, experience, salary fit, Haversine distance). Fully reproducible. |
| **L4 · AI generation** | `main.py` (chat, résumé-write, JD, why-it-fits), `grounding.py` | SEA-LION v4 writes the human text, grounded on supplied evidence; a RAGAS-lite check blocks numbers it can't support. |
| **L5 · Data & learning** | `db.py`, `seed.py`, `trace.py` | PostgreSQL is the system of record; `trace.py` logs every AI request with its lane (`local`/`cloud`) for the admin health screen. |

`config.py` centralises every setting (env-driven). `main.py`'s startup hook auto-trains the
ranking model and seeds/indexes the data (best-effort, so the service still boots if Postgres or
Ollama are momentarily down).

### The two-specialist rule (why matching is trustworthy)

The match **score** is computed by LightGBM from explicit, inspectable features — the same inputs
always give the same number, explainable line-by-line. SEA-LION is only ever asked to **describe**
those numbers. This keeps a benefits-linked platform auditable: a model can't quietly change
someone's match score.

### Sovereignty

The PII gate is deterministic (regex + profile/doc rules), not an AI judgement. Résumés, signed-in
chats and job matching are always processed **on-premises (locally)** — the trace log shows
`lane=local`. With **no** `ANTHROPIC_API_KEY` set, even non-personal overflow falls back to the
local model, so nothing leaves the machine. The optional cloud lane is a **placeholder** for a
future Malaysian-hosted third-party API and is off unless a key is provided.

---

## Project structure

```
perkeso-portal-demo/
├── client/                     # ① React 18 + Vite frontend (frozen prototype UI)
│   ├── index.html
│   ├── vite.config.js          # dev server :5173, proxies /api → :4000
│   ├── tailwind.config.js
│   └── src/
│       ├── App.jsx             # React Router — one route per screen
│       ├── api/aiClient.js     # postJson + streamChat (SSE)
│       ├── engine/portalEngine.js  # ported demo logic; buttons call the real API
│       ├── markup/             # verbatim HTML partials (home, seeker, employer, chat, …)
│       ├── data/ · components/ · pages/
│       └── index.css
├── server/                     # ② Express gateway (Node, :4000)
│   ├── app.js                  # routers + static host + SPA fallback
│   ├── routes/ai.js            # proxy + SSE + multipart passthrough
│   ├── routes/{jobs,users}.js
│   └── .env.example
└── server-ai/                  # ③ FastAPI AI service (Python, :8000)
    ├── main.py                 # FastAPI app + all /ai/* endpoints + startup seed/train
    ├── config.py               # env-driven settings
    ├── pii_gate.py · router.py           # L1
    ├── doc_readers.py · voice.py · skill_extractor.py   # L2
    ├── vectorstore.py · keyword_index.py · matcher.py · features.py · scorer.py · train_matcher.py  # L3
    ├── grounding.py            # L4 fact-check
    ├── db.py · seed.py · trace.py        # L5
    ├── (match_model.txt)       # LightGBM model — auto-trained on first boot (git-ignored)
    ├── models/                 # converted Malaysian Whisper (git-ignored — see setup 3d)
    ├── requirements.txt
    └── .env.example
```

---

## Configuration reference

Both services read a local `.env` (copied from `.env.example`; **git-ignored**, never commit it).

**`server-ai/.env`**

| Variable | Default | Purpose |
|---|---|---|
| `OLLAMA_URL` | `http://localhost:11434` | Ollama endpoint |
| `SEALION_MODEL` | `aisingapore/Qwen-SEA-LION-v4-32B-IT:latest` | main LLM tag in Ollama |
| `ROUTER_URL` / `ROUTER_MODEL` | = SEA-LION | fast-lane router (swap to a small model later — no code change) |
| `EMBED_MODEL` | `bge-m3` | embeddings model in Ollama |
| `RERANK_MODEL` | `BAAI/bge-reranker-base` | reranker (fastembed/ONNX) |
| `QDRANT_LOCATION` | `:memory:` | embedded Qdrant; re-indexed on startup |
| `POSTGRES_DSN` | `postgresql://perkeso:perkeso@localhost:5432/perkeso` | Postgres connection |
| `WHISPER_MODEL` | `mesolitica/malaysian-whisper-medium` | HF source used for the one-time conversion |
| `WHISPER_CT2_DIR` | `models/malaysian-whisper-ct2` | converted model faster-whisper loads |
| `WHISPER_COMPUTE` | `int8` | CPU-friendly quantization |
| `SPACY_MODEL` | `xx_ent_wiki_sm` | multilingual NER |
| `DOCLING_ENABLED` / `DOCLING_OCR` | `true` / `false` | OCR off = fast, accurate for digital PDFs |
| `ANTHROPIC_API_KEY` | *(empty)* | **leave blank** to stay 100% local. Optional cloud-lane placeholder. **Never commit a real key.** |
| `CLOUD_LANE_ENABLED` | `true` | cloud lane is usable only if enabled **and** a key is present |

**`server/.env`**

| Variable | Default | Purpose |
|---|---|---|
| `AI_SERVICE_URL` | `http://localhost:8000` | where the gateway forwards `/api/ai/*` |

---

## Troubleshooting

- **Matching returns nothing / empty results** → Postgres or Ollama wasn't up when the AI service
  booted. Start them, then `POST http://localhost:8000/ai/reseed` (or restart the AI service).
- **`ct2-transformers-converter: command not found`** → activate the venv first (it's installed by
  `pip install -r requirements.txt` via faster-whisper/ctranslate2).
- **Voice does nothing / "no voice detected"** → the mic must be allowed in the browser, and the
  converted Whisper model must exist at `server-ai/models/malaysian-whisper-ct2/`. Re-run setup 3d.
- **Chat is slow** → the 32B SEA-LION model is large; expect a few seconds per response on CPU.
  A GPU (via Ollama) is much faster.
- **`npm run dev` UI can't reach the API** → make sure the gateway (`server/ npm start`) is running
  on :4000; Vite proxies `/api` there.
- **Ollama model not found** → re-check the exact tags in setup Part 1 (`ollama list`).

---

## Honest scope

Spec-exact in the PoC: SEA-LION v4, BGE-M3 + BGE reranker, LightGBM LambdaMART, Qdrant + BM25S,
PostgreSQL, the deterministic PII gate, MASCO mapping, Haversine GIS, and the full Layer-2
document + voice understanding.

Milestone-0 stand-ins (by design): Qdrant runs embedded (in-process) rather than as a separate
server; models are served via Ollama; the fast-lane router points at the main model for now
(a one-line swap); the ranking model learns from expert-defined examples (production learns from
real clicks); a lightweight answer fact-check stands in for full RAGAS; the cloud overflow lane is
a placeholder. **Voice input is live; read-aloud (text-to-speech) is not implemented. Video résumés
are out of scope** (voice/audio résumés are supported). Labour-market analytics, MyDigital ID
sign-on and mass notifications are out of scope for this milestone.

---

*Portal Pekerjaan PERKESO · AI Proof-of-Concept · Milestone 0. 100% open-source
(MIT / BSD / Apache / PostgreSQL licences). Built to run on PERKESO-owned hardware.*

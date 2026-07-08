/**
 * /api/ai — RESERVED ROUTES FOR THE PERKESO AI PROGRAMME
 * =============================================================================
 * NO AI LOGIC IS IMPLEMENTED HERE. Each route below is an empty stub that
 * returns 501 Not Implemented. They reserve one slot per AI agent/module from
 * the architecture proposal (PERKESO_AI_Architecture_Cost_Proposal.pdf), so the
 * future AI team can fill them in without re-shaping the API.
 *
 * The proposal's design keeps two specialists separate:
 *   • the MATCHING ENGINE (deterministic maths — auditable scores), and
 *   • the LANGUAGE MODEL (SEA-LION v4 — writes only from supplied evidence).
 * Every component is 100% open source; citizen data stays on PERKESO servers.
 *
 *  #   Agent / module            Layer  Open-source tech                  Powers (portal feature)
 *  --  ------------------------  -----  --------------------------------  ---------------------------------
 *  1   PII Gate                  L1     rule-based default-deny filter    privacy gate on every request
 *  2   Router (fast-lane)        L1     Qwen3-8B                          trivial vs substantive routing
 *  3   Document Parser           L2     Docling · pypdf · Malaysian       AI CV Parser / résumé upload
 *                                       Whisper
 *  4   Skill Extractor           L2     spaCy NER + LLM extraction        skills from CV free-text
 *  5   Matching Engine           L3     BGE-M3 · hybrid search ·          Job match %, candidate ranking
 *                                       reranker · LightGBM (det.)
 *  6   Taxonomy Mapper           L3     MASCO / NEC / NOSS / MQA          auto MASCO codes on jobs/JDs
 *  7   JD Writer                 L4     SEA-LION v4 (grounded, RAGAS)     employer Job-Description writer
 *  8   Career Pathway            L4     SEA-LION v4                       career pathway recommender
 *  9   BotCounsellor             L4     SEA-LION v4 (RAGAS checked)       chat career assistant
 *  10  Caseworker Assistant      L4     SEA-LION v4 + human review        EIS claimant officer support
 *  11  Feedback / Learning Loop  L5     LightGBM retrain · ClickHouse     nightly ranking improvement
 * =============================================================================
 */
const express = require('express');
const router = express.Router();

const AI_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

async function proxyJson(path, req, res) {
  try {
    const r = await fetch(`${AI_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body || {}),
    });
    const data = await r.json();
    res.status(r.status).json(data);
  } catch (e) {
    res.status(502).json({ error: 'AI service unavailable', detail: String(e) });
  }
}

// Helper: uniform "reserved, not built yet" response.
const reserved = (agent, tech, powers) => (req, res) =>
  res.status(501).json({
    error: 'Not Implemented',
    agent,
    tech,
    powers,
    note: 'Reserved AI-agent route. No AI logic is implemented in this milestone.',
  });

// ---- Layer 1 · Entry & safety -------------------------------------------------
// [1] PII Gate — rule-based default-deny filter; pins personal data on-prem.
router.post('/pii-gate', reserved('PII Gate', 'rule-based default-deny', 'privacy gate'));
// [2] Router — Qwen3-8B fast-lane vs full-model routing.
router.post('/router', reserved('Router', 'Qwen3-8B', 'request routing'));

// ---- Layer 2 · Document understanding ----------------------------------------
// [3] Résumé parser — JSON proxy to FastAPI (local model only).
router.post('/cv-parser', (req, res) => proxyJson('/ai/cv-parse', req, res));
// Résumé FILE upload (PDF/DOCX/voice) — stream the multipart body through to FastAPI.
router.post('/cv-parser-file', async (req, res) => {
  try {
    const upstream = await fetch(`${AI_URL}/ai/cv-parse-file`, {
      method: 'POST',
      headers: req.headers['content-type'] ? { 'content-type': req.headers['content-type'] } : {},
      body: req,            // forward the incoming request stream as-is
      duplex: 'half',       // required by Node 18+ fetch when body is a stream
    });
    const buf = Buffer.from(await upstream.arrayBuffer());
    res.status(upstream.status);
    res.set('content-type', upstream.headers.get('content-type') || 'application/json');
    res.send(buf);
  } catch (e) {
    res.status(502).json({ error: 'AI service unavailable', detail: String(e) });
  }
});
// Voice transcription (BotCounsellor voice input / voice search / voice résumé) —
// stream the multipart audio through to FastAPI's local Malaysian Whisper.
router.post('/transcribe', async (req, res) => {
  try {
    const upstream = await fetch(`${AI_URL}/ai/transcribe`, {
      method: 'POST',
      headers: req.headers['content-type'] ? { 'content-type': req.headers['content-type'] } : {},
      body: req,            // forward the incoming request stream as-is
      duplex: 'half',       // required by Node 18+ fetch when body is a stream
    });
    const buf = Buffer.from(await upstream.arrayBuffer());
    res.status(upstream.status);
    res.set('content-type', upstream.headers.get('content-type') || 'application/json');
    res.send(buf);
  } catch (e) {
    res.status(502).json({ error: 'AI service unavailable', detail: String(e) });
  }
});
// Résumé maker — JSON proxy to FastAPI (local model only).
router.post('/resume-writer', (req, res) => proxyJson('/ai/resume-write', req, res));
// Traces (for the admin System Health screen).
router.get('/traces', async (req, res) => {
  try { const r = await fetch(`${AI_URL}/ai/traces`); res.json(await r.json()); }
  catch (e) { res.json([]); }
});
// [4] Skill Extractor — spaCy NER + LLM structured extraction.
router.post('/skill-extractor', reserved('Skill Extractor', 'spaCy + LLM', 'skill extraction'));

// ---- Layer 3 · Matching engine (deterministic, auditable) --------------------
// [5] Matching Engine — seeker → jobs (deterministic score; local only).
router.post('/match/jobs', (req, res) => proxyJson('/ai/match/jobs', req, res));
// Employer → candidates.
router.post('/match/candidates', (req, res) => proxyJson('/ai/match/candidates', req, res));
// Lazy "why-it-fits" narration for a single opened card (local only).
router.post('/match/why', (req, res) => proxyJson('/ai/match/why', req, res));
// Jobs CRUD (employer creates jobs; they become matchable immediately).
router.post('/jobs', (req, res) => proxyJson('/ai/jobs', req, res));
router.get('/jobs', async (req, res) => {
  try { const r = await fetch(`${AI_URL}/ai/jobs`); res.status(r.status).json(await r.json()); }
  catch (e) { res.status(502).json({ error: 'AI service unavailable' }); }
});
// [6] Taxonomy Mapper — MASCO/NEC/NOSS/MQA official classifications.
router.post('/taxonomy', reserved('Taxonomy Mapper', 'MASCO/NEC/NOSS/MQA', 'occupation mapping'));

// ---- Layer 4 · AI generation (grounded, RAGAS-checked) -----------------------
// [7] JD Writer — SEA-LION v4 drafts job descriptions from supplied evidence.
router.post('/jd-writer', reserved('JD Writer', 'SEA-LION v4', 'job-description writer'));
// [8] Career Pathway — SEA-LION v4 builds junior→senior→manager pathways.
router.post('/pathway', reserved('Career Pathway', 'SEA-LION v4', 'career pathway recommender'));
// [9] BotCounsellor — streaming passthrough to the FastAPI /ai/chat endpoint.
router.post('/botcounsellor', async (req, res) => {
  try {
    const upstream = await fetch(`${AI_URL}/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body || {}),
    });
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    if (res.flushHeaders) res.flushHeaders();
    const reader = upstream.body.getReader();
    const dec = new TextDecoder();
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      res.write(dec.decode(value, { stream: true }));
    }
    res.end();
  } catch (e) {
    res.status(502).json({ error: 'AI service unavailable', detail: String(e) });
  }
});
// [10] Caseworker Assistant — SEA-LION v4 suggestions, human officer approves.
router.post('/caseworker', reserved('Caseworker Assistant', 'SEA-LION v4 + human review', 'EIS officer support'));

// ---- Layer 5 · Data & learning -----------------------------------------------
// [11] Feedback / Learning Loop — LightGBM nightly retrain from ClickHouse signals.
router.post('/feedback', reserved('Feedback / Learning Loop', 'LightGBM · ClickHouse', 'ranking improvement'));

// Index of reserved agents (handy for the future AI team / smoke tests).
router.get('/', (req, res) => {
  res.json({
    message: 'PERKESO AI routes are reserved but not yet implemented.',
    agents: [
      'pii-gate', 'router', 'cv-parser', 'skill-extractor', 'match', 'taxonomy',
      'jd-writer', 'pathway', 'botcounsellor', 'caseworker', 'feedback',
    ],
  });
});

module.exports = router;

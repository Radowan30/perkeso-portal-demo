/**
 * /api/jobs — job listings (mock data for now).
 * Mirrors the client's static data; swap for the matching-engine output later.
 */
const express = require('express');
const router = express.Router();
const { JOBS } = require('../data/mockData');

// GET /api/jobs?q=&loc=&mode=  — list / filter jobs
router.get('/', (req, res) => {
  const { q, loc, mode } = req.query;
  let list = JOBS.slice();

  if (q) {
    const t = String(q).toLowerCase();
    list = list.filter((j) =>
      (j.title + ' ' + j.company + ' ' + j.skills.join(' ')).toLowerCase().includes(t)
    );
  }
  if (loc) list = list.filter((j) => j.loc.includes(loc));
  if (mode) list = list.filter((j) => j.mode === mode);

  list.sort((a, b) => b.score - a.score);
  res.json({ count: list.length, jobs: list });
});

// GET /api/jobs/:id — single job
router.get('/:id', (req, res) => {
  const job = JOBS.find((j) => String(j.id) === String(req.params.id));
  if (!job) return res.status(404).json({ error: 'Job not found', id: req.params.id });
  res.json(job);
});

module.exports = router;

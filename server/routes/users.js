/**
 * /api/users — user endpoints for the three jobseeker modes + employer.
 * Stubs only (no auth, no database in this milestone — see Stop Conditions).
 * The portal's three jobseeker modes are: active jobseeker, EIS claimant
 * (pemulihan SIP), and student (pelajar).
 */
const express = require('express');
const router = express.Router();

// --- profile reads (stubbed) ---
router.get('/jobseeker/:id', (req, res) =>
  res.json({ role: 'jobseeker', id: req.params.id, stub: true })
);
router.get('/employer/:id', (req, res) =>
  res.json({ role: 'employer', id: req.params.id, stub: true })
);
router.get('/pelajar/:id', (req, res) =>
  res.json({ role: 'pelajar', id: req.params.id, stub: true })
);

// --- auth (stubbed — replace with MyDigital ID / real auth) ---
router.post('/register', (req, res) =>
  res.status(201).json({ ok: true, stub: true, received: req.body || {} })
);
router.post('/login', (req, res) =>
  res.json({ ok: true, stub: true, token: 'demo-token' })
);

module.exports = router;

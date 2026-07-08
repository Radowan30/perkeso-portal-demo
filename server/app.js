/**
 * Portal Pekerjaan PERKESO — Express REST API
 *
 * Structured for the future AI programme: jobs + users are live (mock data),
 * and routes/ai.js reserves one slot per AI agent from the architecture
 * proposal (no AI logic implemented yet — stubs only).
 */
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const jobsRouter = require('./routes/jobs');
const usersRouter = require('./routes/users');
const aiRouter = require('./routes/ai');
const errorHandler = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'perkeso-portal-api', time: new Date().toISOString() });
});

// Feature routers
app.use('/api/jobs', jobsRouter);
app.use('/api/users', usersRouter);
app.use('/api/ai', aiRouter);

// ---- Serve the built React client from the SAME origin (for remote access / tunnels) ----
// When `client/dist` exists (after `npm run build`), Express serves the SPA so the whole
// app is reachable on one URL: static assets here, /api/* proxied to the AI service, and
// any client-side route falls back to index.html. In dev, Vite serves the client instead.
const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(path.join(clientDist, 'index.html'))) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next(); // let unmatched API routes 404 as JSON
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// 404 + error handling
app.use((req, res) => res.status(404).json({ error: 'Not found', path: req.originalUrl }));
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`PERKESO Portal API listening on http://localhost:${PORT}`);
});

module.exports = app;

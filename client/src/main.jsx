import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

// Bundled equivalents of the original CDN assets (theme-preserving):
import '@fortawesome/fontawesome-free/css/all.min.css';
import './index.css';

import App from './App.jsx';

// NOTE: StrictMode is intentionally omitted — the ported demo engine is
// imperative (direct DOM + Chart.js) and double-invoked effects would re-run
// its mounts. The per-screen inits are idempotent, but skipping StrictMode
// keeps the migration behaviour identical to the original single-pass demo.
createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>
);

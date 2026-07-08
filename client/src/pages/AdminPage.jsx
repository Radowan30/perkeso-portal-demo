// Screen page — renders the verbatim 'admin' markup and runs the ported
// engine's initAdmin() once the markup is in the DOM.
import { useEffect } from 'react';
import markup from '../markup/admin.html?raw';
import { initAdmin } from '../engine/portalEngine.js';

export default function AdminPage() {
  useEffect(() => {
    initAdmin();
  }, []);

  return <div dangerouslySetInnerHTML={{ __html: markup }} />;
}

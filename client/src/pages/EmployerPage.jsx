// Screen page — renders the verbatim 'employer' markup and runs the ported
// engine's initEmployer() once the markup is in the DOM.
import { useEffect } from 'react';
import markup from '../markup/employer.html?raw';
import { initEmployer } from '../engine/portalEngine.js';

export default function EmployerPage() {
  useEffect(() => {
    initEmployer();
  }, []);

  return <div dangerouslySetInnerHTML={{ __html: markup }} />;
}

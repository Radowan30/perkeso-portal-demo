// Screen page — renders the verbatim 'architecture' markup and runs the ported
// engine's initArchitecture() once the markup is in the DOM.
import { useEffect } from 'react';
import markup from '../markup/architecture.html?raw';
import { initArchitecture } from '../engine/portalEngine.js';

export default function ArchitecturePage() {
  useEffect(() => {
    initArchitecture();
  }, []);

  return <div dangerouslySetInnerHTML={{ __html: markup }} />;
}

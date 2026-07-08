// Screen page — renders the verbatim 'home' markup and runs the ported
// engine's initHome() once the markup is in the DOM.
import { useEffect } from 'react';
import markup from '../markup/home.html?raw';
import { initHome } from '../engine/portalEngine.js';

export default function HomePage() {
  useEffect(() => {
    initHome();
  }, []);

  return <div dangerouslySetInnerHTML={{ __html: markup }} />;
}

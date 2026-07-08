// Screen page — renders the verbatim 'seeker' markup and runs the ported
// engine's initSeeker() once the markup is in the DOM.
import { useEffect } from 'react';
import markup from '../markup/seeker.html?raw';
import { initSeeker } from '../engine/portalEngine.js';

export default function SeekerPage() {
  useEffect(() => {
    initSeeker();
  }, []);

  return <div dangerouslySetInnerHTML={{ __html: markup }} />;
}

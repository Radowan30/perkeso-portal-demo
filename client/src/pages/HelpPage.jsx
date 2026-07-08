// Screen page — renders the verbatim 'help' markup and runs the ported
// engine's initHelp() once the markup is in the DOM.
import { useEffect } from 'react';
import markup from '../markup/help.html?raw';
import { initHelp } from '../engine/portalEngine.js';

export default function HelpPage() {
  useEffect(() => {
    initHelp();
  }, []);

  return <div dangerouslySetInnerHTML={{ __html: markup }} />;
}

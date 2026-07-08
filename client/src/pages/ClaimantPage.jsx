// Screen page — renders the verbatim 'claimant' markup and runs the ported
// engine's initClaimant() once the markup is in the DOM.
import { useEffect } from 'react';
import markup from '../markup/claimant.html?raw';
import { initClaimant } from '../engine/portalEngine.js';

export default function ClaimantPage() {
  useEffect(() => {
    initClaimant();
  }, []);

  return <div dangerouslySetInnerHTML={{ __html: markup }} />;
}

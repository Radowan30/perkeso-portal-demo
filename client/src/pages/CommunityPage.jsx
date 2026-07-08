// Screen page — renders the verbatim 'community' markup and runs the ported
// engine's initCommunity() once the markup is in the DOM.
import { useEffect } from 'react';
import markup from '../markup/community.html?raw';
import { initCommunity } from '../engine/portalEngine.js';

export default function CommunityPage() {
  useEffect(() => {
    initCommunity();
  }, []);

  return <div dangerouslySetInnerHTML={{ __html: markup }} />;
}

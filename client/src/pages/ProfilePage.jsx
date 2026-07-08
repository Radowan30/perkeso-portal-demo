// Screen page — renders the verbatim 'profile' markup and runs the ported
// engine's initProfile() once the markup is in the DOM.
import { useEffect } from 'react';
import markup from '../markup/profile.html?raw';
import { initProfile } from '../engine/portalEngine.js';

export default function ProfilePage() {
  useEffect(() => {
    initProfile();
  }, []);

  return <div dangerouslySetInnerHTML={{ __html: markup }} />;
}

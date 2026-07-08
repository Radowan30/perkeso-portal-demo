// Screen page — renders the verbatim 'employerprofile' markup and runs the ported
// engine's initEmployerProfileScreen() once the markup is in the DOM.
import { useEffect } from 'react';
import markup from '../markup/employerprofile.html?raw';
import { initEmployerProfileScreen } from '../engine/portalEngine.js';

export default function EmployerProfilePage() {
  useEffect(() => {
    initEmployerProfileScreen();
  }, []);

  return <div dangerouslySetInnerHTML={{ __html: markup }} />;
}

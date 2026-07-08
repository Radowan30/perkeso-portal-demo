// Screen page — renders the verbatim 'student' markup and runs the ported
// engine's initStudent() once the markup is in the DOM.
import { useEffect } from 'react';
import markup from '../markup/student.html?raw';
import { initStudent } from '../engine/portalEngine.js';

export default function StudentPage() {
  useEffect(() => {
    initStudent();
  }, []);

  return <div dangerouslySetInnerHTML={{ __html: markup }} />;
}

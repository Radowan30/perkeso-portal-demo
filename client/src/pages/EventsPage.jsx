// Screen page — renders the verbatim 'events' markup and runs the ported
// engine's initEvents() once the markup is in the DOM.
import { useEffect } from 'react';
import markup from '../markup/events.html?raw';
import { initEvents } from '../engine/portalEngine.js';

export default function EventsPage() {
  useEffect(() => {
    initEvents();
  }, []);

  return <div dangerouslySetInnerHTML={{ __html: markup }} />;
}

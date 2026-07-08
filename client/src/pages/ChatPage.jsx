// Screen page — renders the verbatim 'chat' markup and runs the ported
// engine's initChat() once the markup is in the DOM.
import { useEffect } from 'react';
import markup from '../markup/chat.html?raw';
import { initChat } from '../engine/portalEngine.js';

export default function ChatPage() {
  useEffect(() => {
    initChat();
  }, []);

  return <div dangerouslySetInnerHTML={{ __html: markup }} />;
}

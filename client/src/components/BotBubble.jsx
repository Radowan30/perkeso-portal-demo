// Floating BotCounsellor launcher.
// Renders the verbatim markup migrated from the original portal (theme frozen).
import markup from '../markup/botBubble.html?raw';

export default function BotBubble() {
  return <div dangerouslySetInnerHTML={{ __html: markup }} />;
}

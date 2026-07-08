// C1 notification centre panel.
// Renders the verbatim markup migrated from the original portal (theme frozen).
import markup from '../markup/notifPanel.html?raw';

export default function NotificationCenter() {
  return <div dangerouslySetInnerHTML={{ __html: markup }} />;
}

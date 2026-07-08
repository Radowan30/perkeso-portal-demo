// C4 offline / PWA banner.
// Renders the verbatim markup migrated from the original portal (theme frozen).
import markup from '../markup/offlineBar.html?raw';

export default function OfflineBar() {
  return <div dangerouslySetInnerHTML={{ __html: markup }} />;
}

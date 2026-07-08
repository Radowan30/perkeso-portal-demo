// Transient toast notifications.
// Renders the verbatim markup migrated from the original portal (theme frozen).
import markup from '../markup/toast.html?raw';

export default function Toast() {
  return <div dangerouslySetInnerHTML={{ __html: markup }} />;
}

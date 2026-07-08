// Generic modal dialog host.
// Renders the verbatim markup migrated from the original portal (theme frozen).
import markup from '../markup/modal.html?raw';

export default function Modal() {
  return <div dangerouslySetInnerHTML={{ __html: markup }} />;
}

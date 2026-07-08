// C3 accessibility toolbar (text size, contrast, reduce-motion, OKU modes).
// Renders the verbatim markup migrated from the original portal (theme frozen).
import markup from '../markup/a11yPanel.html?raw';

export default function A11yToolbar() {
  return <div dangerouslySetInnerHTML={{ __html: markup }} />;
}

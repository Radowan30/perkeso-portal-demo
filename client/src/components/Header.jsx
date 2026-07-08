// Top navigation (logo, role tabs, language, accessibility, notifications, user).
// Renders the verbatim markup migrated from the original portal (theme frozen).
import markup from '../markup/header.html?raw';

export default function Header() {
  return <div dangerouslySetInnerHTML={{ __html: markup }} />;
}

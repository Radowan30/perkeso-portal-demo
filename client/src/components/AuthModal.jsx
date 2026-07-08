// Login / register gate (MyDigital ID, email, demo accounts).
// Renders the verbatim markup migrated from the original portal (theme frozen).
import markup from '../markup/authGate.html?raw';

export default function AuthModal() {
  return <div dangerouslySetInnerHTML={{ __html: markup }} />;
}

import re

# Malaysian IC (e.g. 900101-14-5566) or a bare 12-digit number.
IC = re.compile(r"\b\d{6}-\d{2}-\d{4}\b|\b\d{12}\b")
PHONE = re.compile(r"\b(?:\+?60|0)1\d[- ]?\d{6,8}\b")
EMAIL = re.compile(r"\b[\w.+-]+@[\w-]+\.[\w.-]+\b")


def classify(text: str, has_profile: bool = False, has_document: bool = False) -> str:
    """Deterministic, default-deny. Returns 'personal' or 'nonpersonal'.
    Anything personal must stay on the LOCAL model (on-prem)."""
    # A résumé/document or a logged-in profile is ALWAYS personal.
    if has_profile or has_document:
        return "personal"
    t = text or ""
    if IC.search(t) or PHONE.search(t) or EMAIL.search(t):
        return "personal"
    return "nonpersonal"

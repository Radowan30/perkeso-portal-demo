import json
import pathlib

_DATA = json.loads((pathlib.Path(__file__).parent / "data" / "grounding.json").read_text(encoding="utf-8"))


def build_context(query: str):
    """Return (context_text, evidence_labels). Retrieves the mock rows that
    match the query so the model can be grounded on real numbers."""
    q = (query or "").lower()
    words = [w for w in q.split() if len(w) > 2]
    hits = [j for j in _DATA["jobs"]
            if any(w in (j["title"] + " " + " ".join(j["skills"])).lower() for w in words)]
    context = {
        "matching_jobs": hits[:5],
        "salary_benchmarks": _DATA["salary"],
        "sip_info": _DATA["sip"],
    }
    evidence = [j["title"] for j in hits[:3]] or ["Data pasaran buruh PERKESO"]
    return json.dumps(context, ensure_ascii=False), evidence


def check_grounded(answer: str, context: str) -> bool:
    """PoC 'RAGAS-lite' groundedness check: every RM/percentage/number in the
    answer should also appear in the context. Used for the trace log only
    (does not block the response in this milestone)."""
    import re
    nums = re.findall(r"RM\s?[\d,]+|\d{2,}%|\b\d{3,}\b", answer)
    if not nums:
        return True
    ctx = context.replace(",", "").replace(" ", "")
    return all(n.replace(",", "").replace(" ", "") in ctx for n in nums[:12])

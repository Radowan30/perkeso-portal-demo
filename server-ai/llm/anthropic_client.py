from anthropic import Anthropic
from config import settings

# Lazy singleton: the client is built on FIRST USE, not at import — so the whole
# service still BOOTS when no ANTHROPIC_API_KEY is set (local-only / Phase-8 work).
_client = None


def _get_client() -> Anthropic:
    global _client
    if _client is None:
        _client = Anthropic(api_key=settings.ANTHROPIC_API_KEY or None)
    return _client


def generate(system: str, user: str, max_tokens: int = 1024) -> str:
    """Non-personal cloud-lane generation with claude-opus-4-8.
    (Opus 4.8: no temperature/top_p; thinking is off by default — fine here.)
    Only ever called when a key exists — the router keeps everything local otherwise."""
    msg = _get_client().messages.create(
        model=settings.ANTHROPIC_MODEL,
        max_tokens=max_tokens,
        system=system,
        messages=[{"role": "user", "content": user}],
    )
    return "".join(b.text for b in msg.content if b.type == "text")

import re
from pii_gate import classify
from config import settings

# Greetings/thanks/very short → "trivial" (fast lane). Everything else is substantive.
_TRIVIAL = re.compile(r"^(hi|hello|hai|helo|selamat|assalam|terima kasih|thanks|thank you)\b", re.I)


def route(text: str, has_profile: bool = False, has_document: bool = False) -> dict:
    """Decide the LANE (local vs cloud) and, for the local lane, the MODEL KEY.
    - Personal data ALWAYS stays local (Ollama).
    - Non-personal MAY use the cloud lane (Anthropic) — but only if it's enabled
      AND a key is configured. With no ANTHROPIC_API_KEY, EVERYTHING stays local.
    - Trivial turns use the 'router' model (a cheap fast lane); today that
      points at the SEA-LION endpoint via .env, so it's a config swap later.
    """
    pii = classify(text, has_profile=has_profile, has_document=has_document)
    trivial = bool(_TRIVIAL.match((text or "").strip())) or len((text or "").strip()) < 9

    if pii == "personal":
        lane = "local"
    else:
        # No key (or cloud disabled) → fall back to the local SEA-LION model.
        lane = "cloud" if settings.CLOUD_LANE_AVAILABLE else "local"

    model_key = "router" if trivial else "sealion"  # only used when lane == "local"
    return {"lane": lane, "model_key": model_key, "pii": pii, "trivial": trivial}

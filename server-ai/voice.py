from config import settings

# Malaysian voice résumé / voice input -> text using the proposal's named engine:
# faster-whisper (CTranslate2) running the mesolitica Malaysian-Whisper model, converted
# once to CT2 (see Task 9.0). faster-whisper decodes audio via bundled PyAV — NO ffmpeg.
_model = None
def _get_model():
    global _model
    if _model is None:
        from faster_whisper import WhisperModel
        _model = WhisperModel(settings.WHISPER_CT2_DIR, device="cpu",
                              compute_type=settings.WHISPER_COMPUTE)
    return _model

# Whisper models "hallucinate" boilerplate on silence / non-speech (they were trained on
# subtitled video). On an empty recording the mesolitica model tends to emit the Malay
# YouTube outro "Terima kasih kerana menonton" (or the English "Thank you for watching").
# We (1) run VAD to skip non-speech, (2) drop segments the model flags as non-speech, and
# (3) blocklist the residual boilerplate so a silent recording returns "" (empty) instead.
_HALLUCINATIONS = {
    "terima kasih kerana menonton", "terima kasih kerana menonton ya",
    "terima kasih", "terima kasih banyak", "jumpa lagi", "sekian terima kasih",
    "thank you for watching", "thanks for watching", "thank you",
    "please subscribe", "like and subscribe", "subscribe",
    "sila langgan", "jangan lupa like dan subscribe",
}

def _norm(t: str) -> str:
    """Lowercase + strip punctuation/extra spaces for blocklist matching."""
    return " ".join("".join(c for c in t.lower() if c.isalnum() or c.isspace()).split())

def transcribe(path: str) -> str:
    """Voice (audio file) -> text. VOICE ONLY; video résumés are out of scope. Handles
    WAV/MP3/M4A/OGG/FLAC/WEBM (PyAV decodes them all — no ffmpeg). Returns "" for silence
    or non-speech so callers can show 'no voice detected' instead of a hallucinated line."""
    model = _get_model()
    # VAD filter (Silero, bundled) trims non-speech before decoding — the main hallucination guard.
    try:
        segs, _info = model.transcribe(path, vad_filter=True, condition_on_previous_text=False)
        parts = [s.text.strip() for s in segs if getattr(s, "no_speech_prob", 0.0) < 0.6]
    except Exception:
        # some builds/audio can't run VAD — fall back to a plain decode
        segs, _info = model.transcribe(path, condition_on_previous_text=False)
        parts = [s.text.strip() for s in segs if getattr(s, "no_speech_prob", 0.0) < 0.6]
    text = " ".join(p for p in parts if p).strip()
    norm = _norm(text)
    # empty, or the WHOLE transcription is just a known boilerplate phrase -> treat as silence
    if not norm or norm in _HALLUCINATIONS:
        return ""
    return text

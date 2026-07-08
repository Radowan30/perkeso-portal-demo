import pathlib
import numpy as np
import lightgbm as lgb

_DIR = pathlib.Path(__file__).parent
_PATH = _DIR / "match_model.txt"
_CALIB_PATH = _DIR / "match_calib.npy"
_MODEL = None
_CALIB = None


def _model():
    global _MODEL
    if _MODEL is None:
        _MODEL = lgb.Booster(model_file=str(_PATH))
    return _MODEL


def _calib():
    global _CALIB
    if _CALIB is None:
        _CALIB = np.load(_CALIB_PATH)
    return _CALIB


def score(feature_vector: list) -> int:
    """Auditable, STABLE 0-100 match score. The LambdaMART raw score is deterministic
    for a given feature vector; we map it to a percentile of a FIXED reference
    distribution, so the same pair always yields the same number (auditability)."""
    raw = float(_model().predict([feature_vector])[0])
    ref = _calib()
    pct = float(np.searchsorted(ref, raw)) / len(ref) * 100.0
    return int(max(0, min(100, round(pct))))

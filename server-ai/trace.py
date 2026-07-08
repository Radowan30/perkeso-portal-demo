import json
import time
import pathlib
from collections import deque

_TRACES = deque(maxlen=200)
_LOG = pathlib.Path(__file__).parent / "traces.jsonl"


def log(**kw):
    kw["ts"] = time.strftime("%H:%M:%S")
    _TRACES.appendleft(kw)
    try:
        with _LOG.open("a", encoding="utf-8") as f:
            f.write(json.dumps(kw, ensure_ascii=False) + "\n")
    except Exception:
        pass


def recent(n: int = 50):
    return list(_TRACES)[:n]

from qdrant_client import QdrantClient, models
from config import settings
from llm import embed_client as emb

# Embedded/local mode (verified in the qdrant-client docs). Rebuilt from
# Postgres on startup, so ":memory:" is fine and avoids file locks.
# force_disable_check_same_thread=True: local mode uses SQLite internally, and our
# match endpoints are sync `def` (FastAPI runs them in a threadpool → different
# threads touch this client). Safe here because a single-worker PoC never mutates
# the store concurrently. (Verified param in the qdrant-client docs.)
_qc = QdrantClient(location=settings.QDRANT_LOCATION, force_disable_check_same_thread=True)
DENSE_SIZE = 1024  # BGE-M3 (confirm with the Task 8.1 test; change if different)


def _ensure(collection: str):
    if not _qc.collection_exists(collection):
        _qc.create_collection(
            collection_name=collection,
            vectors_config=models.VectorParams(size=DENSE_SIZE, distance=models.Distance.COSINE),
        )


def index(collection: str, point_id: int, text: str):
    _ensure(collection)
    _qc.upsert(collection, points=[models.PointStruct(id=point_id, vector=emb.dense(text))])


def dense_ids(collection: str, query_text: str, limit: int = 25) -> list:
    """Dense ANN search — returns candidate ids (payload lives in Postgres)."""
    _ensure(collection)
    res = _qc.query_points(collection_name=collection, query=emb.dense(query_text),
                           limit=limit, with_payload=False)
    return [p.id for p in res.points]

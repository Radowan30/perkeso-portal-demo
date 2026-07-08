import httpx
from fastembed.rerank.cross_encoder import TextCrossEncoder  # fastembed >=0.6 moved it out of the top-level package
from config import settings

# BGE-M3 dense embeddings come from Ollama (/api/embed). Verified: FastEmbed
# does not carry bge-m3, Ollama does.
def dense(text: str) -> list:
    r = httpx.post(f"{settings.OLLAMA_URL}/api/embed",
                   json={"model": settings.EMBED_MODEL, "input": text or ""}, timeout=120)
    r.raise_for_status()
    return r.json()["embeddings"][0]   # 1024-dim list for bge-m3


# Reranker (BGE cross-encoder) runs in-process via FastEmbed (ONNX). Loaded once.
_reranker = TextCrossEncoder(settings.RERANK_MODEL)


def rerank(query: str, docs: list) -> list:
    """Returns one score per doc (higher = more relevant)."""
    if not docs:
        return []
    return list(_reranker.rerank(query, docs))

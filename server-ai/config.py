import os
import pathlib
from dotenv import load_dotenv

load_dotenv()
_HERE = pathlib.Path(__file__).parent


class Settings:
    def __init__(self):
        self.OLLAMA_URL = os.getenv("OLLAMA_URL", "http://localhost:11434")
        self.SEALION_MODEL = os.getenv("SEALION_MODEL", "sea-lion-v4:32b")
        # Router defaults to the SEA-LION endpoint/model for now (change later).
        self.ROUTER_URL = os.getenv("ROUTER_URL", self.OLLAMA_URL)
        self.ROUTER_MODEL = os.getenv("ROUTER_MODEL", self.SEALION_MODEL)
        self.ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "").strip()
        self.ANTHROPIC_MODEL = os.getenv("ANTHROPIC_MODEL", "claude-opus-4-8")
        self.CLOUD_LANE_ENABLED = os.getenv("CLOUD_LANE_ENABLED", "true").lower() == "true"
        # The cloud lane is usable only when it's enabled AND a key is present.
        # With NO key, EVERYTHING (even non-personal) falls back to local SEA-LION.
        self.CLOUD_LANE_AVAILABLE = self.CLOUD_LANE_ENABLED and bool(self.ANTHROPIC_API_KEY)

        # One registry entry per local model. Adding a real router model later
        # is just editing ROUTER_URL / ROUTER_MODEL in .env — no code change.
        self.MODELS = {
            "sealion": {"base_url": self.OLLAMA_URL, "model": self.SEALION_MODEL},
            "router": {"base_url": self.ROUTER_URL, "model": self.ROUTER_MODEL},
        }

        self.POSTGRES_DSN = os.getenv("POSTGRES_DSN", "postgresql://perkeso:perkeso@localhost:5432/perkeso")
        self.EMBED_MODEL = os.getenv("EMBED_MODEL", "bge-m3")          # BGE-M3 in Ollama
        self.RERANK_MODEL = os.getenv("RERANK_MODEL", "BAAI/bge-reranker-base")
        self.QDRANT_LOCATION = os.getenv("QDRANT_LOCATION", ":memory:")  # embedded; re-indexed on startup

        # Phase 9 — Layer 2 document understanding
        self.DOCLING_ENABLED = os.getenv("DOCLING_ENABLED", "true").lower() == "true"
        # OCR is OFF by default: digital PDFs carry an embedded text layer (fast, accurate).
        # Set DOCLING_OCR=true only for scanned/image PDFs (slower — runs vision OCR).
        self.DOCLING_OCR = os.getenv("DOCLING_OCR", "false").lower() == "true"
        # Voice: the spec names faster-whisper (CTranslate2). WHISPER_MODEL is the HF source
        # used to convert once; WHISPER_CT2_DIR is the local converted model faster-whisper loads.
        self.WHISPER_MODEL = os.getenv("WHISPER_MODEL", "mesolitica/malaysian-whisper-medium")
        self.WHISPER_CT2_DIR = os.getenv("WHISPER_CT2_DIR", str(_HERE / "models" / "malaysian-whisper-ct2"))
        self.WHISPER_COMPUTE = os.getenv("WHISPER_COMPUTE", "int8")   # int8 = CPU-friendly
        self.SPACY_MODEL = os.getenv("SPACY_MODEL", "xx_ent_wiki_sm")


settings = Settings()

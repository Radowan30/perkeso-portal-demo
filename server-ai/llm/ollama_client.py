import json
import httpx
from config import settings


async def chat(model_key: str, messages: list, fmt=None, timeout: int = 180) -> str:
    """Non-streaming chat. `fmt` (a JSON schema dict or the string "json")
    asks Ollama for structured output. Returns the assistant text."""
    m = settings.MODELS[model_key]
    payload = {"model": m["model"], "messages": messages, "stream": False}
    if fmt is not None:
        payload["format"] = fmt
    async with httpx.AsyncClient(timeout=timeout) as client:
        r = await client.post(f'{m["base_url"]}/api/chat', json=payload)
        r.raise_for_status()
        return r.json()["message"]["content"]


async def chat_stream(model_key: str, messages: list, timeout: int = 180):
    """Streaming chat. Yields text chunks as the model produces them."""
    m = settings.MODELS[model_key]
    payload = {"model": m["model"], "messages": messages, "stream": True}
    async with httpx.AsyncClient(timeout=timeout) as client:
        async with client.stream("POST", f'{m["base_url"]}/api/chat', json=payload) as r:
            r.raise_for_status()
            async for line in r.aiter_lines():
                if not line.strip():
                    continue
                obj = json.loads(line)
                piece = obj.get("message", {}).get("content")
                if piece:
                    yield piece
                if obj.get("done"):
                    break

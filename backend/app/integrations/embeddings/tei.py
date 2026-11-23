import logging
import time

import httpx

from app.core.exceptions.errors import EmbeddingsUnavailableError

QUERY_INSTRUCTION = "Represent this sentence for searching relevant passages: "
MAX_BATCH = 32

logger = logging.getLogger("uvicorn.error")


class TEIEmbedder:
    def __init__(self, base_url: str, dim: int, timeout_seconds: int) -> None:
        self.base_url = base_url
        self.dim = dim
        self.timeout_seconds = timeout_seconds

    async def _embed(self, texts: list[str]) -> list[list[float]]:
        started = time.perf_counter()
        vectors: list[list[float]] = []
        try:
            async with httpx.AsyncClient(
                base_url=self.base_url, timeout=self.timeout_seconds
            ) as client:
                for start in range(0, len(texts), MAX_BATCH):
                    batch = texts[start : start + MAX_BATCH]
                    response = await client.post(
                        "/embed",
                        json={"inputs": batch, "normalize": True, "truncate": True},
                    )
                    response.raise_for_status()
                    vectors.extend(response.json())
        except (httpx.HTTPError, ValueError) as exc:
            logger.error("Embedding request failed: %s", exc)
            raise EmbeddingsUnavailableError() from exc

        if any(len(vector) != self.dim for vector in vectors):
            logger.error("Embedding size is not %d. Check EMBEDDING_DIM.", self.dim)
            raise EmbeddingsUnavailableError()

        elapsed = (time.perf_counter() - started) * 1000
        logger.info("Embedded %d text(s) in %.0f ms", len(texts), elapsed)
        return vectors

    async def embed_documents(self, texts: list[str]) -> list[list[float]]:
        if not texts:
            return []
        return await self._embed(texts)

    async def embed_query(self, text: str) -> list[float]:
        vectors = await self._embed([QUERY_INSTRUCTION + text])
        return vectors[0]

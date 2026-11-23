from functools import lru_cache
from typing import Annotated

from fastapi import Depends

from app.core.config import get_setting
from app.integrations.embeddings.base import Embedder
from app.integrations.embeddings.tei import TEIEmbedder


@lru_cache
def get_embedder() -> Embedder:
    settings = get_setting()
    return TEIEmbedder(
        base_url=settings.EMBEDDING_URL,
        dim=settings.EMBEDDING_DIM,
        timeout_seconds=settings.EMBEDDING_TIMEOUT_SECONDS,
    )


EmbedderDep = Annotated[Embedder, Depends(get_embedder)]

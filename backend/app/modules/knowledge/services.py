import hashlib
from dataclasses import dataclass
from enum import StrEnum

from app.integrations.embeddings.base import Embedder
from app.modules.knowledge.chunking import (
    document_title,
    embedding_text,
    split_markdown,
)
from app.modules.knowledge.models import KnowledgeChunk, KnowledgeDocument
from app.modules.knowledge.repositories import KnowledgeRepository


class IngestStatus(StrEnum):
    ADDED = "added"
    UPDATED = "updated"
    SKIPPED = "skipped"


@dataclass(frozen=True)
class IngestResult:
    status: IngestStatus
    chunk_count: int


class KnowledgeService:
    def __init__(self, repo: KnowledgeRepository, embedder: Embedder) -> None:
        self.repo = repo
        self.embedder = embedder

    async def ingest(self, source: str, text: str, force: bool = False) -> IngestResult:
        content_hash = hashlib.sha256(text.encode("utf-8")).hexdigest()
        existing = await self.repo.get_by_source(source)
        if existing and existing.content_hash == content_hash and not force:
            return IngestResult(IngestStatus.SKIPPED, existing.chunk_count)

        title = document_title(text, fallback=source)
        chunks = split_markdown(text)
        vectors = await self.embedder.embed_documents(
            [embedding_text(title, chunk) for chunk in chunks]
        )

        if existing:
            await self.repo.delete(existing)
        document = await self.repo.add(
            KnowledgeDocument(
                source=source,
                title=title,
                content_hash=content_hash,
                chunk_count=len(chunks),
            )
        )
        await self.repo.add_chunks(
            [
                KnowledgeChunk(
                    document_id=document.id,
                    chunk_index=index,
                    section=chunk.section,
                    content=chunk.content,
                    embedding=vector,
                )
                for index, (chunk, vector) in enumerate(
                    zip(chunks, vectors, strict=True)
                )
            ]
        )
        status = IngestStatus.UPDATED if existing else IngestStatus.ADDED
        return IngestResult(status, len(chunks))

    async def remove_missing(self, keep: set[str]) -> list[str]:
        removed: list[str] = []
        for document in await self.repo.list_documents():
            if document.source not in keep:
                await self.repo.delete(document)
                removed.append(document.source)
        return removed

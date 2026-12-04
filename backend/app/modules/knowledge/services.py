import hashlib
from dataclasses import dataclass
from enum import StrEnum

from app.core.config import get_setting
from app.integrations.embeddings.base import Embedder
from app.modules.knowledge.chunking import (
    document_title,
    embedding_text,
    split_markdown,
)
from app.modules.knowledge.models import KnowledgeChunk, KnowledgeDocument
from app.modules.knowledge.repositories import KnowledgeRepository
from app.modules.knowledge.schemas import (
    KnowledgeDocumentRead,
    KnowledgeHit,
    KnowledgeSearchRequest,
    KnowledgeSearchResponse,
)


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

    async def list_documents(self) -> list[KnowledgeDocumentRead]:
        documents = await self.repo.list_documents()
        return [KnowledgeDocumentRead.model_validate(d) for d in documents]

    async def search(self, request: KnowledgeSearchRequest) -> KnowledgeSearchResponse:
        settings = get_setting()
        top_k = request.top_k or settings.RAG_TOP_K
        min_similarity = (
            settings.RAG_MIN_SIMILARITY
            if request.min_similarity is None
            else request.min_similarity
        )

        query_vector = await self.embedder.embed_query(request.query)
        rows = await self.repo.search(query_vector, top_k)
        hits = [
            KnowledgeHit(
                source=document.source,
                title=document.title,
                section=chunk.section,
                content=chunk.content,
                similarity=round(similarity, 3),
            )
            for chunk, document, similarity in rows
            if similarity >= min_similarity
        ]
        return KnowledgeSearchResponse(
            query=request.query, min_similarity=min_similarity, results=hits
        )

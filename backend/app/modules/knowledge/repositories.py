from collections.abc import Sequence

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.knowledge.models import KnowledgeChunk, KnowledgeDocument


class KnowledgeRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def add(self, document: KnowledgeDocument) -> KnowledgeDocument:
        self.session.add(document)
        await self.session.flush()
        await self.session.refresh(document)
        return document

    async def add_chunks(self, chunks: Sequence[KnowledgeChunk]) -> None:
        self.session.add_all(chunks)
        await self.session.flush()

    async def delete(self, document: KnowledgeDocument) -> None:
        await self.session.delete(document)
        await self.session.flush()

    async def get_by_source(self, source: str) -> KnowledgeDocument | None:
        return await self.session.scalar(
            select(KnowledgeDocument).where(KnowledgeDocument.source == source)
        )

    async def list_documents(self) -> list[KnowledgeDocument]:
        stmt = select(KnowledgeDocument).order_by(KnowledgeDocument.source)
        return list((await self.session.scalars(stmt)).all())

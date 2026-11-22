import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.chat.models import ChatSession, MessageRole, StoredMessage


class ChatRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def add_session(self, chat: ChatSession) -> ChatSession:
        self.session.add(chat)
        return await self.save(chat)

    async def save(self, chat: ChatSession) -> ChatSession:
        await self.session.flush()
        await self.session.refresh(chat)
        return chat

    async def get_session(self, session_id: uuid.UUID) -> ChatSession | None:
        return await self.session.get(ChatSession, session_id)

    async def list_sessions(self, user_id: uuid.UUID, limit: int) -> list[ChatSession]:
        stmt = (
            select(ChatSession)
            .where(ChatSession.user_id == user_id)
            .order_by(ChatSession.updated_at.desc(), ChatSession.id)
            .limit(limit)
        )
        return list((await self.session.scalars(stmt)).all())

    async def add_messages(self, messages: list[StoredMessage]) -> None:
        self.session.add_all(messages)
        await self.session.flush()

    async def list_messages(self, session_id: uuid.UUID) -> list[StoredMessage]:
        stmt = (
            select(StoredMessage)
            .where(StoredMessage.session_id == session_id)
            .order_by(StoredMessage.id)
        )
        return list((await self.session.scalars(stmt)).all())

    async def recent_text_messages(
        self, session_id: uuid.UUID, limit: int
    ) -> list[StoredMessage]:
        stmt = (
            select(StoredMessage)
            .where(
                StoredMessage.session_id == session_id,
                StoredMessage.role.in_([MessageRole.USER, MessageRole.ASSISTANT]),
            )
            .order_by(StoredMessage.id.desc())
            .limit(limit)
        )
        newest_first = (await self.session.scalars(stmt)).all()
        return list(reversed(newest_first))

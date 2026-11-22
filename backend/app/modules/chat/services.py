import uuid
from typing import Any

from app.agent.prompts import build_system_prompt
from app.core.dates import today_in_dhaka, utc_now
from app.core.exceptions.errors import NotFoundError
from app.integrations.llm.base import ChatMessage, LLMProvider, ToolCall
from app.modules.chat.models import ChatSession, MessageRole, StoredMessage
from app.modules.chat.repositories import ChatRepository
from app.modules.chat.schemas import (
    ChatRequest,
    ChatResponse,
    ChatSessionRead,
    StoredMessageRead,
    ToolCallInfo,
)
from app.modules.users.models import User

HISTORY_LIMIT = 20
SESSIONS_LIMIT = 50
TITLE_LENGTH = 60
NO_ANSWER = "Sorry, I could not answer that. Please try asking another way."


def make_title(message: str) -> str:
    return " ".join(message.split())[:TITLE_LENGTH]


def tool_status(call: ToolCall) -> str:
    return "error" if "error" in call.result else "ok"


def build_rows(
    chat_id: uuid.UUID, question: str, answer: str, calls: list[ToolCall]
) -> list[StoredMessage]:
    tool_rows = [
        StoredMessage(
            session_id=chat_id,
            role=MessageRole.TOOL,
            content=f"{call.name}: {tool_status(call)}",
            tool_name=call.name,
            tool_payload={"args": call.args, "result": call.result},
        )
        for call in calls
    ]
    return [
        StoredMessage(session_id=chat_id, role=MessageRole.USER, content=question),
        *tool_rows,
        StoredMessage(session_id=chat_id, role=MessageRole.ASSISTANT, content=answer),
    ]


class ChatService:
    def __init__(self, repo: ChatRepository, llm: LLMProvider) -> None:
        self.repo = repo
        self.llm = llm

    async def _owned_session(self, session_id: uuid.UUID, user: User) -> ChatSession:
        chat = await self.repo.get_session(session_id)
        if chat is None or chat.user_id != user.id:
            raise NotFoundError("Chat session", session_id)
        return chat

    async def _stored_history(self, chat: ChatSession) -> list[ChatMessage]:
        rows = await self.repo.recent_text_messages(chat.id, HISTORY_LIMIT)
        return [ChatMessage(role=row.role.value, content=row.content) for row in rows]

    async def run_tool(self, name: str, args: dict[str, Any]) -> dict[str, Any]:
        return {"error": f"Unknown tool: {name}"}

    async def reply(self, data: ChatRequest, user: User) -> ChatResponse:
        chat = None
        history = data.history
        if data.session_id is not None:
            chat = await self._owned_session(data.session_id, user)
            history = await self._stored_history(chat)

        reply = await self.llm.chat_with_tools(
            system=build_system_prompt(today_in_dhaka()),
            messages=[*history, ChatMessage(role="user", content=data.message)],
            tools=[],
            run_tool=self.run_tool,
        )
        answer = reply.text.strip() or NO_ANSWER

        if chat is None:
            chat = await self.repo.add_session(
                ChatSession(user_id=user.id, title=make_title(data.message))
            )
        else:
            chat.updated_at = utc_now()
            await self.repo.save(chat)

        rows = build_rows(chat.id, data.message, answer, reply.tool_calls)
        await self.repo.add_messages(rows)

        return ChatResponse(
            session_id=chat.id,
            answer=answer,
            tool_calls=[
                ToolCallInfo(name=call.name, status=tool_status(call))
                for call in reply.tool_calls
            ],
            sources=[],
        )

    async def list_sessions(self, user: User) -> list[ChatSessionRead]:
        chats = await self.repo.list_sessions(user.id, SESSIONS_LIMIT)
        return [ChatSessionRead.model_validate(c) for c in chats]

    async def list_messages(
        self, session_id: uuid.UUID, user: User
    ) -> list[StoredMessageRead]:
        chat = await self._owned_session(session_id, user)
        rows = await self.repo.list_messages(chat.id)
        return [StoredMessageRead.model_validate(r) for r in rows]

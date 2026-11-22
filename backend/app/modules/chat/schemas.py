import uuid
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field

from app.integrations.llm.base import ChatMessage
from app.modules.chat.models import MessageRole


class ChatRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    message: str = Field(min_length=1, max_length=2000)
    history: list[ChatMessage] = Field(default=[], max_length=20)
    session_id: uuid.UUID | None = None


class ToolCallInfo(BaseModel):
    name: str
    status: Literal["ok", "error"]


class SourceRef(BaseModel):
    source: str
    section: str | None = None


class ChatResponse(BaseModel):
    session_id: uuid.UUID
    answer: str
    tool_calls: list[ToolCallInfo] = []
    sources: list[SourceRef] = []


class ChatSessionRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    created_at: datetime
    updated_at: datetime


class StoredMessageRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    role: MessageRole
    content: str
    tool_name: str | None
    tool_payload: dict[str, Any] | None
    created_at: datetime

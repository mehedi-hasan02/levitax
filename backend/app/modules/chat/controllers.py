import uuid

from fastapi import APIRouter, Depends

from app.modules.chat.dependencies import ChatServiceDep
from app.modules.chat.schemas import (
    ChatRequest,
    ChatResponse,
    ChatSessionRead,
    StoredMessageRead,
)
from app.modules.users.dependencies import CurrentUserDep, get_current_user

router = APIRouter(
    prefix="/chat", tags=["chat"], dependencies=[Depends(get_current_user)]
)


@router.post("", response_model=ChatResponse)
async def chat(data: ChatRequest, user: CurrentUserDep, service: ChatServiceDep):
    return await service.reply(data, user)


@router.get("/sessions", response_model=list[ChatSessionRead])
async def list_sessions(user: CurrentUserDep, service: ChatServiceDep):
    return await service.list_sessions(user)


@router.get("/sessions/{session_id}/messages", response_model=list[StoredMessageRead])
async def list_messages(
    session_id: uuid.UUID, user: CurrentUserDep, service: ChatServiceDep
):
    return await service.list_messages(session_id, user)

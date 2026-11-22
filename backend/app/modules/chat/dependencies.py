from typing import Annotated

from fastapi import Depends

from app.agent.dependencies import AgentToolsDep
from app.db.session import SessionDep
from app.integrations.llm.dependencies import LLMDep
from app.modules.chat.repositories import ChatRepository
from app.modules.chat.services import ChatService


def get_chat_repository(session: SessionDep) -> ChatRepository:
    return ChatRepository(session)


ChatRepositoryDep = Annotated[ChatRepository, Depends(get_chat_repository)]


def get_chat_service(
    repo: ChatRepositoryDep, llm: LLMDep, tools: AgentToolsDep
) -> ChatService:
    return ChatService(repo, llm, tools)


ChatServiceDep = Annotated[ChatService, Depends(get_chat_service)]

from fastapi import APIRouter, Depends

from app.modules.knowledge.dependencies import KnowledgeServiceDep
from app.modules.knowledge.schemas import (
    KnowledgeDocumentRead,
    KnowledgeSearchRequest,
    KnowledgeSearchResponse,
)
from app.modules.users.dependencies import get_current_user

router = APIRouter(
    prefix="/knowledge", tags=["knowledge"], dependencies=[Depends(get_current_user)]
)


@router.get("/documents", response_model=list[KnowledgeDocumentRead])
async def list_documents(service: KnowledgeServiceDep):
    return await service.list_documents()


@router.post("/search", response_model=KnowledgeSearchResponse)
async def search_knowledge(data: KnowledgeSearchRequest, service: KnowledgeServiceDep):
    return await service.search(data)

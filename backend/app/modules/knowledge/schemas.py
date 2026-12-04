import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class KnowledgeDocumentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    source: str
    title: str
    chunk_count: int
    created_at: datetime
    updated_at: datetime


class KnowledgeSearchRequest(BaseModel):
    query: str = Field(min_length=3, max_length=500)
    top_k: int | None = Field(default=None, ge=1, le=20)
    min_similarity: float | None = Field(default=None, ge=0, le=1)


class KnowledgeHit(BaseModel):
    source: str
    title: str
    section: str | None
    content: str
    similarity: float


class KnowledgeSearchResponse(BaseModel):
    query: str
    min_similarity: float
    results: list[KnowledgeHit]

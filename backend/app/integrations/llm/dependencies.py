from functools import lru_cache
from typing import Annotated

from fastapi import Depends

from app.core.config import get_setting
from app.integrations.llm.base import LLMProvider
from app.integrations.llm.gemini import GeminiProvider


@lru_cache
def get_llm_provider() -> LLMProvider:
    settings = get_setting()
    return GeminiProvider(
        api_key=settings.GEMINI_API_KEY.get_secret_value(),
        model=settings.GEMINI_MODEL,
        timeout_seconds=settings.LLM_TIMEOUT_SECONDS,
    )


LLMDep = Annotated[LLMProvider, Depends(get_llm_provider)]

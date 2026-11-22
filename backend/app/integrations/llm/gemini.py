import logging
import time

import httpx
from google import genai
from google.genai import errors, types

from app.core.exceptions.errors import LLMUnavailableError
from app.integrations.llm.base import (
    ChatMessage,
    LLMReply,
    ToolCall,
    ToolRunner,
    ToolSpec,
)

ROLES = {"user": "user", "assistant": "model"}
MAX_TOOL_ROUNDS = 5
GAVE_UP = "Sorry, I could not complete that request. Please try asking more simply."

logger = logging.getLogger("uvicorn.error")


def to_contents(messages: list[ChatMessage]) -> list[types.Content]:
    return [
        types.Content(role=ROLES[m.role], parts=[types.Part.from_text(text=m.content)])
        for m in messages
    ]


def to_gemini_tools(tools: list[ToolSpec]) -> list[types.Tool]:
    declarations = [
        types.FunctionDeclaration(
            name=t.name, description=t.description, parameters_json_schema=t.parameters
        )
        for t in tools
    ]
    return [types.Tool(function_declarations=declarations)]


class GeminiProvider:
    def __init__(self, api_key: str, model: str, timeout_seconds: int) -> None:
        self.client = genai.Client(
            api_key=api_key,
            http_options=types.HttpOptions(timeout=timeout_seconds * 1000),
        )
        self.model = model

    async def _generate(
        self, contents: list[types.Content], config: types.GenerateContentConfig
    ) -> types.GenerateContentResponse:
        started = time.perf_counter()
        try:
            response = await self.client.aio.models.generate_content(
                model=self.model, contents=contents, config=config
            )
        except (errors.APIError, httpx.HTTPError, TimeoutError) as exc:
            logger.error("Gemini request failed: %s", exc)
            raise LLMUnavailableError() from exc
        logger.info("Gemini replied in %.0f ms", (time.perf_counter() - started) * 1000)
        return response

    async def chat(self, system: str, messages: list[ChatMessage]) -> str:
        config = types.GenerateContentConfig(system_instruction=system)
        response = await self._generate(to_contents(messages), config)
        return response.text or ""

    async def chat_with_tools(
        self,
        system: str,
        messages: list[ChatMessage],
        tools: list[ToolSpec],
        run_tool: ToolRunner,
    ) -> LLMReply:
        contents = to_contents(messages)
        config = types.GenerateContentConfig(
            system_instruction=system, tools=to_gemini_tools(tools) if tools else None
        )
        tool_calls: list[ToolCall] = []

        for round_no in range(1, MAX_TOOL_ROUNDS + 1):
            response = await self._generate(contents, config)
            calls = response.function_calls or []
            if not calls:
                return LLMReply(text=response.text or "", tool_calls=tool_calls)

            if response.candidates and response.candidates[0].content:
                contents.append(response.candidates[0].content)

            parts = []
            for call in calls:
                name = call.name or ""
                args = dict(call.args or {})
                result = await run_tool(name, args)
                logger.info("[round %s] ran tool %s", round_no, name)
                tool_calls.append(ToolCall(name=name, args=args, result=result))
                parts.append(
                    types.Part.from_function_response(name=name, response=result)
                )
            contents.append(types.Content(role="user", parts=parts))

        logger.warning("Stopped after %s tool rounds", MAX_TOOL_ROUNDS)
        return LLMReply(text=GAVE_UP, tool_calls=tool_calls)

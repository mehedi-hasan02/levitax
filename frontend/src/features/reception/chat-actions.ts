"use server";

import { ApiError } from "@/lib/api";
import { authedFetch } from "@/lib/auth";

type ChatResponse = {
  session_id: string;
  answer: string;
  tool_calls: { name: string; status: "ok" | "error" }[];
  sources: { source: string; section: string | null }[];
};

export type ChatReply =
  | {
      ok: true;
      sessionId: string;
      answer: string;
      tools: ChatResponse["tool_calls"];
      sources: ChatResponse["sources"];
    }
  | { ok: false; error: string };

export async function askReception(
  message: string,
  sessionId: string | null,
): Promise<ChatReply> {
  const text = message.trim();
  if (!text) return { ok: false, error: "Type a question first." };
  if (text.length > 2000) {
    return { ok: false, error: "Please keep questions under 2000 characters." };
  }

  try {
    const reply = await authedFetch<ChatResponse>("/chat", {
      method: "POST",
      json: sessionId
        ? { message: text, session_id: sessionId }
        : { message: text },
    });
    return {
      ok: true,
      sessionId: reply.session_id,
      answer: reply.answer,
      tools: reply.tool_calls,
      sources: reply.sources,
    };
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 503 || error.status === 429) {
      return {
        ok: false,
        error:
          "The AI is very busy right now. Please wait a minute and ask again.",
      };
    }
    return { ok: false, error: error.message };
  }
}

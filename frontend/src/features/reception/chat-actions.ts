"use server";

import { listDocuments } from "@/features/library/api";
import { ApiError } from "@/lib/api";
import { authedFetch } from "@/lib/auth";

type SourceRef = { source: string; section: string | null };

type ChatResponse = {
  session_id: string;
  answer: string;
  tool_calls: { name: string; status: "ok" | "error" }[];
  sources: SourceRef[];
};

export type ChatSource = { title: string; sections: string[] };

export type ChatReply =
  | {
      ok: true;
      sessionId: string;
      answer: string;
      tools: ChatResponse["tool_calls"];
      sources: ChatSource[];
    }
  | { ok: false; error: string };

function titleFromFileName(source: string) {
  const words = source.replace(/\.md$/i, "").split(/[-_]+/);
  const text = words.join(" ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

async function documentTitles(refs: SourceRef[]) {
  const titles = new Map<string, string>();
  if (refs.length === 0) return titles;
  try {
    for (const doc of await listDocuments()) titles.set(doc.source, doc.title);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
  }
  return titles;
}

function groupSources(refs: SourceRef[], titles: Map<string, string>) {
  const grouped = new Map<string, ChatSource>();
  for (const ref of refs) {
    const title = titles.get(ref.source) ?? titleFromFileName(ref.source);
    const entry = grouped.get(ref.source) ?? { title, sections: [] };
    if (
      ref.section &&
      ref.section !== title &&
      !entry.sections.includes(ref.section)
    ) {
      entry.sections.push(ref.section);
    }
    grouped.set(ref.source, entry);
  }
  return [...grouped.values()];
}

function hideFileNames(answer: string, titles: Map<string, string>) {
  return answer.replace(/`?([\w-]+\.md)`?/g, (_match, file: string) => {
    const title = titles.get(file) ?? titleFromFileName(file);
    return `"${title}"`;
  });
}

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
    const titles = await documentTitles(reply.sources);
    return {
      ok: true,
      sessionId: reply.session_id,
      answer: hideFileNames(reply.answer, titles),
      tools: reply.tool_calls,
      sources: groupSources(reply.sources, titles),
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

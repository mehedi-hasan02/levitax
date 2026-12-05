import "server-only";

import { authedFetch } from "@/lib/auth";

export type LawDocument = {
  id: string;
  source: string;
  title: string;
  chunk_count: number;
};

export type LawHit = {
  source: string;
  title: string;
  section: string | null;
  content: string;
  similarity: number;
};

export async function listDocuments() {
  return authedFetch<LawDocument[]>("/knowledge/documents");
}

export async function searchLaw(query: string) {
  const reply = await authedFetch<{ results: LawHit[] }>("/knowledge/search", {
    method: "POST",
    json: { query, top_k: 5 },
  });
  return reply.results;
}

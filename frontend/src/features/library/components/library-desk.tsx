import Form from "next/form";
import Link from "next/link";

import { StaffSays } from "@/features/desks/components/desk-panel";
import { DESKS_BY_ID } from "@/features/office/office-plan";
import { ApiError } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { first, plural } from "@/lib/format";

import { listDocuments, searchLaw, type LawHit } from "../api";

const COLOR = DESKS_BY_ID.library.color;

const EXAMPLES = [
  "VDS on IT services",
  "When is TDS deposited?",
  "How to issue Mushak-6.6",
];

type Query = Record<string, string | string[] | undefined>;

async function findHits(query: string): Promise<LawHit[] | string> {
  try {
    return await searchLaw(query);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return error.status === 503
      ? "The search is resting right now. Please try again in a minute."
      : error.message;
  }
}

function HitCard({ hit }: { hit: LawHit }) {
  return (
    <li className="space-y-1.5 rounded-xl border border-slate-200 bg-white p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-900">
            {hit.section ?? hit.title}
          </p>
          <p className="truncate text-[11px] text-slate-500">📄 {hit.title}</p>
        </div>
        <span className="shrink-0 rounded bg-teal-50 px-1.5 py-0.5 text-[11px] font-medium text-teal-700">
          {Math.round(hit.similarity * 100)}% match
        </span>
      </div>
      <p className="line-clamp-6 text-xs whitespace-pre-line text-slate-700">
        {hit.content.replace(/^#+\s*/gm, "")}
      </p>
    </li>
  );
}

export async function LibraryDesk({ query }: { query: Query }) {
  const search = (first(query.q) ?? "").trim();
  const searching = search.length >= 3;

  const [user, documents, hits] = await Promise.all([
    getCurrentUser(),
    listDocuments(),
    searching ? findHits(search) : Promise.resolve(null),
  ]);
  const firstName = user.full_name.split(" ")[0];

  const intro = !searching
    ? `Hi ${firstName}! I keep ${plural(documents.length, "law document")}. Ask me a question and I'll find the right section.`
    : typeof hits === "string"
      ? hits
      : hits && hits.length > 0
        ? `I found ${plural(hits.length, "section")} about "${search}".`
        : `I couldn't find anything close to "${search}". Try other words.`;

  return (
    <>
      <StaffSays color={COLOR}>{intro}</StaffSays>

      <Form action="/reception/library" scroll={false} className="flex gap-2">
        <input
          name="q"
          defaultValue={search}
          minLength={3}
          maxLength={500}
          placeholder="Search the tax law…"
          className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-200"
        />
        <button
          type="submit"
          className="rounded-lg bg-teal-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-teal-500"
        >
          Search
        </button>
      </Form>

      {!searching && (
        <div className="flex flex-wrap gap-1.5">
          {EXAMPLES.map((example) => (
            <Link
              key={example}
              href={`/reception/library?q=${encodeURIComponent(example)}`}
              scroll={false}
              className="rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs text-teal-900 transition hover:bg-teal-100"
            >
              {example}
            </Link>
          ))}
        </div>
      )}

      {Array.isArray(hits) && hits.length > 0 && (
        <ul className="space-y-2">
          {hits.map((hit) => (
            <HitCard key={`${hit.source}:${hit.section}`} hit={hit} />
          ))}
        </ul>
      )}

      <section className="space-y-2">
        <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
          On the shelf
        </h3>
        <ul className="space-y-1.5">
          {documents.map((document) => (
            <li
              key={document.id}
              className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2"
            >
              <span className="text-xs text-slate-800">{document.title}</span>
              <span className="shrink-0 text-[11px] text-slate-400">
                {plural(document.chunk_count, "section")}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

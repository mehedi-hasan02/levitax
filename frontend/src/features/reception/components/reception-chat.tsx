"use client";

import { useEffect, useRef, useState, useTransition } from "react";

import { useOfficeEvents } from "@/features/office/office-events";
import { DESKS_BY_ID } from "@/features/office/office-plan";
import { formatDate } from "@/lib/format";

import {
  askReception,
  listPastChats,
  openPastChat,
  type PastChat,
} from "../chat-actions";
import { visitsForTools } from "../tasks";
import { RichText } from "./rich-text";

const SUGGESTIONS = [
  "How much VDS on a ৳50,000 IT services bill?",
  "What deadlines are coming up?",
  "Which vendors are missing a TIN?",
  "How do I issue Mushak-6.6?",
];

const RECEPTION_COLOR = DESKS_BY_ID.assistant.color;

export function ReceptionChat() {
  const { chat, sendVisits } = useOfficeEvents();
  const { messages, setMessages, sessionId, setSessionId } = chat;
  const [draft, setDraft] = useState("");
  const [pending, startTransition] = useTransition();
  const [past, setPast] = useState<PastChat[] | null>(null);
  const [pastError, setPastError] = useState<string | null>(null);
  const [loadingPast, startLoadingPast] = useTransition();
  const endRef = useRef<HTMLDivElement>(null);

  function togglePast() {
    if (past) {
      setPast(null);
      return;
    }
    setPastError(null);
    startLoadingPast(async () => {
      const chats = await listPastChats();
      if (chats) setPast(chats);
      else setPastError("Past chats couldn't be loaded. Please try again.");
    });
  }

  function openChat(id: string) {
    setPastError(null);
    startLoadingPast(async () => {
      const reply = await openPastChat(id);
      if (!reply.ok) {
        setPastError(reply.error);
        return;
      }
      const base = Date.now();
      setSessionId(id);
      setMessages(
        reply.messages.map((message, index) => ({
          id: base + index,
          role: message.role,
          text: message.text,
          helpers: visitsForTools(message.tools).map((visit) => visit.desk),
          sources: message.sources,
        })),
      );
      setPast(null);
    });
  }

  function newChat() {
    setMessages([]);
    setSessionId(null);
    setPast(null);
  }

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, pending]);

  function ask(question: string) {
    const text = question.trim();
    if (!text || pending) return;
    setDraft("");
    setMessages((current) => [
      ...current,
      { id: Date.now(), role: "user", text },
    ]);

    startTransition(async () => {
      const reply = await askReception(text, sessionId);
      if (!reply.ok) {
        setMessages((current) => [
          ...current,
          { id: Date.now(), role: "error", text: reply.error },
        ]);
        return;
      }
      const visits = visitsForTools(reply.tools);
      setSessionId(reply.sessionId);
      setMessages((current) => [
        ...current,
        {
          id: Date.now(),
          role: "assistant",
          text: reply.answer,
          helpers: visits.map((visit) => visit.desk),
          sources: reply.sources,
        },
      ]);
      if (visits.length > 0) sendVisits(visits);
    });
  }

  return (
    <section className="space-y-3 border-t border-slate-200 pt-4">
      <div className="flex items-center gap-2">
        <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
          Ask Reception
        </h3>
        <div className="ml-auto flex gap-1.5">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={newChat}
              disabled={pending}
              className="rounded-full border border-slate-200 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              New chat
            </button>
          )}
          <button
            type="button"
            onClick={togglePast}
            disabled={pending || loadingPast}
            aria-expanded={past !== null}
            className="rounded-full border border-slate-200 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          >
            {loadingPast ? "Loading…" : past ? "Hide past chats" : "Past chats"}
          </button>
        </div>
      </div>

      {pastError && (
        <p
          role="alert"
          className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700"
        >
          {pastError}
        </p>
      )}

      {past && (
        <div className="rounded-xl border border-slate-200 bg-white">
          {past.length === 0 ? (
            <p className="px-3 py-3 text-xs text-slate-500">
              No past chats yet. Ask something and it will be saved here.
            </p>
          ) : (
            <ul className="max-h-56 divide-y divide-slate-100 overflow-y-auto">
              {past.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => openChat(item.id)}
                    disabled={loadingPast}
                    className={`flex w-full items-center gap-2 px-3 py-2 text-left text-xs transition hover:bg-amber-50 disabled:opacity-50 ${
                      item.id === sessionId ? "bg-amber-50" : ""
                    }`}
                  >
                    <span className="min-w-0 flex-1 truncate text-slate-800">
                      {item.title}
                    </span>
                    <span className="shrink-0 text-[11px] text-slate-400">
                      {formatDate(item.updatedAt)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {messages.length === 0 && (
        <div className="flex flex-wrap gap-1.5">
          {SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => ask(suggestion)}
              className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs text-amber-900 transition hover:bg-amber-100"
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}

      <div className="space-y-3">
        {messages.map((message) =>
          message.role === "user" ? (
            <p
              key={message.id}
              className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-slate-900 px-3.5 py-2 text-sm text-white"
            >
              {message.text}
            </p>
          ) : message.role === "error" ? (
            <p
              key={message.id}
              role="alert"
              className="rounded-xl bg-red-50 px-3.5 py-2 text-sm text-red-700"
            >
              {message.text}
            </p>
          ) : (
            <div key={message.id} className="space-y-1.5">
              {message.helpers && message.helpers.length > 0 && (
                <p className="flex flex-wrap items-center gap-1 text-[11px] text-slate-500">
                  Checked with
                  {message.helpers.map((desk) => (
                    <span
                      key={desk}
                      className="rounded-full px-2 py-0.5 font-medium text-white"
                      style={{ backgroundColor: DESKS_BY_ID[desk].color }}
                    >
                      {DESKS_BY_ID[desk].title}
                    </span>
                  ))}
                </p>
              )}
              <div
                className="rounded-2xl rounded-tl-sm border-2 bg-white px-3.5 py-2 text-sm text-slate-800"
                style={{ borderColor: RECEPTION_COLOR }}
              >
                <RichText text={message.text} />
              </div>
              {message.sources && message.sources.length > 0 && (
                <div className="space-y-1 text-[11px]">
                  <p className="text-slate-500">From the law library:</p>
                  <ul className="flex flex-wrap gap-1">
                    {message.sources.map((source) => (
                      <li
                        key={source.title}
                        title={
                          source.sections.length > 0
                            ? `Sections: ${source.sections.join(", ")}`
                            : undefined
                        }
                        className="rounded bg-teal-50 px-2 py-0.5 text-teal-800"
                      >
                        📄 {source.title}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ),
        )}
        {pending && (
          <p className="w-fit animate-pulse rounded-2xl bg-amber-50 px-3.5 py-2 text-sm text-amber-900">
            Checking with the team…
          </p>
        )}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          ask(draft);
        }}
        className="flex items-end gap-2"
      >
        <textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              ask(draft);
            }
          }}
          rows={2}
          maxLength={2000}
          placeholder="Ask about rates, deadlines, vendors or the law…"
          className="flex-1 resize-none rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-200"
        />
        <button
          type="submit"
          disabled={pending || !draft.trim()}
          className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-400 disabled:opacity-50"
        >
          Ask
        </button>
      </form>
    </section>
  );
}

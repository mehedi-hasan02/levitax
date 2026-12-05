import Link from "next/link";
import type { ReactNode } from "react";

import { DESKS_BY_ID, type StaffDesk } from "@/features/office/office-plan";

const RECEPTION = DESKS_BY_ID.assistant;

export function DeskPanel({
  helper,
  children,
}: {
  helper?: StaffDesk;
  children: ReactNode;
}) {
  const desk = RECEPTION;
  return (
    <aside className="animate-slide-in absolute inset-0 z-20 flex flex-col overflow-hidden bg-white/95 shadow-2xl backdrop-blur sm:inset-auto sm:top-20 sm:right-4 sm:bottom-4 sm:w-[440px] sm:rounded-2xl sm:border sm:border-white/60">
      <header className="flex items-center gap-3 border-b border-slate-200 px-5 py-4">
        <span
          className="flex size-10 items-center justify-center rounded-full text-sm font-semibold text-white"
          style={{ backgroundColor: desk.color }}
        >
          {desk.title[0]}
        </span>
        <div className="flex-1 leading-tight">
          <h2 className="font-semibold">{desk.title}</h2>
          <p className="text-xs text-slate-500">{desk.role}</p>
        </div>
        <Link
          href="/"
          scroll={false}
          aria-label="Close and go back to the office"
          className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
        >
          <svg viewBox="0 0 20 20" className="size-5" aria-hidden="true">
            <path
              d="M5 5l10 10M15 5L5 15"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </Link>
      </header>
      {helper && (
        <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-5 py-2 text-xs">
          <Link
            href="/reception"
            scroll={false}
            className="font-medium text-slate-600 hover:text-slate-900"
          >
            ← Reception
          </Link>
          <span className="text-slate-300">/</span>
          <span
            className="size-2 rounded-full"
            style={{ backgroundColor: helper.color }}
          />
          <span className="font-medium text-slate-700">
            {helper.title} is helping you
          </span>
        </div>
      )}
      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
        {children}
      </div>
    </aside>
  );
}

export function StaffSays({
  color,
  children,
}: {
  color: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start gap-2">
      <span
        className="mt-1.5 size-2.5 shrink-0 rounded-full"
        style={{ backgroundColor: color }}
      />
      <p
        className="rounded-2xl rounded-tl-sm border-2 bg-white px-3.5 py-2 text-sm text-slate-800 shadow-sm"
        style={{ borderColor: color }}
      >
        {children}
      </p>
    </div>
  );
}

export function PanelLoading() {
  return (
    <aside className="absolute inset-0 z-20 flex items-center justify-center bg-white/90 shadow-2xl sm:inset-auto sm:top-20 sm:right-4 sm:bottom-4 sm:w-[440px] sm:rounded-2xl">
      <p className="animate-pulse text-sm text-slate-500">
        Reception is on it…
      </p>
    </aside>
  );
}

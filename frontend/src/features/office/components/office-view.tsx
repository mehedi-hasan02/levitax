"use client";

import dynamic from "next/dynamic";

import type { DeskNotes } from "../desk-notes";

export function OfficeLoading() {
  return (
    <div className="flex h-full items-center justify-center">
      <p className="animate-pulse text-sm text-slate-500">
        Opening the office…
      </p>
    </div>
  );
}

const OfficeScene = dynamic(() => import("./office-scene"), {
  ssr: false,
  loading: OfficeLoading,
});

export function OfficeView({ notes }: { notes: DeskNotes }) {
  return (
    <div className="absolute inset-0">
      <OfficeScene notes={notes} />
    </div>
  );
}

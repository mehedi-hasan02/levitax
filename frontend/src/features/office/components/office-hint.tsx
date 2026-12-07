"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function OfficeHint() {
  const atReception = usePathname().startsWith("/reception");

  return (
    <div className="pointer-events-none absolute bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap">
      {!atReception && (
        <Link
          href="/reception"
          scroll={false}
          className="pointer-events-auto rounded-full bg-amber-500 px-4 py-2 text-sm font-semibold text-white shadow-lg transition hover:bg-amber-400"
        >
          Talk to Reception
        </Link>
      )}
      <span className="hidden rounded-full bg-white/85 px-3 py-1.5 text-xs text-slate-600 shadow-sm sm:inline">
        Click anyone to open their desk · Drag to look · Scroll to zoom
      </span>
    </div>
  );
}

import Link from "next/link";

import type { Role } from "@/lib/auth";

import {
  QUICK_ACTIONS,
  ROLE_INTROS,
  type WorkItem,
  type WorkTone,
} from "../work";

const TONES: Record<WorkTone, { dot: string; label: string; button: string }> =
  {
    late: {
      dot: "bg-red-500",
      label: "text-red-600",
      button: "bg-red-600 text-white hover:bg-red-500",
    },
    soon: {
      dot: "bg-amber-500",
      label: "text-amber-700",
      button: "bg-amber-500 text-white hover:bg-amber-400",
    },
    todo: {
      dot: "bg-slate-300",
      label: "text-slate-500",
      button: "bg-slate-900 text-white hover:bg-slate-700",
    },
  };

const MAX_ITEMS = 6;

export function TodaysWork({ role, items }: { role: Role; items: WorkItem[] }) {
  const shown = items.slice(0, MAX_ITEMS);

  return (
    <section className="space-y-2">
      <div className="flex items-baseline justify-between">
        <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
          Today&apos;s work
        </h3>
        <span className="text-[11px] text-slate-400">Signed in as {role}</span>
      </div>
      <p className="text-xs text-slate-600">{ROLE_INTROS[role]}</p>

      {shown.length === 0 ? (
        <p className="rounded-xl bg-emerald-50 px-3 py-3 text-sm text-emerald-800">
          All clear. Nothing is waiting right now 🎉
        </p>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {shown.map((item) => {
            const tone = TONES[item.tone];
            return (
              <li
                key={item.key}
                className="flex items-center gap-3 px-3 py-2.5"
              >
                <span className={`size-2 shrink-0 rounded-full ${tone.dot}`} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-900">
                    {item.title}
                  </p>
                  <p className={`text-[11px] ${tone.label}`}>{item.detail}</p>
                </div>
                <Link
                  href={item.href}
                  scroll={false}
                  className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${tone.button}`}
                >
                  {item.action}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {items.length > shown.length && (
        <p className="text-[11px] text-slate-400">
          And {items.length - shown.length} more at the desks below.
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {QUICK_ACTIONS[role].map((quick) => (
          <Link
            key={quick.href}
            href={quick.href}
            scroll={false}
            className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            {quick.label}
          </Link>
        ))}
      </div>
    </section>
  );
}

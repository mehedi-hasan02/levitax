import type { DashboardSummary } from "@/features/dashboard/api";
import type { User } from "@/lib/auth";

import type { DeskId } from "./office-plan";

export type DeskNote = {
  title?: string;
  note: string;
  alert?: boolean;
};

export type DeskNotes = Partial<Record<DeskId, DeskNote>>;

const taka = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function deadlinesNote({ deadlines }: DashboardSummary): DeskNote {
  if (deadlines.overdue > 0) {
    return { note: `${deadlines.overdue} overdue`, alert: true };
  }
  const next = deadlines.next[0];
  if (!next) return { note: "No open deadlines" };
  if (next.days_left === 0) return { note: "Next due today", alert: true };
  return { note: `Next due in ${plural(next.days_left, "day")}` };
}

function vendorsNote({ vendors }: DashboardSummary): DeskNote {
  const gaps = vendors.missing_tin + vendors.missing_bin;
  if (gaps === 0) return { note: "All TINs and BINs on file" };
  return {
    note: `${vendors.missing_tin} missing TIN · ${vendors.missing_bin} missing BIN`,
    alert: true,
  };
}

function paymentsNote({ pending_deposits }: DashboardSummary): DeskNote {
  if (pending_deposits.count === 0) return { note: "Nothing to deposit" };
  const total = taka.format(Number(pending_deposits.total));
  return {
    note: `${plural(pending_deposits.count, "deposit")} due · ৳${total}`,
  };
}

export function buildDeskNotes(
  user: User,
  summary: DashboardSummary,
): DeskNotes {
  return {
    manager: {
      title: user.full_name,
      note: `Manager · ${user.role[0].toUpperCase()}${user.role.slice(1)}`,
    },
    assistant: { note: "Ask me anything" },
    deadlines: deadlinesNote(summary),
    vendors: vendorsNote(summary),
    payments: paymentsNote(summary),
  };
}

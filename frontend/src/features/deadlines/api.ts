import "server-only";

import { authedFetch } from "@/lib/auth";

export type TaxType = "TDS" | "VDS" | "VAT_RETURN" | "TDS_RETURN" | "OTHER";

export type Deadline = {
  id: string;
  title: string;
  tax_type: TaxType;
  due_date: string;
  period_label: string | null;
  fiscal_year: string;
  description: string | null;
  law_reference: string | null;
  status: "open" | "done";
  completed_at: string | null;
  days_left: number;
  is_overdue: boolean;
};

type DeadlinePage = { items: Deadline[]; total: number };

export const DEADLINE_FILTERS = ["open", "overdue", "done", "all"] as const;

export type DeadlineFilter = (typeof DEADLINE_FILTERS)[number];

export function isDepositDeadline(deadline: Deadline) {
  return deadline.tax_type === "TDS" || deadline.tax_type === "VDS";
}

export async function getDeadline(id: string) {
  return authedFetch<Deadline>(`/deadlines/${id}`);
}

export async function listDeadlines(filter: DeadlineFilter) {
  const query = new URLSearchParams({ size: "100" });
  if (filter === "open") query.set("status", "open");
  if (filter === "done") query.set("status", "done");
  if (filter === "overdue") query.set("overdue_only", "true");
  return authedFetch<DeadlinePage>(`/deadlines?${query}`);
}

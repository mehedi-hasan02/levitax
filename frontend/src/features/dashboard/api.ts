import "server-only";

import { cache } from "react";

import { authedFetch } from "@/lib/auth";

export type DeadlineSummary = {
  id: string;
  title: string;
  due_date: string;
  days_left: number;
  is_overdue: boolean;
};

export type DashboardSummary = {
  as_of: string;
  this_month: { month: string; payments: number; tds: string; vds: string };
  pending_deposits: { count: number; tds: string; vds: string; total: string };
  vendors: { missing_tin: number; missing_bin: number };
  certificates_to_issue: number;
  deadlines: { overdue: number; next: DeadlineSummary[] };
};

export const getDashboardSummary = cache(() =>
  authedFetch<DashboardSummary>("/dashboard/summary"),
);

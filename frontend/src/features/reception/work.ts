import type { DashboardSummary } from "@/features/dashboard/api";
import { isDepositDeadline, type Deadline } from "@/features/deadlines/api";
import type { Payment } from "@/features/payments/api";
import type { Role } from "@/lib/auth";
import { dueText, monthLabel, plural, taka } from "@/lib/format";

export type WorkTone = "late" | "soon" | "todo";

export type WorkItem = {
  key: string;
  tone: WorkTone;
  title: string;
  detail: string;
  action: string;
  href: string;
};

type Kind = "deposit" | "deadline" | "certificates" | "vendors";

const ACTIONS: Record<Kind, Record<Role, string>> = {
  deposit: { admin: "Deposit", accountant: "Prepare", auditor: "Review" },
  deadline: { admin: "Do it", accountant: "Prepare", auditor: "Review" },
  certificates: { admin: "Issue", accountant: "View", auditor: "Review" },
  vendors: { admin: "Fix", accountant: "View", auditor: "Review" },
};

const SOON_DAYS = 14;

const TONE_ORDER: Record<WorkTone, number> = { late: 0, soon: 1, todo: 2 };

function toneOf(deadline: Deadline | undefined): WorkTone {
  if (!deadline) return "todo";
  if (deadline.is_overdue) return "late";
  return deadline.days_left <= SOON_DAYS ? "soon" : "todo";
}

export function buildWork({
  role,
  summary,
  pending,
  open,
}: {
  role: Role;
  summary: DashboardSummary;
  pending: Payment[];
  open: Deadline[];
}): WorkItem[] {
  const items: WorkItem[] = [];
  const covered = new Set<string>();

  const months = new Map<string, Payment[]>();
  for (const payment of pending) {
    const month = payment.payment_date.slice(0, 7);
    months.set(month, [...(months.get(month) ?? []), payment]);
  }

  for (const [month, payments] of [...months].sort()) {
    const related = open
      .filter((d) => isDepositDeadline(d) && d.period_label === month)
      .sort((a, b) => a.due_date.localeCompare(b.due_date));
    related.forEach((d) => covered.add(d.id));
    const first = related[0];
    let tds = 0;
    let vds = 0;
    for (const payment of payments) {
      tds += Number(payment.tds_amount);
      vds += Number(payment.vds_amount);
    }
    items.push({
      key: `deposit-${month}`,
      tone: toneOf(first),
      title: `Deposit the tax for ${monthLabel(month)}`,
      detail: [
        plural(payments.length, "payment"),
        `${taka(tds)} TDS + ${taka(vds)} VDS`,
        first && dueText(first.days_left, first.is_overdue),
      ]
        .filter(Boolean)
        .join(" · "),
      action: ACTIONS.deposit[role],
      href: `/reception/payments?month=${month}`,
    });
  }

  for (const deadline of open) {
    if (covered.has(deadline.id)) continue;
    if (!deadline.is_overdue && deadline.days_left > SOON_DAYS) continue;
    items.push({
      key: `deadline-${deadline.id}`,
      tone: toneOf(deadline),
      title: deadline.title,
      detail: isDepositDeadline(deadline)
        ? `Nothing left to deposit · ${dueText(deadline.days_left, deadline.is_overdue)}`
        : dueText(deadline.days_left, deadline.is_overdue),
      action: ACTIONS.deadline[role],
      href: `/reception/deadlines?work=${deadline.id}`,
    });
  }

  const { certificates_to_issue: certificates, vendors } = summary;
  if (certificates > 0) {
    items.push({
      key: "certificates",
      tone: "todo",
      title: `Issue ${plural(certificates, "certificate")}`,
      detail: "Deposited, but the supplier has no certificate yet",
      action: ACTIONS.certificates[role],
      href: "/reception/payments?show=certificates",
    });
  }
  if (vendors.missing_tin > 0) {
    items.push({
      key: "missing-tin",
      tone: "todo",
      title: `${plural(vendors.missing_tin, "vendor")} without a TIN`,
      detail: "Ask the supplier for their 12-digit TIN",
      action: ACTIONS.vendors[role],
      href: "/reception/vendors?show=missing-tin",
    });
  }
  if (vendors.missing_bin > 0) {
    items.push({
      key: "missing-bin",
      tone: "todo",
      title: `${plural(vendors.missing_bin, "vendor")} without a BIN`,
      detail: "Ask the supplier for their 13-digit BIN",
      action: ACTIONS.vendors[role],
      href: "/reception/vendors?show=missing-bin",
    });
  }

  return items.sort((a, b) => TONE_ORDER[a.tone] - TONE_ORDER[b.tone]);
}

export const ROLE_INTROS: Record<Role, string> = {
  admin:
    "You're the finance manager: you record bills, deposit tax and approve. Here's what needs you.",
  accountant:
    "You prepare the work: check deductions and get deposit sheets ready. An admin saves the changes.",
  auditor:
    "You're the reviewer. You can open everything, but nothing can be changed from your account.",
};

export const QUICK_ACTIONS: Record<Role, { label: string; href: string }[]> = {
  admin: [
    { label: "+ Record a bill", href: "/reception/payments?new=1" },
    { label: "+ Add a vendor", href: "/reception/vendors?new=1" },
    { label: "Team", href: "/reception/team" },
  ],
  accountant: [
    { label: "Check a bill's deduction", href: "/reception/payments?new=1" },
    { label: "Waiting deposits", href: "/reception/payments?show=pending" },
  ],
  auditor: [
    { label: "Deposited payments", href: "/reception/payments?show=deposited" },
    { label: "Finished deadlines", href: "/reception/deadlines?show=done" },
  ],
};

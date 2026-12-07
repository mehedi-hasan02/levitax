import Link from "next/link";

import { StaffSays } from "@/features/desks/components/desk-panel";
import { DESKS_BY_ID } from "@/features/office/office-plan";
import { listPaymentsBetween, totalsOf } from "@/features/payments/api";
import type { Role } from "@/lib/auth";
import {
  dueText,
  formatDate,
  isMonth,
  monthLabel,
  periodRange,
  plural,
  taka,
} from "@/lib/format";

import { ConfirmButton } from "@/features/desks/components/confirm-button";

import { deleteDeadline } from "../actions";
import { getDeadline, isDepositDeadline, type Deadline } from "../api";
import { StatusButton } from "./status-button";

const COLOR = DESKS_BY_ID.deadlines.color;

function stepsFor(deadline: Deadline, waiting: number): string[] {
  const deposit =
    waiting > 0
      ? `Deposit the ${plural(waiting, "payment")} still waiting first.`
      : "Every payment in this period is deposited.";
  switch (deadline.tax_type) {
    case "TDS":
    case "VDS":
      if (waiting === 0) return [deposit, "Mark this deadline done."];
      return [
        `Pay the ${deadline.tax_type} deducted in this period at the bank with one challan.`,
        "Enter the challan number on the deposit sheet. The payments and this deadline are then updated for you.",
      ];
    case "VAT_RETURN":
      return [
        deposit,
        "Use the VDS total below for the VAT return (Mushak-9.1) and file it on the NBR VAT online system.",
        "Mark this deadline done after filing.",
      ];
    case "TDS_RETURN":
      return [
        deposit,
        "Use the TDS total below and the challan list for the half-yearly withholding tax return.",
        "Mark this deadline done after filing.",
      ];
    default:
      return ["Finish the work described above, then mark this deadline done."];
  }
}

const ROLE_NOTES: Record<Exclude<Role, "admin">, string> = {
  accountant:
    "Prepare the figures and the challans. An admin marks the deadline done.",
  auditor: "You can review this deadline. Only an admin can change it.",
};

export async function DeadlineWork({ id, role }: { id: string; role: Role }) {
  const deadline = await getDeadline(id);
  const range = periodRange(deadline.period_label);
  const payments = range ? (await listPaymentsBetween(range)).items : [];
  const totals = totalsOf(payments);
  const waiting = payments.filter((p) => p.deposit_status === "pending").length;
  const done = deadline.status === "done";
  const sheet =
    isDepositDeadline(deadline) && isMonth(deadline.period_label)
      ? deadline.period_label
      : null;

  return (
    <>
      <StaffSays color={COLOR}>
        {done
          ? `${deadline.title} is done.`
          : `${deadline.title} is ${dueText(deadline.days_left, deadline.is_overdue)}. Here's how to finish it.`}
      </StaffSays>

      <div className="space-y-1 rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-600">
        <p>
          Due <strong>{formatDate(deadline.due_date)}</strong>
          {deadline.period_label &&
            ` · Period ${isMonth(deadline.period_label) ? monthLabel(deadline.period_label) : deadline.period_label}`}
        </p>
        {deadline.law_reference && <p>{deadline.law_reference}</p>}
        {deadline.description && <p>{deadline.description}</p>}
      </div>

      {!done && (
        <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-700">
          {stepsFor(deadline, waiting).map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      )}

      {range && (
        <dl className="grid grid-cols-3 gap-2 text-center">
          {[
            ["Payments", String(totals.count)],
            ["TDS", taka(totals.tds)],
            ["VDS", taka(totals.vds)],
          ].map(([title, value]) => (
            <div key={title} className="rounded-xl bg-slate-50 px-2 py-2">
              <dt className="text-[11px] text-slate-500">{title}</dt>
              <dd className="text-sm font-semibold text-slate-900">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {sheet && waiting > 0 && !done && (
          <Link
            href={`/reception/payments?month=${sheet}`}
            scroll={false}
            className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-violet-500"
          >
            Open the deposit sheet
          </Link>
        )}
        {!sheet && waiting > 0 && !done && (
          <Link
            href="/reception/payments?show=pending"
            scroll={false}
            className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-violet-500"
          >
            See waiting payments
          </Link>
        )}
        <Link
          href={`/reception/library?q=${encodeURIComponent(deadline.title.replace(/ for .*$/, ""))}`}
          scroll={false}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          What does the law say?
        </Link>
        {role === "admin" && (!sheet || waiting === 0 || done) && (
          <div className="ml-auto">
            <StatusButton
              id={deadline.id}
              title={deadline.title}
              done={done}
              show="open"
            />
          </div>
        )}
      </div>

      {role !== "admin" && (
        <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900">
          {ROLE_NOTES[role]}
        </p>
      )}

      <div className="flex items-center justify-between gap-2">
        <Link
          href="/reception/deadlines"
          scroll={false}
          className="text-xs text-slate-500 hover:text-slate-800"
        >
          ← All deadlines
        </Link>
        {role === "admin" && (
          <Link
            href={`/reception/deadlines?edit=${deadline.id}`}
            scroll={false}
            className="ml-auto rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Edit
          </Link>
        )}
        {role === "admin" && (
          <ConfirmButton
            action={deleteDeadline}
            fields={{ id: deadline.id, title: deadline.title }}
            label="Delete deadline"
            busyLabel="Deleting…"
            confirm={`Delete "${deadline.title}"?`}
          />
        )}
      </div>
    </>
  );
}

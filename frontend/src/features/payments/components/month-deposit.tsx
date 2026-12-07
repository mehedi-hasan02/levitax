import Link from "next/link";

import { isDepositDeadline, listDeadlines } from "@/features/deadlines/api";
import { StatusButton } from "@/features/deadlines/components/status-button";
import { StaffSays } from "@/features/desks/components/desk-panel";
import { DESKS_BY_ID } from "@/features/office/office-plan";
import type { Role } from "@/lib/auth";
import {
  dueText,
  formatDate,
  monthLabel,
  periodRange,
  plural,
  taka,
  todayInDhaka,
} from "@/lib/format";

import { listPaymentsBetween, totalsOf } from "../api";
import { DepositMonthForm } from "./payment-steps";

const COLOR = DESKS_BY_ID.payments.color;

const ROLE_NOTES: Record<Exclude<Role, "admin">, string> = {
  accountant:
    "Your deposit sheet is ready. Pay one TDS challan and one VDS challan for these totals at the bank, then ask an admin to enter the challan numbers here.",
  auditor:
    "This tax was taken from suppliers but has not been paid to the government yet.",
};

export async function MonthDeposit({
  month,
  role,
}: {
  month: string;
  role: Role;
}) {
  const range = periodRange(month);
  const [page, open] = await Promise.all([
    range ? listPaymentsBetween(range, "pending") : { items: [], total: 0 },
    listDeadlines("open"),
  ]);
  const payments = page.items;
  const totals = totalsOf(payments);
  const deadlines = open.items.filter(
    (deadline) =>
      isDepositDeadline(deadline) && deadline.period_label === month,
  );
  const label = monthLabel(month);

  if (payments.length === 0) {
    return (
      <>
        <StaffSays color={COLOR}>
          Everything deducted in {label} is already deposited.
          {deadlines.length > 0 &&
            (role === "admin"
              ? " These deadlines are still open, so you can mark them done:"
              : " An admin can now mark the deposit deadlines done.")}
        </StaffSays>
        {role === "admin" && deadlines.length > 0 && (
          <ul className="space-y-2">
            {deadlines.map((deadline) => (
              <li
                key={deadline.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3 text-sm"
              >
                {deadline.title}
                <StatusButton
                  id={deadline.id}
                  title={deadline.title}
                  done={false}
                  show="open"
                />
              </li>
            ))}
          </ul>
        )}
        <BackLink />
      </>
    );
  }

  return (
    <>
      <StaffSays color={COLOR}>
        Deposit sheet for {label}: {plural(totals.count, "payment")} still
        waiting.
        {deadlines.map((deadline) => (
          <span key={deadline.id} className="block text-xs text-slate-500">
            {deadline.title}: {formatDate(deadline.due_date)} (
            {dueText(deadline.days_left, deadline.is_overdue)})
          </span>
        ))}
      </StaffSays>

      <dl className="grid grid-cols-3 gap-2 text-center">
        {[
          ["TDS to pay", taka(totals.tds)],
          ["VDS to pay", taka(totals.vds)],
          ["Total", taka(totals.tds + totals.vds)],
        ].map(([title, value]) => (
          <div key={title} className="rounded-xl bg-slate-50 px-2 py-2">
            <dt className="text-[11px] text-slate-500">{title}</dt>
            <dd className="text-sm font-semibold text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>

      {role === "admin" ? (
        <DepositMonthForm
          month={month}
          count={totals.count}
          needsTds={totals.tds > 0}
          needsVds={totals.vds > 0}
          today={todayInDhaka()}
        />
      ) : (
        <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900">
          {ROLE_NOTES[role]}
        </p>
      )}

      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white text-xs">
        {payments.map((payment) => (
          <li
            key={payment.id}
            className="flex items-center justify-between gap-2 px-3 py-2"
          >
            <div className="min-w-0">
              <p className="truncate font-medium text-slate-800">
                {payment.vendor_name}
              </p>
              <p className="text-slate-500">
                {payment.invoice_no} · {formatDate(payment.payment_date)}
              </p>
            </div>
            <p className="shrink-0 text-right text-slate-600">
              TDS {taka(payment.tds_amount)}
              <br />
              VDS {taka(payment.vds_amount)}
            </p>
          </li>
        ))}
      </ul>
      <BackLink />
    </>
  );
}

function BackLink() {
  return (
    <Link
      href="/reception/payments"
      scroll={false}
      className="block text-center text-xs text-slate-500 hover:text-slate-800"
    >
      ← All payments
    </Link>
  );
}

import Link from "next/link";

import { getDashboardSummary } from "@/features/dashboard/api";
import { ConfirmButton } from "@/features/desks/components/confirm-button";
import { StaffSays } from "@/features/desks/components/desk-panel";
import { DESKS_BY_ID } from "@/features/office/office-plan";
import { listRates, servicesOf } from "@/features/rates/api";
import { listVendors } from "@/features/vendors/api";
import { getCurrentUser } from "@/lib/auth";
import {
  first,
  formatDate,
  isMonth,
  monthLabel,
  plural,
  taka,
  todayInDhaka,
} from "@/lib/format";

import {
  PAYMENT_FILTERS,
  getPayment,
  listPayments,
  type Payment,
  type PaymentFilter,
} from "../api";
import { deletePayment } from "../actions";
import { MonthDeposit } from "./month-deposit";
import { PaymentForm } from "./payment-form";
import {
  CertificateButton,
  DepositForm,
  IssueAllButton,
} from "./payment-steps";

const COLOR = DESKS_BY_ID.payments.color;

type Query = Record<string, string | string[] | undefined>;

const FILTER_LABELS: Record<PaymentFilter, string> = {
  all: "All",
  pending: "Waiting to deposit",
  deposited: "Deposited",
  certificates: "Certificate due",
};

function parseFilter(value: string | undefined): PaymentFilter {
  return (PAYMENT_FILTERS as readonly string[]).includes(value ?? "")
    ? (value as PaymentFilter)
    : "all";
}

function PaymentCard({
  payment,
  canEdit,
}: {
  payment: Payment;
  canEdit: boolean;
}) {
  const pending = payment.deposit_status === "pending";
  return (
    <li className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-900">
            {payment.vendor_name}
          </p>
          <p className="text-xs text-slate-500">
            {payment.invoice_no} · {formatDate(payment.payment_date)} ·{" "}
            {payment.service_name}
          </p>
        </div>
        {canEdit && pending && (
          <Link
            href={`/reception/payments?deposit=${payment.id}`}
            scroll={false}
            className="shrink-0 rounded-lg bg-violet-600 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-violet-500"
          >
            Deposit
          </Link>
        )}
        {canEdit && !pending && !payment.certificate_issued && (
          <CertificateButton id={payment.id} invoiceNo={payment.invoice_no} />
        )}
      </div>
      <dl className="grid grid-cols-4 gap-1 text-[11px]">
        {[
          ["Bill", payment.base_amount],
          ["TDS", payment.tds_amount],
          ["VDS", payment.vds_amount],
          ["Paid", payment.net_payable],
        ].map(([label, value]) => (
          <div key={label} className="rounded bg-slate-50 px-1.5 py-1">
            <dt className="text-slate-400">{label}</dt>
            <dd className="font-medium text-slate-800">{taka(value)}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap gap-2">
        {pending ? (
          <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-700">
            Waiting to deposit
          </span>
        ) : (
          <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700">
            Deposited
            {payment.deposited_on && ` ${formatDate(payment.deposited_on)}`}
          </span>
        )}
        {payment.certificate_issued && (
          <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[11px] font-medium text-sky-700">
            Certificate issued
          </span>
        )}
        {canEdit && pending && (
          <div className="ml-auto">
            <ConfirmButton
              action={deletePayment}
              fields={{ id: payment.id, invoice_no: payment.invoice_no }}
              label="Delete"
              busyLabel="Deleting…"
              confirm={`Delete payment ${payment.invoice_no}? Only do this if it was entered by mistake.`}
            />
          </div>
        )}
      </div>
    </li>
  );
}

async function NewPayment({ canSave }: { canSave: boolean }) {
  const [vendors, rates] = await Promise.all([listVendors("all"), listRates()]);
  return (
    <>
      <StaffSays color={COLOR}>
        {canSave
          ? "Tell me about the bill. I'll work out the TDS and VDS before we record it."
          : "Tell me about the bill and I'll work out the TDS and VDS. Only admins can record it."}
      </StaffSays>
      <PaymentForm
        vendors={vendors.items
          .filter((vendor) => vendor.is_active)
          .map((vendor) => ({ value: vendor.id, label: vendor.name }))}
        services={servicesOf(rates.items).map((service) => ({
          value: service.code,
          label: service.name,
        }))}
        today={todayInDhaka()}
        canSave={canSave}
      />
    </>
  );
}

async function DepositPayment({ id }: { id: string }) {
  const payment = await getPayment(id);
  if (payment.deposit_status === "deposited") {
    return (
      <StaffSays color={COLOR}>
        {payment.invoice_no} is already deposited.{" "}
        <Link href="/reception/payments" scroll={false} className="underline">
          Back to payments
        </Link>
      </StaffSays>
    );
  }
  const needsTds = Number(payment.tds_amount) > 0;
  const needsVds = Number(payment.vds_amount) > 0;
  return (
    <>
      <StaffSays color={COLOR}>
        Let&apos;s deposit {payment.invoice_no} for {payment.vendor_name}:{" "}
        {[
          needsTds && `${taka(payment.tds_amount)} TDS`,
          needsVds && `${taka(payment.vds_amount)} VDS`,
        ]
          .filter(Boolean)
          .join(" and ")}
        . Enter the challan number{needsTds && needsVds ? "s" : ""} from the
        bank.
      </StaffSays>
      <DepositForm
        id={payment.id}
        invoiceNo={payment.invoice_no}
        needsTds={needsTds}
        needsVds={needsVds}
        today={todayInDhaka()}
      />
    </>
  );
}

export async function PaymentDesk({ query }: { query: Query }) {
  const filter = parseFilter(first(query.show));
  const saved = first(query.saved);
  const depositId = first(query.deposit);
  const adding = first(query.new) === "1";
  const month = first(query.month);

  const user = await getCurrentUser();
  const canEdit = user.role === "admin";

  if (adding) return <NewPayment canSave={canEdit} />;
  if (isMonth(month)) return <MonthDeposit month={month} role={user.role} />;
  if (depositId && canEdit) return <DepositPayment id={depositId} />;

  const [summary, page] = await Promise.all([
    getDashboardSummary(),
    listPayments(filter),
  ]);
  const firstName = user.full_name.split(" ")[0];
  const pendingMonths = [
    ...new Set(
      page.items
        .filter((payment) => payment.deposit_status === "pending")
        .map((payment) => payment.payment_date.slice(0, 7)),
    ),
  ].sort();
  const { pending_deposits: deposits, certificates_to_issue: certificates } =
    summary;

  const intro = saved
    ? `Done! ${saved}.`
    : deposits.count > 0
      ? `Hi ${firstName}! ${plural(deposits.count, "payment")} ${deposits.count === 1 ? "is" : "are"} waiting to deposit: ${taka(deposits.total)} in all.${certificates > 0 ? ` ${plural(certificates, "certificate")} to issue.` : ""}`
      : certificates > 0
        ? `Hi ${firstName}! Everything is deposited. ${plural(certificates, "certificate")} still to issue.`
        : `Hi ${firstName}! Everything is deposited and every certificate is issued.`;

  return (
    <>
      <StaffSays color={COLOR}>{intro}</StaffSays>

      <div className="flex flex-wrap gap-2">
        {PAYMENT_FILTERS.map((option) => (
          <Link
            key={option}
            href={
              option === "all"
                ? "/reception/payments"
                : `/reception/payments?show=${option}`
            }
            scroll={false}
            className={`rounded-full px-3 py-1 text-xs font-medium transition ${
              filter === option
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            {FILTER_LABELS[option]}
            {option === "pending" && ` (${deposits.count})`}
            {option === "certificates" && ` (${certificates})`}
          </Link>
        ))}
        <Link
          href="/reception/payments?new=1"
          scroll={false}
          className="ml-auto rounded-full bg-violet-600 px-3 py-1 text-xs font-semibold text-white transition hover:bg-violet-500"
        >
          {canEdit ? "+ Record payment" : "Calculate a deduction"}
        </Link>
      </div>

      {filter === "pending" && pendingMonths.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-slate-500">Deposit a whole month:</span>
          {pendingMonths.map((month) => (
            <Link
              key={month}
              href={`/reception/payments?month=${month}`}
              scroll={false}
              className="rounded-full border border-violet-200 bg-violet-50 px-2.5 py-0.5 font-medium text-violet-800 hover:bg-violet-100"
            >
              {monthLabel(month)}
            </Link>
          ))}
        </div>
      )}

      {filter === "certificates" && canEdit && page.items.length > 1 && (
        <IssueAllButton count={page.items.length} />
      )}

      {page.items.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">
          No payments here.
        </p>
      ) : (
        <ul className="space-y-2">
          {page.items.map((payment) => (
            <PaymentCard key={payment.id} payment={payment} canEdit={canEdit} />
          ))}
        </ul>
      )}
      <p className="text-center text-xs text-slate-400">
        {page.total > page.items.length
          ? `Showing the latest ${page.items.length} of ${page.total} payments.`
          : `${plural(page.total, "payment")}.`}
        {!canEdit && " Only admins can record or deposit payments."}
      </p>
    </>
  );
}

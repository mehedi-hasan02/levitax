"use client";

import Link from "next/link";
import { useActionState } from "react";

import {
  depositMonth,
  depositPayment,
  issueAllCertificates,
  issueCertificate,
} from "../actions";

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-200";

export function DepositForm({
  id,
  invoiceNo,
  needsTds,
  needsVds,
  today,
}: {
  id: string;
  invoiceNo: string;
  needsTds: boolean;
  needsVds: boolean;
  today: string;
}) {
  const [state, action, pending] = useActionState(depositPayment, {});

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="invoice_no" value={invoiceNo} />
      {needsTds && (
        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-700">
            TDS challan no.
          </span>
          <input
            name="tds_challan_no"
            required
            maxLength={50}
            className={inputClass}
          />
        </label>
      )}
      {needsVds && (
        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-700">
            VDS challan no.
          </span>
          <input
            name="vds_challan_no"
            required
            maxLength={50}
            className={inputClass}
          />
        </label>
      )}
      <label className="block space-y-1">
        <span className="text-xs font-medium text-slate-700">Deposited on</span>
        <input
          name="deposited_on"
          type="date"
          defaultValue={today}
          className={inputClass}
        />
      </label>
      {state.error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {state.error}
        </p>
      )}
      <div className="flex items-center gap-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50"
        >
          {pending ? "Saving…" : "Mark deposited"}
        </button>
        <Link
          href="/reception/payments"
          scroll={false}
          className="ml-auto text-sm text-slate-500 hover:text-slate-800"
        >
          Back to payments
        </Link>
      </div>
    </form>
  );
}

export function CertificateButton({
  id,
  invoiceNo,
}: {
  id: string;
  invoiceNo: string;
}) {
  const [state, action, pending] = useActionState(issueCertificate, {});

  return (
    <form action={action} className="flex shrink-0 flex-col items-end gap-1">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="invoice_no" value={invoiceNo} />
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
      >
        {pending ? "Issuing…" : "Issue certificate"}
      </button>
      {state.error && (
        <span role="alert" className="text-[11px] text-red-600">
          {state.error}
        </span>
      )}
    </form>
  );
}

export function DepositMonthForm({
  month,
  count,
  needsTds,
  needsVds,
  today,
}: {
  month: string;
  count: number;
  needsTds: boolean;
  needsVds: boolean;
  today: string;
}) {
  const [state, action, pending] = useActionState(depositMonth, {});

  return (
    <form
      action={action}
      className="space-y-3 rounded-xl border border-violet-200 bg-violet-50/60 p-3"
    >
      <p className="text-xs font-semibold text-violet-900">
        Paid at the bank? Enter the challan numbers once and I&apos;ll mark all{" "}
        {count} payments as deposited.
      </p>
      <input type="hidden" name="month" value={month} />
      {needsTds && (
        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-700">
            TDS challan no.
          </span>
          <input
            name="tds_challan_no"
            required
            maxLength={50}
            className={inputClass}
          />
        </label>
      )}
      {needsVds && (
        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-700">
            VDS challan no.
          </span>
          <input
            name="vds_challan_no"
            required
            maxLength={50}
            className={inputClass}
          />
        </label>
      )}
      <label className="block space-y-1">
        <span className="text-xs font-medium text-slate-700">Deposited on</span>
        <input
          name="deposited_on"
          type="date"
          defaultValue={today}
          className={inputClass}
        />
      </label>
      {state.error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50"
      >
        {pending ? "Depositing…" : `Deposit all ${count}`}
      </button>
    </form>
  );
}

export function IssueAllButton({ count }: { count: number }) {
  const [state, action, pending] = useActionState(issueAllCertificates, {});

  return (
    <form
      action={action}
      className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3"
    >
      <p className="text-xs text-emerald-900">
        {state.error ??
          "Sent the certificates to the suppliers? Mark them all at once."}
      </p>
      <button
        type="submit"
        disabled={pending}
        className="shrink-0 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
      >
        {pending ? "Issuing…" : `Issue all ${count}`}
      </button>
    </form>
  );
}

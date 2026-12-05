"use client";

import Link from "next/link";
import { useActionState } from "react";

import { taka } from "@/lib/format";

import { paymentAction, type PaymentFormState } from "../actions";
import type { Breakdown } from "../api";

type Option = { value: string; label: string };
type FieldName = keyof PaymentFormState["values"];

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-200 aria-invalid:border-red-400";

function Label({
  text,
  error,
  children,
}: {
  text: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-medium text-slate-700">{text}</span>
      {children}
      {error && <span className="text-xs text-red-600">{error}</span>}
    </label>
  );
}

function BreakdownCard({ breakdown }: { breakdown: Breakdown }) {
  const rows: [string, string, string?][] = [
    ["Bill amount", taka(breakdown.base_amount)],
    ["VAT on the bill", taka(breakdown.vat_amount)],
    [
      `TDS to cut (${Number(breakdown.tds_percent)}%)`,
      taka(breakdown.tds_amount),
      breakdown.tds_law_ref ?? undefined,
    ],
    [
      `VDS to cut (${Number(breakdown.vds_percent)}%)`,
      taka(breakdown.vds_amount),
      breakdown.vds_law_ref ?? undefined,
    ],
  ];
  return (
    <div className="space-y-2 rounded-xl border-2 border-violet-200 bg-violet-50/60 p-3">
      <p className="text-xs text-violet-900">
        {breakdown.service_name} · FY {breakdown.fiscal_year} ·{" "}
        {breakdown.vendor_name}
      </p>
      <dl className="space-y-1 text-sm">
        {rows.map(([label, value, law]) => (
          <div key={label}>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-600">{label}</dt>
              <dd className="font-medium text-slate-900">{value}</dd>
            </div>
            {law && <p className="text-[11px] text-slate-400">{law}</p>}
          </div>
        ))}
        <div className="flex justify-between gap-2 border-t border-violet-200 pt-1">
          <dt className="font-semibold text-slate-900">Pay the vendor</dt>
          <dd className="font-semibold text-violet-700">
            {taka(breakdown.net_payable)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

export function PaymentForm({
  vendors,
  services,
  today,
  canSave,
}: {
  vendors: Option[];
  services: Option[];
  today: string;
  canSave: boolean;
}) {
  const [state, formAction, pending] = useActionState(paymentAction, {
    values: { payment_date: today, vat_amount: "0" },
  });
  const value = (name: FieldName) => state.values[name] ?? "";
  const error = (name: FieldName) => state.fieldErrors?.[name];
  const invalid = (name: FieldName) => (error(name) ? true : undefined);

  return (
    <form
      key={JSON.stringify(state.values)}
      action={formAction}
      className="space-y-3"
    >
      <Label text="Vendor" error={error("vendor_id")}>
        <select
          name="vendor_id"
          defaultValue={value("vendor_id")}
          aria-invalid={invalid("vendor_id")}
          className={inputClass}
        >
          <option value="">Choose a vendor…</option>
          {vendors.map((vendor) => (
            <option key={vendor.value} value={vendor.value}>
              {vendor.label}
            </option>
          ))}
        </select>
      </Label>

      <Label text="Service" error={error("service_code")}>
        <select
          name="service_code"
          defaultValue={value("service_code")}
          aria-invalid={invalid("service_code")}
          className={inputClass}
        >
          <option value="">Choose a service…</option>
          {services.map((service) => (
            <option key={service.value} value={service.value}>
              {service.label}
            </option>
          ))}
        </select>
      </Label>

      <div className="grid grid-cols-2 gap-3">
        <Label text="Bill amount (৳)" error={error("base_amount")}>
          <input
            name="base_amount"
            type="number"
            min="0.01"
            step="0.01"
            inputMode="decimal"
            defaultValue={value("base_amount")}
            aria-invalid={invalid("base_amount")}
            className={inputClass}
          />
        </Label>
        <Label text="VAT on the bill (৳)" error={error("vat_amount")}>
          <input
            name="vat_amount"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            defaultValue={value("vat_amount")}
            aria-invalid={invalid("vat_amount")}
            className={inputClass}
          />
        </Label>
      </div>

      <Label text="Payment date" error={error("payment_date")}>
        <input
          name="payment_date"
          type="date"
          defaultValue={value("payment_date")}
          aria-invalid={invalid("payment_date")}
          className={inputClass}
        />
      </Label>

      {canSave && (
        <div className="grid grid-cols-2 gap-3">
          <Label text="Invoice no." error={error("invoice_no")}>
            <input
              name="invoice_no"
              maxLength={50}
              defaultValue={value("invoice_no")}
              aria-invalid={invalid("invoice_no")}
              className={inputClass}
            />
          </Label>
          <Label text="Note (optional)">
            <input
              name="description"
              defaultValue={value("description")}
              className={inputClass}
            />
          </Label>
        </div>
      )}

      {state.error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {state.error}
        </p>
      )}

      {state.breakdown && <BreakdownCard breakdown={state.breakdown} />}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="submit"
          name="intent"
          value="preview"
          disabled={pending}
          className="rounded-lg border border-violet-300 px-4 py-2 text-sm font-semibold text-violet-700 transition hover:bg-violet-50 disabled:opacity-50"
        >
          Check deduction
        </button>
        {canSave && (
          <button
            type="submit"
            name="intent"
            value="save"
            disabled={pending}
            className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50"
          >
            {pending ? "Working…" : "Record payment"}
          </button>
        )}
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

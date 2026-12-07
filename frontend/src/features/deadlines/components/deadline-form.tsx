"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { fiscalYearOf } from "@/lib/format";

import { saveDeadline, type DeadlineFormState } from "../actions";
import type { Deadline, TaxType } from "../api";

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100 aria-invalid:border-red-400";

const TYPES: { value: TaxType; label: string }[] = [
  { value: "TDS", label: "TDS deposit" },
  { value: "VDS", label: "VDS deposit" },
  { value: "VAT_RETURN", label: "VAT return" },
  { value: "TDS_RETURN", label: "TDS return" },
  { value: "OTHER", label: "Other" },
];

type Name = keyof DeadlineFormState["values"];

function Problem({ state, name }: { state: DeadlineFormState; name: Name }) {
  const error = state.fieldErrors?.[name];
  return error ? <span className="text-xs text-red-600">{error}</span> : null;
}

export function DeadlineForm({
  deadline,
  today,
}: {
  deadline: Deadline | null;
  today: string;
}) {
  const [state, action, pending] = useActionState(saveDeadline, {
    values: {
      title: deadline?.title ?? "",
      tax_type: deadline?.tax_type ?? "OTHER",
      due_date: deadline?.due_date ?? today,
      period_label: deadline?.period_label ?? "",
      fiscal_year: deadline?.fiscal_year ?? fiscalYearOf(today),
      description: deadline?.description ?? "",
      law_reference: deadline?.law_reference ?? "",
    },
  });
  const [fiscalYear, setFiscalYear] = useState(state.values.fiscal_year ?? "");
  const invalid = (name: Name) =>
    state.fieldErrors?.[name] ? true : undefined;

  return (
    <form key={JSON.stringify(state)} action={action} className="space-y-3">
      {deadline && <input type="hidden" name="id" value={deadline.id} />}
      <label className="block space-y-1">
        <span className="text-xs font-medium text-slate-700">Title</span>
        <input
          name="title"
          required
          minLength={3}
          maxLength={255}
          placeholder="VAT return (Mushak-9.1) for January 2027"
          defaultValue={state.values.title}
          aria-invalid={invalid("title")}
          className={inputClass}
        />
        <Problem state={state} name="title" />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-700">Type</span>
          <select
            name="tax_type"
            defaultValue={state.values.tax_type}
            className={inputClass}
          >
            {TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-700">Due date</span>
          <input
            name="due_date"
            type="date"
            required
            defaultValue={state.values.due_date}
            onChange={(event) => {
              if (event.target.value) {
                setFiscalYear(fiscalYearOf(event.target.value));
              }
            }}
            aria-invalid={invalid("due_date")}
            className={inputClass}
          />
          <Problem state={state} name="due_date" />
        </label>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-700">
            Period (optional)
          </span>
          <input
            name="period_label"
            maxLength={20}
            placeholder="2027-01"
            defaultValue={state.values.period_label}
            aria-invalid={invalid("period_label")}
            className={inputClass}
          />
          <Problem state={state} name="period_label" />
          <span className="block text-[11px] text-slate-400">
            The month it covers, like 2027-01
          </span>
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-700">
            Fiscal year
          </span>
          <input
            name="fiscal_year"
            required
            pattern="\d{4}-\d{2}"
            value={fiscalYear}
            onChange={(event) => setFiscalYear(event.target.value)}
            aria-invalid={invalid("fiscal_year")}
            className={inputClass}
          />
          <Problem state={state} name="fiscal_year" />
          <span className="block text-[11px] text-slate-400">
            Filled from the due date
          </span>
        </label>
      </div>
      <label className="block space-y-1">
        <span className="text-xs font-medium text-slate-700">
          Law reference (optional)
        </span>
        <input
          name="law_reference"
          maxLength={255}
          defaultValue={state.values.law_reference}
          className={inputClass}
        />
      </label>
      <label className="block space-y-1">
        <span className="text-xs font-medium text-slate-700">
          Notes (optional)
        </span>
        <textarea
          name="description"
          rows={2}
          defaultValue={state.values.description}
          className={`${inputClass} resize-none`}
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

      <div className="flex gap-2 pt-1">
        <button
          type="submit"
          disabled={pending}
          className="flex-1 rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-400 disabled:opacity-50"
        >
          {pending ? "Saving…" : deadline ? "Save changes" : "Add deadline"}
        </button>
        <Link
          href={
            deadline
              ? `/reception/deadlines?work=${deadline.id}`
              : "/reception/deadlines"
          }
          scroll={false}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}

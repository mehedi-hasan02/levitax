"use client";

import Link from "next/link";
import { useActionState } from "react";

import { saveRate, type RateFormState } from "../actions";
import type { Rate } from "../api";

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 disabled:bg-slate-100 disabled:text-slate-500 aria-invalid:border-red-400";

type Name = keyof RateFormState["values"];

export type RateDraft = Partial<Record<Name, string>>;

function Field({
  label,
  name,
  state,
  hint,
  inputProps,
}: {
  label: string;
  name: Name;
  state: RateFormState;
  hint?: string;
  inputProps?: React.InputHTMLAttributes<HTMLInputElement>;
}) {
  const error = state.fieldErrors?.[name];
  return (
    <label className="block space-y-1">
      <span className="text-xs font-medium text-slate-700">{label}</span>
      <input
        name={name}
        defaultValue={state.values[name] ?? ""}
        aria-invalid={error ? true : undefined}
        className={inputClass}
        {...inputProps}
      />
      {error ? (
        <span className="text-xs text-red-600">{error}</span>
      ) : (
        hint && <span className="block text-[11px] text-slate-400">{hint}</span>
      )}
    </label>
  );
}

const money = {
  type: "number",
  min: 0,
  step: "0.01",
  inputMode: "decimal",
} as const;
const percent = {
  type: "number",
  min: 0,
  max: 100,
  step: "0.01",
  required: true,
} as const;

export function RateForm({
  rate,
  draft,
}: {
  rate: Rate | null;
  draft: RateDraft;
}) {
  const [state, action, pending] = useActionState(saveRate, {
    values: rate
      ? {
          service_code: rate.service_code,
          service_name: rate.service_name,
          fiscal_year: rate.fiscal_year,
          amount_from: String(Number(rate.amount_from)),
          amount_to:
            rate.amount_to === null ? "" : String(Number(rate.amount_to)),
          tds_percent: String(Number(rate.tds_percent)),
          vds_percent: String(Number(rate.vds_percent)),
          tds_law_ref: rate.tds_law_ref ?? "",
          vds_law_ref: rate.vds_law_ref ?? "",
          notes: rate.notes ?? "",
        }
      : { amount_from: "0", ...draft },
  });
  const locked = rate !== null;

  return (
    <form key={JSON.stringify(state)} action={action} className="space-y-3">
      {rate && <input type="hidden" name="id" value={rate.id} />}
      {locked && (
        <>
          <input type="hidden" name="service_code" value={rate.service_code} />
          <input type="hidden" name="fiscal_year" value={rate.fiscal_year} />
        </>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="Service code"
          name="service_code"
          state={state}
          hint={locked ? "Can't change" : "Like IT_SERVICES"}
          inputProps={{
            required: true,
            disabled: locked,
            pattern: "[A-Za-z][A-Za-z0-9_]{1,39}",
            className: `${inputClass} font-mono uppercase`,
          }}
        />
        <Field
          label="Fiscal year"
          name="fiscal_year"
          state={state}
          hint={locked ? "Can't change" : "Like 2026-27"}
          inputProps={{
            required: true,
            disabled: locked,
            pattern: "\\d{4}-\\d{2}",
          }}
        />
      </div>
      <Field
        label="Service name"
        name="service_name"
        state={state}
        inputProps={{ required: true, minLength: 2, maxLength: 255 }}
      />
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="Bill from (৳)"
          name="amount_from"
          state={state}
          inputProps={money}
        />
        <Field
          label="Bill up to (৳)"
          name="amount_to"
          state={state}
          hint="Empty means no limit"
          inputProps={money}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="TDS %"
          name="tds_percent"
          state={state}
          inputProps={percent}
        />
        <Field
          label="VDS %"
          name="vds_percent"
          state={state}
          inputProps={percent}
        />
      </div>
      <Field
        label="TDS law reference (optional)"
        name="tds_law_ref"
        state={state}
        inputProps={{ maxLength: 255 }}
      />
      <Field
        label="VDS law reference (optional)"
        name="vds_law_ref"
        state={state}
        inputProps={{ maxLength: 255 }}
      />
      <Field label="Notes (optional)" name="notes" state={state} />

      {state.error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {state.error}
        </p>
      )}
      <p className="text-[11px] text-slate-400">
        Changing a rate doesn&apos;t change payments already recorded. They keep
        the rate they were saved with.
      </p>

      <div className="flex gap-2 pt-1">
        <button
          type="submit"
          disabled={pending}
          className="flex-1 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
        >
          {pending ? "Saving…" : rate ? "Save changes" : "Add rate"}
        </button>
        <Link
          href={`/reception/rates${state.values.fiscal_year ? `?fy=${state.values.fiscal_year}` : ""}`}
          scroll={false}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}

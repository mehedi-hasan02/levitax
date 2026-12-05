"use client";

import Link from "next/link";
import { useActionState } from "react";

import { saveVendor, type VendorFormState } from "../actions";
import type { Vendor } from "../api";

const TYPES = [
  { value: "company", label: "Company" },
  { value: "individual", label: "Individual" },
  { value: "ngo", label: "NGO" },
  { value: "government", label: "Government" },
];

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 disabled:bg-slate-100 aria-invalid:border-red-400";

type FieldProps = {
  label: string;
  name: keyof VendorFormState["values"];
  state: VendorFormState;
  disabled: boolean;
  hint?: string;
  inputProps?: React.InputHTMLAttributes<HTMLInputElement>;
};

function Field({ label, name, state, disabled, hint, inputProps }: FieldProps) {
  const error = state.fieldErrors?.[name];
  return (
    <label className="block space-y-1">
      <span className="text-xs font-medium text-slate-700">{label}</span>
      <input
        name={name}
        defaultValue={state.values[name] ?? ""}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        className={inputClass}
        {...inputProps}
      />
      {error ? (
        <span className="text-xs text-red-600">{error}</span>
      ) : (
        hint && <span className="text-xs text-slate-400">{hint}</span>
      )}
    </label>
  );
}

export function VendorForm({
  vendor,
  canEdit,
}: {
  vendor: Vendor | null;
  canEdit: boolean;
}) {
  const [state, formAction, pending] = useActionState(saveVendor, {
    values: {
      name: vendor?.name ?? "",
      vendor_type: vendor?.vendor_type ?? "company",
      tin: vendor?.tin ?? "",
      bin: vendor?.bin ?? "",
      contact_person: vendor?.contact_person ?? "",
      phone: vendor?.phone ?? "",
      email: vendor?.email ?? "",
      address: vendor?.address ?? "",
    },
  });
  const disabled = !canEdit || pending;

  return (
    <form
      key={JSON.stringify(state.values)}
      action={formAction}
      className="space-y-3"
    >
      {vendor && <input type="hidden" name="id" value={vendor.id} />}
      <Field
        label="Vendor name"
        name="name"
        state={state}
        disabled={disabled}
        inputProps={{ required: true, minLength: 2 }}
      />
      <label className="block space-y-1">
        <span className="text-xs font-medium text-slate-700">Type</span>
        <select
          name="vendor_type"
          defaultValue={state.values.vendor_type}
          disabled={disabled}
          className={inputClass}
        >
          {TYPES.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="TIN"
          name="tin"
          state={state}
          disabled={disabled}
          hint="12 digits"
          inputProps={{
            inputMode: "numeric",
            pattern: "\\d{12}",
            maxLength: 12,
            title: "A TIN has exactly 12 digits.",
          }}
        />
        <Field
          label="BIN"
          name="bin"
          state={state}
          disabled={disabled}
          hint="13 digits"
          inputProps={{
            inputMode: "numeric",
            pattern: "\\d{13}",
            maxLength: 13,
            title: "A BIN has exactly 13 digits.",
          }}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="Contact person"
          name="contact_person"
          state={state}
          disabled={disabled}
        />
        <Field
          label="Phone"
          name="phone"
          state={state}
          disabled={disabled}
          inputProps={{ type: "tel", maxLength: 20 }}
        />
      </div>
      <Field
        label="Email"
        name="email"
        state={state}
        disabled={disabled}
        inputProps={{ type: "email" }}
      />
      <Field label="Address" name="address" state={state} disabled={disabled} />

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
          disabled={disabled}
          className="flex-1 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? "Saving…" : vendor ? "Save changes" : "Add vendor"}
        </button>
        <Link
          href="/reception/vendors"
          scroll={false}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}

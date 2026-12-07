"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { addEmployee, type EmployeeFormState } from "../actions";
import { ROLE_JOBS, ROLE_LABELS } from "../roles";

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-200 aria-invalid:border-red-400";

const ROLES = ["accountant", "auditor", "admin"] as const;

function suggestPassword() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  const body = [...bytes].map((byte) => letters[byte % letters.length]);
  return `${body.join("")}@1`;
}

function FieldError({
  state,
  name,
}: {
  state: EmployeeFormState;
  name: keyof EmployeeFormState["values"];
}) {
  const error = state.fieldErrors?.[name];
  return error ? <span className="text-xs text-red-600">{error}</span> : null;
}

export function EmployeeForm() {
  const [state, action, pending] = useActionState(addEmployee, {
    values: { role: "accountant" },
  });
  const [password, setPassword] = useState(state.values.password ?? "");
  const [role, setRole] = useState(state.values.role ?? "accountant");

  return (
    <form key={JSON.stringify(state)} action={action} className="space-y-3">
      <label className="block space-y-1">
        <span className="text-xs font-medium text-slate-700">Full name</span>
        <input
          name="full_name"
          required
          defaultValue={state.values.full_name}
          aria-invalid={state.fieldErrors?.full_name ? true : undefined}
          className={inputClass}
        />
        <FieldError state={state} name="full_name" />
      </label>
      <label className="block space-y-1">
        <span className="text-xs font-medium text-slate-700">Work email</span>
        <input
          name="email"
          type="email"
          required
          defaultValue={state.values.email}
          aria-invalid={state.fieldErrors?.email ? true : undefined}
          className={inputClass}
        />
        <FieldError state={state} name="email" />
      </label>
      <fieldset className="space-y-1">
        <legend className="text-xs font-medium text-slate-700">Role</legend>
        <div className="grid grid-cols-3 gap-2">
          {ROLES.map((option) => (
            <label
              key={option}
              className={`cursor-pointer rounded-lg border px-2 py-1.5 text-center text-xs font-medium transition ${
                role === option
                  ? "border-sky-500 bg-sky-50 text-sky-900"
                  : "border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              <input
                type="radio"
                name="role"
                value={option}
                checked={role === option}
                onChange={() => setRole(option)}
                className="sr-only"
              />
              {ROLE_LABELS[option]}
            </label>
          ))}
        </div>
        <p className="text-xs text-slate-500">
          {ROLE_JOBS[role as (typeof ROLES)[number]]}
        </p>
        <FieldError state={state} name="role" />
      </fieldset>
      <label className="block space-y-1">
        <span className="text-xs font-medium text-slate-700">
          First password
        </span>
        <div className="flex gap-2">
          <input
            name="password"
            required
            minLength={8}
            maxLength={128}
            autoComplete="off"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-invalid={state.fieldErrors?.password ? true : undefined}
            className={`${inputClass} font-mono`}
          />
          <button
            type="button"
            onClick={() => setPassword(suggestPassword())}
            className="shrink-0 rounded-lg border border-slate-300 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Suggest
          </button>
        </div>
        <FieldError state={state} name="password" />
        <span className="block text-xs text-slate-400">
          At least 8 characters. Give it to the employee with their email.
        </span>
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
          className="flex-1 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-500 disabled:opacity-50"
        >
          {pending ? "Adding…" : "Add employee"}
        </button>
        <Link
          href="/reception/team"
          scroll={false}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}

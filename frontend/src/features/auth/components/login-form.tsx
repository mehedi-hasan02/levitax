"use client";

import { useActionState, useRef } from "react";

import { login, type LoginState } from "../actions";

const DEMO_PASSWORD = "Demo@12345";
const DEMO_ACCOUNTS = [
  { label: "Admin", email: "admin@levitax.com" },
  { label: "Accountant", email: "accountant@levitax.com" },
  { label: "Auditor", email: "auditor@levitax.com" },
];

const initialState: LoginState = { email: "" };

export function LoginForm() {
  const [state, formAction, pending] = useActionState(login, initialState);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  function fillDemo(email: string) {
    if (emailRef.current) emailRef.current.value = email;
    if (passwordRef.current) passwordRef.current.value = DEMO_PASSWORD;
  }

  return (
    <div className="space-y-6">
      <form action={formAction} className="space-y-4">
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-slate-700">Email</span>
          <input
            ref={emailRef}
            name="email"
            type="email"
            autoComplete="email"
            required
            defaultValue={state.email}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-200"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-slate-700">Password</span>
          <input
            ref={passwordRef}
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-200"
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
          className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-wait disabled:opacity-60"
        >
          {pending ? "Opening the door…" : "Enter the office"}
        </button>
      </form>

      <div className="space-y-2 border-t border-slate-200 pt-4">
        <p className="text-xs text-slate-500">
          Demo accounts (password {DEMO_PASSWORD})
        </p>
        <div className="flex gap-2">
          {DEMO_ACCOUNTS.map((account) => (
            <button
              key={account.email}
              type="button"
              onClick={() => fillDemo(account.email)}
              className="flex-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 transition hover:border-amber-400 hover:bg-amber-50"
            >
              {account.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

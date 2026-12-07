"use client";

import { useActionState } from "react";

export type ConfirmState = { error?: string };

const TONES = {
  danger:
    "border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-50",
  calm: "border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-50",
  go: "bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-50",
};

export function ConfirmButton({
  action,
  fields,
  label,
  busyLabel = "Working…",
  confirm,
  tone = "danger",
}: {
  action: (state: ConfirmState, formData: FormData) => Promise<ConfirmState>;
  fields: Record<string, string>;
  label: string;
  busyLabel?: string;
  confirm?: string;
  tone?: keyof typeof TONES;
}) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (confirm && !window.confirm(confirm)) event.preventDefault();
      }}
      className="inline-flex flex-col items-end gap-1"
    >
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <button
        type="submit"
        disabled={pending}
        className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${TONES[tone]}`}
      >
        {pending ? busyLabel : label}
      </button>
      {state.error && (
        <span
          role="alert"
          className="max-w-64 text-right text-[11px] text-red-600"
        >
          {state.error}
        </span>
      )}
    </form>
  );
}

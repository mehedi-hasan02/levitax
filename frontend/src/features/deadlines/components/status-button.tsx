"use client";

import { useActionState } from "react";

import { setDeadlineStatus } from "../actions";

export function StatusButton({
  id,
  title,
  done,
  show,
}: {
  id: string;
  title: string;
  done: boolean;
  show: string;
}) {
  const [state, action, pending] = useActionState(setDeadlineStatus, {});

  return (
    <form action={action} className="flex shrink-0 flex-col items-end gap-1">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="title" value={title} />
      <input type="hidden" name="show" value={show} />
      <input type="hidden" name="status" value={done ? "open" : "done"} />
      <button
        type="submit"
        disabled={pending}
        className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition disabled:opacity-50 ${
          done
            ? "border border-slate-200 text-slate-600 hover:bg-slate-50"
            : "bg-emerald-600 text-white hover:bg-emerald-500"
        }`}
      >
        {pending ? "Saving…" : done ? "Reopen" : "Mark done"}
      </button>
      {state.error && (
        <span role="alert" className="text-[11px] text-red-600">
          {state.error}
        </span>
      )}
    </form>
  );
}

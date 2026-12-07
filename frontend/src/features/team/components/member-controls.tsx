"use client";

import { useActionState } from "react";

import type { Role } from "@/lib/auth";

import { updateMember } from "../actions";
import { ROLE_LABELS } from "../roles";

export function MemberControls({
  id,
  name,
  role,
  active,
}: {
  id: string;
  name: string;
  role: Role;
  active: boolean;
}) {
  const [state, action, pending] = useActionState(updateMember, {});

  return (
    <form action={action} className="space-y-1.5">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="name" value={name} />
      <div className="flex flex-wrap items-center gap-2">
        <select
          name="role"
          defaultValue={role}
          disabled={pending || !active}
          aria-label={`Role for ${name}`}
          className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs disabled:bg-slate-100"
        >
          {(Object.keys(ROLE_LABELS) as Role[]).map((option) => (
            <option key={option} value={option}>
              {ROLE_LABELS[option]}
            </option>
          ))}
        </select>
        <button
          type="submit"
          name="intent"
          value="role"
          disabled={pending || !active}
          className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
        >
          Change role
        </button>
        <button
          type="submit"
          name="intent"
          value={active ? "deactivate" : "activate"}
          disabled={pending}
          onClick={(event) => {
            if (
              active &&
              !window.confirm(
                `Turn off ${name}? They won't be able to sign in.`,
              )
            ) {
              event.preventDefault();
            }
          }}
          className={`ml-auto rounded-lg px-2.5 py-1 text-xs font-semibold transition disabled:opacity-50 ${
            active
              ? "border border-red-200 text-red-600 hover:bg-red-50"
              : "bg-emerald-600 text-white hover:bg-emerald-500"
          }`}
        >
          {pending ? "Saving…" : active ? "Turn off" : "Turn on"}
        </button>
      </div>
      {state.error && (
        <p role="alert" className="text-[11px] text-red-600">
          {state.error}
        </p>
      )}
    </form>
  );
}

import Link from "next/link";

import { getDashboardSummary } from "@/features/dashboard/api";
import { listDeadlines } from "@/features/deadlines/api";
import { StaffSays } from "@/features/desks/components/desk-panel";
import { buildDeskNotes } from "@/features/office/desk-notes";
import { DESKS_BY_ID } from "@/features/office/office-plan";
import { listPendingPayments } from "@/features/payments/api";
import { getCurrentUser } from "@/lib/auth";

import { TASK_IDS, TASKS } from "../tasks";
import { buildWork } from "../work";
import { ReceptionChat } from "./reception-chat";
import { TodaysWork } from "./todays-work";

export async function ReceptionHub() {
  const [user, summary, pending, open] = await Promise.all([
    getCurrentUser(),
    getDashboardSummary(),
    listPendingPayments(),
    listDeadlines("open"),
  ]);
  const notes = buildDeskNotes(user, summary);
  const firstName = user.full_name.split(" ")[0];
  const work = buildWork({
    role: user.role,
    summary,
    pending: pending.items,
    open: open.items,
  });

  return (
    <>
      <StaffSays color={DESKS_BY_ID.assistant.color}>
        Hi {firstName}! Start with today&apos;s work below, or ask me anything
        and I&apos;ll get the right colleague on it.
      </StaffSays>

      <TodaysWork role={user.role} items={work} />

      <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
        Desks
      </h3>

      <div className="grid grid-cols-2 gap-2">
        {TASK_IDS.filter((id) => id !== "team" || user.role === "admin").map(
          (id) => {
            const task = TASKS[id];
            const desk = DESKS_BY_ID[task.desk];
            const note =
              id === "team"
                ? { note: "Add people, set roles" }
                : notes[task.desk];
            return (
              <Link
                key={id}
                href={`/reception/${id}`}
                scroll={false}
                className="group space-y-1 rounded-xl border border-slate-200 bg-white p-3 transition hover:-translate-y-0.5 hover:shadow-md"
                style={{ borderTopColor: desk.color, borderTopWidth: 3 }}
              >
                <p className="text-sm font-semibold text-slate-900">
                  {task.label}
                </p>
                <p className="text-xs text-slate-500">{task.description}</p>
                <p
                  className={`text-[11px] ${
                    note?.alert ? "font-medium text-red-600" : "text-slate-400"
                  }`}
                >
                  {note?.note ?? desk.title}
                </p>
              </Link>
            );
          },
        )}
      </div>

      <ReceptionChat />
    </>
  );
}

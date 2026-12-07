import Link from "next/link";

import { getDashboardSummary } from "@/features/dashboard/api";
import { StaffSays } from "@/features/desks/components/desk-panel";
import { DESKS_BY_ID } from "@/features/office/office-plan";
import { getCurrentUser } from "@/lib/auth";
import { first, formatDate, plural, todayInDhaka } from "@/lib/format";

import {
  DEADLINE_FILTERS,
  getDeadline,
  listDeadlines,
  type Deadline,
  type DeadlineFilter,
  type TaxType,
} from "../api";
import { DeadlineForm } from "./deadline-form";
import { DeadlineWork } from "./deadline-work";
import { StatusButton } from "./status-button";

const COLOR = DESKS_BY_ID.deadlines.color;

type Query = Record<string, string | string[] | undefined>;

const FILTER_LABELS: Record<DeadlineFilter, string> = {
  open: "Open",
  overdue: "Overdue",
  done: "Done",
  all: "All",
};

const TAX_LABELS: Record<TaxType, string> = {
  TDS: "TDS",
  VDS: "VDS",
  VAT_RETURN: "VAT return",
  TDS_RETURN: "TDS return",
  OTHER: "Other",
};

function parseFilter(value: string | undefined): DeadlineFilter {
  return (DEADLINE_FILTERS as readonly string[]).includes(value ?? "")
    ? (value as DeadlineFilter)
    : "open";
}

function DueBadge({ deadline }: { deadline: Deadline }) {
  const { days_left: days } = deadline;
  if (deadline.status === "done") {
    return (
      <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700">
        Done
        {deadline.completed_at && ` ${formatDate(deadline.completed_at)}`}
      </span>
    );
  }
  const [text, style] = deadline.is_overdue
    ? [`${plural(-days, "day")} late`, "bg-red-50 text-red-600"]
    : days === 0
      ? ["Due today", "bg-amber-50 text-amber-700"]
      : days <= 7
        ? [`In ${plural(days, "day")}`, "bg-amber-50 text-amber-700"]
        : [`In ${plural(days, "day")}`, "bg-slate-100 text-slate-600"];
  return (
    <span className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${style}`}>
      {text}
    </span>
  );
}

function DeadlineCard({
  deadline,
  canEdit,
  show,
}: {
  deadline: Deadline;
  canEdit: boolean;
  show: DeadlineFilter;
}) {
  const done = deadline.status === "done";
  return (
    <li
      className={`space-y-1.5 rounded-xl border bg-white p-3 ${
        deadline.is_overdue ? "border-red-200" : "border-slate-200"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p
            className={`text-sm font-medium ${
              done ? "text-slate-500 line-through" : "text-slate-900"
            }`}
          >
            {deadline.title}
          </p>
          <p className="text-xs text-slate-500">
            Due {formatDate(deadline.due_date)}
            {deadline.period_label && ` · ${deadline.period_label}`}
            {` · FY ${deadline.fiscal_year}`}
          </p>
        </div>
        {!done ? (
          <Link
            href={`/reception/deadlines?work=${deadline.id}`}
            scroll={false}
            className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              canEdit
                ? "bg-emerald-600 text-white hover:bg-emerald-500"
                : "border border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            {canEdit ? "Do it" : "Open"}
          </Link>
        ) : (
          canEdit && (
            <StatusButton
              id={deadline.id}
              title={deadline.title}
              done={done}
              show={show}
            />
          )
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded bg-slate-900 px-1.5 py-0.5 text-[11px] font-medium text-white">
          {TAX_LABELS[deadline.tax_type]}
        </span>
        <DueBadge deadline={deadline} />
        {deadline.law_reference && (
          <span className="text-[11px] text-slate-400">
            {deadline.law_reference}
          </span>
        )}
      </div>
      {deadline.description && (
        <p className="text-xs text-slate-600">{deadline.description}</p>
      )}
    </li>
  );
}

export async function DeadlineDesk({ query }: { query: Query }) {
  const filter = parseFilter(first(query.show));
  const saved = first(query.saved);
  const workId = first(query.work);
  const editId = first(query.edit);
  const adding = first(query.new) === "1";

  if (workId) {
    const user = await getCurrentUser();
    return <DeadlineWork id={workId} role={user.role} />;
  }

  if (adding || editId) {
    const [user, editing] = await Promise.all([
      getCurrentUser(),
      editId ? getDeadline(editId) : Promise.resolve(null),
    ]);
    if (user.role !== "admin") {
      return (
        <StaffSays color={COLOR}>
          Sorry, only admins can add or change deadlines.
        </StaffSays>
      );
    }
    return (
      <>
        <StaffSays color={COLOR}>
          {editing
            ? `Sure, let's update ${editing.title}.`
            : "A new due date? Tell me about it and I'll keep track."}
        </StaffSays>
        <DeadlineForm deadline={editing} today={todayInDhaka()} />
      </>
    );
  }

  const [user, summary, page] = await Promise.all([
    getCurrentUser(),
    getDashboardSummary(),
    listDeadlines(filter),
  ]);
  const canEdit = user.role === "admin";
  const firstName = user.full_name.split(" ")[0];
  const { overdue, next } = summary.deadlines;
  const upcoming = next.find((deadline) => !deadline.is_overdue);

  const intro = saved
    ? `Done! ${saved}.`
    : overdue > 0
      ? `Hi ${firstName}! ${plural(overdue, "deadline")} ${overdue === 1 ? "is" : "are"} overdue. ${canEdit ? "Press Do it and I'll walk you through it." : "Open one to see what needs doing."}`
      : upcoming
        ? `Hi ${firstName}! Nothing is overdue. Next up: ${upcoming.title}, ${upcoming.days_left === 0 ? "due today" : `in ${plural(upcoming.days_left, "day")}`}.`
        : `Hi ${firstName}! There are no open deadlines right now.`;

  return (
    <>
      <StaffSays color={COLOR}>{intro}</StaffSays>

      <div className="flex flex-wrap gap-2">
        {DEADLINE_FILTERS.map((option) => (
          <Link
            key={option}
            href={
              option === "open"
                ? "/reception/deadlines"
                : `/reception/deadlines?show=${option}`
            }
            scroll={false}
            className={`rounded-full px-3 py-1 text-xs font-medium transition ${
              filter === option
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            {FILTER_LABELS[option]}
            {option === "overdue" && ` (${overdue})`}
          </Link>
        ))}
        {canEdit && (
          <Link
            href="/reception/deadlines?new=1"
            scroll={false}
            className="ml-auto rounded-full bg-red-500 px-3 py-1 text-xs font-semibold text-white transition hover:bg-red-400"
          >
            + Add deadline
          </Link>
        )}
      </div>

      {page.items.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">
          {filter === "overdue"
            ? "Nothing is overdue. Nice work!"
            : "No deadlines here."}
        </p>
      ) : (
        <ul className="space-y-2">
          {page.items.map((deadline) => (
            <DeadlineCard
              key={deadline.id}
              deadline={deadline}
              canEdit={canEdit}
              show={filter}
            />
          ))}
        </ul>
      )}
      {!canEdit && (
        <p className="text-center text-xs text-slate-400">
          You can view deadlines and prepare the work. Only admins can mark them
          done.
        </p>
      )}
    </>
  );
}

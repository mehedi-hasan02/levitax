import Link from "next/link";

import { StaffSays } from "@/features/desks/components/desk-panel";
import { DESKS_BY_ID } from "@/features/office/office-plan";
import { getCurrentUser, type Role } from "@/lib/auth";
import { first, formatDate, plural } from "@/lib/format";

import { listMembers, ROLES, type Member } from "../api";
import { ROLE_JOBS, ROLE_LABELS, ROLE_STYLES } from "../roles";
import { EmployeeForm } from "./employee-form";
import { MemberControls } from "./member-controls";

const COLOR = DESKS_BY_ID.assistant.color;

type Query = Record<string, string | string[] | undefined>;

function RoleBadge({ role }: { role: Role }) {
  return (
    <span
      className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${ROLE_STYLES[role]}`}
    >
      {ROLE_LABELS[role]}
    </span>
  );
}

function RoleGuide() {
  return (
    <details className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600">
      <summary className="cursor-pointer font-medium text-slate-700">
        Who can do what?
      </summary>
      <dl className="mt-2 space-y-1.5">
        {ROLES.map((role) => (
          <div key={role}>
            <dt className="inline font-semibold text-slate-800">
              {ROLE_LABELS[role]}:
            </dt>{" "}
            <dd className="inline">{ROLE_JOBS[role]}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

function MemberCard({ member, isMe }: { member: Member; isMe: boolean }) {
  return (
    <li
      className={`space-y-2 rounded-xl border bg-white p-3 ${
        member.is_active ? "border-slate-200" : "border-dashed border-slate-300"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p
            className={`text-sm font-medium ${member.is_active ? "text-slate-900" : "text-slate-400"}`}
          >
            {member.full_name}
            {isMe && <span className="ml-1 text-xs text-slate-400">(you)</span>}
          </p>
          <p className="truncate text-xs text-slate-500">{member.email}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <RoleBadge role={member.role} />
          {!member.is_active && (
            <span className="text-[11px] font-medium text-red-600">
              Turned off
            </span>
          )}
        </div>
      </div>
      {isMe ? (
        <p className="text-[11px] text-slate-400">
          Joined {formatDate(member.created_at)}. Another admin can change your
          account.
        </p>
      ) : (
        <MemberControls
          id={member.id}
          name={member.full_name}
          role={member.role}
          active={member.is_active}
        />
      )}
    </li>
  );
}

export async function TeamDesk({ query }: { query: Query }) {
  const user = await getCurrentUser();
  const firstName = user.full_name.split(" ")[0];

  if (user.role !== "admin") {
    return (
      <>
        <StaffSays color={COLOR}>
          Hi {firstName}! Only admins can see and manage the team. Here&apos;s
          your own account.
        </StaffSays>
        <div className="space-y-1 rounded-xl border border-slate-200 bg-white p-3">
          <p className="text-sm font-medium text-slate-900">{user.full_name}</p>
          <p className="text-xs text-slate-500">{user.email}</p>
          <RoleBadge role={user.role} />
          <p className="pt-1 text-xs text-slate-600">{ROLE_JOBS[user.role]}</p>
        </div>
        <RoleGuide />
      </>
    );
  }

  if (first(query.new) === "1") {
    return (
      <>
        <StaffSays color={COLOR}>
          Welcome aboard! Tell me who&apos;s joining and what they&apos;ll do.
        </StaffSays>
        <EmployeeForm />
      </>
    );
  }

  const { items } = await listMembers();
  const members = [...items].sort(
    (a, b) =>
      Number(b.is_active) - Number(a.is_active) ||
      ROLES.indexOf(a.role) - ROLES.indexOf(b.role) ||
      a.full_name.localeCompare(b.full_name),
  );
  const active = members.filter((member) => member.is_active);
  const counts = ROLES.map((role) => {
    const count = active.filter((member) => member.role === role).length;
    return count > 0 ? plural(count, ROLE_LABELS[role].toLowerCase()) : null;
  }).filter(Boolean);
  const off = members.length - active.length;
  const saved = first(query.saved);

  return (
    <>
      <StaffSays color={COLOR}>
        {saved
          ? `Done! ${saved}.`
          : `Hi ${firstName}! Your team: ${counts.join(", ")}.${off > 0 ? ` ${plural(off, "account")} turned off.` : ""}`}
      </StaffSays>

      <div className="flex items-center gap-2">
        <RoleGuide />
        <Link
          href="/reception/team?new=1"
          scroll={false}
          className="ml-auto shrink-0 self-start rounded-full bg-sky-600 px-3 py-1 text-xs font-semibold text-white transition hover:bg-sky-500"
        >
          + Add employee
        </Link>
      </div>

      <ul className="space-y-2">
        {members.map((member) => (
          <MemberCard
            key={member.id}
            member={member}
            isMe={member.id === user.id}
          />
        ))}
      </ul>
      <p className="text-center text-xs text-slate-400">
        Turned-off people can&apos;t sign in, but their past work stays on
        record.
      </p>
    </>
  );
}

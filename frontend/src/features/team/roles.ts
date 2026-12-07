import type { Role } from "@/lib/auth";

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Admin",
  accountant: "Accountant",
  auditor: "Auditor",
};

export const ROLE_JOBS: Record<Role, string> = {
  admin:
    "Finance manager. Records bills, deposits tax, issues certificates and manages the team.",
  accountant:
    "Prepares the work. Checks deductions and gets the monthly deposit sheets ready.",
  auditor: "Reviewer. Can open everything but can't change anything.",
};

export const ROLE_STYLES: Record<Role, string> = {
  admin: "bg-sky-100 text-sky-800",
  accountant: "bg-violet-100 text-violet-800",
  auditor: "bg-slate-200 text-slate-700",
};

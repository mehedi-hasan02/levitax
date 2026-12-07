import "server-only";

import { authedFetch, type Role } from "@/lib/auth";

export type Member = {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  is_active: boolean;
  created_at: string;
};

export const ROLES: Role[] = ["admin", "accountant", "auditor"];

export async function listMembers() {
  return authedFetch<{ items: Member[]; total: number }>("/users?size=100");
}

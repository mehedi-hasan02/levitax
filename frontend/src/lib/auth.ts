import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { ApiError, apiFetch } from "./api";
import { getSessionToken } from "./session";

export type Role = "admin" | "accountant" | "auditor";

export type User = {
  id: string;
  email: string;
  full_name: string;
  role: Role;
};

type ApiCall = Parameters<typeof apiFetch>[1];

export async function authedFetch<T>(
  path: string,
  options: Omit<NonNullable<ApiCall>, "token"> = {},
): Promise<T> {
  const token = await getSessionToken();
  if (!token) redirect("/login");

  try {
    return await apiFetch<T>(path, { ...options, token });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/login");
    throw error;
  }
}

export const getCurrentUser = cache(async (): Promise<User> => {
  const user = await authedFetch<User>("/auth/me");
  return {
    id: user.id,
    email: user.email,
    full_name: user.full_name,
    role: user.role,
  };
});

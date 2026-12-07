"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { ApiError } from "@/lib/api";
import { authedFetch, getCurrentUser, type Role } from "@/lib/auth";

import { ROLE_LABELS } from "./roles";

const FIELDS = ["full_name", "email", "role", "password"] as const;

type Field = (typeof FIELDS)[number];

export type EmployeeFormState = {
  values: Partial<Record<Field, string>>;
  error?: string;
  fieldErrors?: Partial<Record<Field, string>>;
};

const FRIENDLY: Partial<Record<Field, string>> = {
  full_name: "Enter the person's full name.",
  email: "Enter a valid email address.",
  password: "Use 8 to 128 characters.",
};

function isRole(value: string): value is Role {
  return value in ROLE_LABELS;
}

function saved(message: string): never {
  revalidatePath("/", "layout");
  redirect(`/reception/team?saved=${encodeURIComponent(message)}`);
}

export async function addEmployee(
  _previous: EmployeeFormState,
  formData: FormData,
): Promise<EmployeeFormState> {
  const values = Object.fromEntries(
    FIELDS.map((field) => [field, String(formData.get(field) ?? "").trim()]),
  ) as Record<Field, string>;

  const me = await getCurrentUser();
  if (me.role !== "admin") {
    return { values, error: "Only admins can add employees." };
  }
  if (!isRole(values.role)) {
    return { values, fieldErrors: { role: "Pick a role." } };
  }

  let id: string;
  try {
    const created = await authedFetch<{ id: string }>("/auth/register", {
      method: "POST",
      json: {
        full_name: values.full_name,
        email: values.email,
        password: values.password,
      },
    });
    id = created.id;
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 409) {
      return {
        values,
        fieldErrors: { email: "Someone already uses this email." },
      };
    }
    if (error.status === 422) {
      const fieldErrors: EmployeeFormState["fieldErrors"] = {};
      for (const issue of error.fields) {
        const field = issue.field as Field;
        if (FIELDS.includes(field)) {
          fieldErrors[field] = FRIENDLY[field] ?? issue.message;
        }
      }
      return { values, fieldErrors, error: "Please fix the marked fields." };
    }
    return { values, error: error.message };
  }

  if (values.role !== "accountant") {
    try {
      await authedFetch(`/users/${id}`, {
        method: "PATCH",
        json: { role: values.role },
      });
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
      saved(
        `${values.full_name} was added as an accountant, but the role change failed: ${error.message}`,
      );
    }
  }

  saved(
    `${values.full_name} added as ${ROLE_LABELS[values.role].toLowerCase()}. Give them their email and password to sign in`,
  );
}

export type MemberState = { error?: string };

export async function updateMember(
  _previous: MemberState,
  formData: FormData,
): Promise<MemberState> {
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "This person");
  const intent = String(formData.get("intent") ?? "");
  const role = String(formData.get("role") ?? "");

  let change: { role: Role } | { is_active: boolean };
  let message: string;
  if (intent === "role" && isRole(role)) {
    change = { role };
    message = `${name} is now ${ROLE_LABELS[role].toLowerCase()}`;
  } else if (intent === "deactivate" || intent === "activate") {
    change = { is_active: intent === "activate" };
    message =
      intent === "activate"
        ? `${name} can sign in again`
        : `${name} is turned off and can't sign in`;
  } else {
    return { error: "Nothing to change." };
  }

  try {
    await authedFetch(`/users/${id}`, { method: "PATCH", json: change });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.code === "CANNOT_MODIFY_SELF") {
      return { error: "You can't change your own account." };
    }
    if (error.status === 403) return { error: "Only admins can do this." };
    return { error: error.message };
  }

  saved(message);
}

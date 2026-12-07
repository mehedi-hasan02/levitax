"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { ApiError } from "@/lib/api";
import { authedFetch } from "@/lib/auth";

export type DeadlineActionState = { error?: string };

export async function setDeadlineStatus(
  _previous: DeadlineActionState,
  formData: FormData,
): Promise<DeadlineActionState> {
  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "Deadline");
  const status = formData.get("status") === "done" ? "done" : "open";
  const show = String(formData.get("show") ?? "open");

  try {
    await authedFetch(`/deadlines/${id}`, {
      method: "PATCH",
      json: { status },
    });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 403) {
      return { error: "Only admins can update deadlines." };
    }
    return { error: error.message };
  }

  revalidatePath("/", "layout");
  const message =
    status === "done" ? `${title} marked done` : `${title} reopened`;
  redirect(
    `/reception/deadlines?show=${encodeURIComponent(show)}&saved=${encodeURIComponent(message)}`,
  );
}

export async function deleteDeadline(
  _previous: DeadlineActionState,
  formData: FormData,
): Promise<DeadlineActionState> {
  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "Deadline");
  try {
    await authedFetch(`/deadlines/${id}`, { method: "DELETE" });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 403)
      return { error: "Only admins can delete deadlines." };
    return { error: error.message };
  }
  revalidatePath("/", "layout");
  redirect(
    `/reception/deadlines?saved=${encodeURIComponent(`${title} deleted`)}`,
  );
}

const FIELDS = [
  "title",
  "tax_type",
  "due_date",
  "period_label",
  "fiscal_year",
  "description",
  "law_reference",
] as const;

type Field = (typeof FIELDS)[number];

export type DeadlineFormState = {
  values: Partial<Record<Field, string>>;
  error?: string;
  fieldErrors?: Partial<Record<Field, string>>;
};

const FRIENDLY: Partial<Record<Field, string>> = {
  title: "Use at least 3 characters.",
  due_date: "Pick a due date.",
  fiscal_year: "Use two years in a row, like 2026-27.",
  period_label: "Keep it short, like 2026-11.",
};

export async function saveDeadline(
  _previous: DeadlineFormState,
  formData: FormData,
): Promise<DeadlineFormState> {
  const id = String(formData.get("id") ?? "");
  const values = Object.fromEntries(
    FIELDS.map((field) => [field, String(formData.get(field) ?? "").trim()]),
  ) as Record<Field, string>;

  try {
    await authedFetch(id ? `/deadlines/${id}` : "/deadlines", {
      method: id ? "PATCH" : "POST",
      json: values,
    });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 403) {
      return { values, error: "Only admins can add or change deadlines." };
    }
    if (error.status === 409) {
      return {
        values,
        error: "A deadline with this title and due date already exists.",
      };
    }
    if (error.status === 422 && error.fields.length > 0) {
      const fieldErrors: DeadlineFormState["fieldErrors"] = {};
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

  revalidatePath("/", "layout");
  const message = `${values.title} ${id ? "updated" : "added"}`;
  redirect(`/reception/deadlines?saved=${encodeURIComponent(message)}`);
}

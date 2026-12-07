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

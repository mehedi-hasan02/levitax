"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { ApiError } from "@/lib/api";
import { authedFetch } from "@/lib/auth";

const FIELDS = [
  "name",
  "vendor_type",
  "tin",
  "bin",
  "contact_person",
  "phone",
  "email",
  "address",
] as const;

type Field = (typeof FIELDS)[number];

export type VendorFormState = {
  values: Partial<Record<Field, string>>;
  error?: string;
  fieldErrors?: Partial<Record<Field, string>>;
};

const FRIENDLY: Partial<Record<Field, string>> = {
  tin: "A TIN has exactly 12 digits.",
  bin: "A BIN has exactly 13 digits.",
  email: "Enter a valid email address.",
  name: "The name needs at least 2 characters.",
};

export async function saveVendor(
  _previous: VendorFormState,
  formData: FormData,
): Promise<VendorFormState> {
  const id = String(formData.get("id") ?? "");
  const values = Object.fromEntries(
    FIELDS.map((field) => [field, String(formData.get(field) ?? "").trim()]),
  ) as Record<Field, string>;

  try {
    await authedFetch(id ? `/vendors/${id}` : "/vendors", {
      method: id ? "PATCH" : "POST",
      json: values,
    });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 403) {
      return { values, error: "Only admins can change vendor records." };
    }
    if (error.status === 422) {
      const fieldErrors: VendorFormState["fieldErrors"] = {};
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
  const verb = id ? "updated" : "added";
  redirect(
    `/reception/vendors?saved=${encodeURIComponent(`${values.name} ${verb}`)}`,
  );
}

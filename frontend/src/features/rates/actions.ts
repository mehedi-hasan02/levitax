"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { ApiError } from "@/lib/api";
import { authedFetch } from "@/lib/auth";

const FIELDS = [
  "service_code",
  "service_name",
  "fiscal_year",
  "amount_from",
  "amount_to",
  "tds_percent",
  "vds_percent",
  "tds_law_ref",
  "vds_law_ref",
  "notes",
] as const;

type Field = (typeof FIELDS)[number];

export type RateFormState = {
  values: Partial<Record<Field, string>>;
  error?: string;
  fieldErrors?: Partial<Record<Field, string>>;
};

const FRIENDLY: Partial<Record<Field, string>> = {
  service_code: "Capital letters, numbers and _ only, like IT_SERVICES.",
  service_name: "Enter the service name.",
  fiscal_year: "Use two years in a row, like 2026-27.",
  amount_from: "Enter 0 or more.",
  amount_to: "Enter an amount above the start, or leave it empty.",
  tds_percent: "Enter a percent from 0 to 100.",
  vds_percent: "Enter a percent from 0 to 100.",
};

function done(fiscalYear: string, message: string): never {
  revalidatePath("/", "layout");
  redirect(
    `/reception/rates?fy=${encodeURIComponent(fiscalYear)}&saved=${encodeURIComponent(message)}`,
  );
}

export async function saveRate(
  _previous: RateFormState,
  formData: FormData,
): Promise<RateFormState> {
  const id = String(formData.get("id") ?? "");
  const values = Object.fromEntries(
    FIELDS.map((field) => [field, String(formData.get(field) ?? "").trim()]),
  ) as Record<Field, string>;
  const orNull = (value: string) => value || null;

  const body = {
    service_name: values.service_name,
    amount_from: values.amount_from || "0",
    amount_to: orNull(values.amount_to),
    tds_percent: values.tds_percent,
    vds_percent: values.vds_percent,
    tds_law_ref: orNull(values.tds_law_ref),
    vds_law_ref: orNull(values.vds_law_ref),
    notes: orNull(values.notes),
  };

  try {
    await authedFetch(id ? `/rates/${id}` : "/rates", {
      method: id ? "PATCH" : "POST",
      json: id
        ? body
        : {
            ...body,
            service_code: values.service_code.toUpperCase(),
            fiscal_year: values.fiscal_year,
          },
    });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 403) {
      return { values, error: "Only admins can change rates." };
    }
    if (error.status === 422 && error.fields.length > 0) {
      const fieldErrors: RateFormState["fieldErrors"] = {};
      for (const issue of error.fields) {
        const field = issue.field as Field;
        if (FIELDS.includes(field)) {
          fieldErrors[field] = FRIENDLY[field] ?? issue.message;
        }
      }
      return {
        values,
        fieldErrors,
        error:
          Object.keys(fieldErrors).length > 0
            ? "Please fix the marked fields."
            : error.message,
      };
    }
    return { values, error: error.message };
  }

  done(
    values.fiscal_year,
    `${values.service_name} rate ${id ? "updated" : "added"} for FY ${values.fiscal_year}`,
  );
}

export type RateStepState = { error?: string };

export async function deleteRate(
  _previous: RateStepState,
  formData: FormData,
): Promise<RateStepState> {
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "Rate");
  const fiscalYear = String(formData.get("fiscal_year") ?? "");
  try {
    await authedFetch(`/rates/${id}`, { method: "DELETE" });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 403) return { error: "Only admins can delete rates." };
    if (error.status === 409) {
      return {
        error:
          "Payments already used this rate, so it can't be deleted. Edit it instead.",
      };
    }
    return { error: error.message };
  }
  done(fiscalYear, `${name} slab deleted`);
}

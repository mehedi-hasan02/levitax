"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { ApiError } from "@/lib/api";
import { authedFetch } from "@/lib/auth";

import type { Breakdown } from "./api";

const FIELDS = [
  "vendor_id",
  "service_code",
  "base_amount",
  "vat_amount",
  "payment_date",
  "invoice_no",
  "description",
] as const;

type Field = (typeof FIELDS)[number];

export type PaymentFormState = {
  values: Partial<Record<Field, string>>;
  breakdown?: Breakdown;
  error?: string;
  fieldErrors?: Partial<Record<Field, string>>;
};

const FRIENDLY: Partial<Record<Field, string>> = {
  vendor_id: "Pick a vendor.",
  service_code: "Pick a service.",
  base_amount: "Enter an amount above 0.",
  vat_amount: "Enter 0 or more.",
  payment_date: "Pick a date.",
  invoice_no: "Enter the invoice number.",
};

function fieldErrorsOf(error: ApiError) {
  const fieldErrors: PaymentFormState["fieldErrors"] = {};
  for (const issue of error.fields) {
    const field = issue.field as Field;
    if (FIELDS.includes(field)) {
      fieldErrors[field] = FRIENDLY[field] ?? issue.message;
    }
  }
  return fieldErrors;
}

function done(message: string): never {
  revalidatePath("/", "layout");
  redirect(`/reception/payments?saved=${encodeURIComponent(message)}`);
}

export async function paymentAction(
  _previous: PaymentFormState,
  formData: FormData,
): Promise<PaymentFormState> {
  const values = Object.fromEntries(
    FIELDS.map((field) => [field, String(formData.get(field) ?? "").trim()]),
  ) as Record<Field, string>;
  const saving = formData.get("intent") === "save";

  const deduction = {
    vendor_id: values.vendor_id,
    service_code: values.service_code,
    base_amount: values.base_amount,
    vat_amount: values.vat_amount || "0",
    payment_date: values.payment_date,
  };

  try {
    if (!saving) {
      const breakdown = await authedFetch<Breakdown>("/payments/preview", {
        method: "POST",
        json: deduction,
      });
      return { values, breakdown };
    }
    await authedFetch("/payments", {
      method: "POST",
      json: {
        ...deduction,
        invoice_no: values.invoice_no,
        description: values.description || null,
      },
    });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 403) {
      return { values, error: "Only admins can record payments." };
    }
    if (error.fields.length > 0) {
      return {
        values,
        fieldErrors: fieldErrorsOf(error),
        error: "Please fix the marked fields.",
      };
    }
    return { values, error: error.message };
  }

  done(`Payment ${values.invoice_no} recorded`);
}

export type PaymentStepState = { error?: string };

export async function depositPayment(
  _previous: PaymentStepState,
  formData: FormData,
): Promise<PaymentStepState> {
  const id = String(formData.get("id") ?? "");
  const invoice = String(formData.get("invoice_no") ?? "");
  const text = (name: string) =>
    String(formData.get(name) ?? "").trim() || null;

  try {
    await authedFetch(`/payments/${id}/deposit`, {
      method: "POST",
      json: {
        tds_challan_no: text("tds_challan_no"),
        vds_challan_no: text("vds_challan_no"),
        ...(text("deposited_on") && { deposited_on: text("deposited_on") }),
      },
    });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 403) return { error: "Only admins can deposit." };
    return { error: error.message };
  }

  done(`Payment ${invoice} deposited`);
}

export async function issueCertificate(
  _previous: PaymentStepState,
  formData: FormData,
): Promise<PaymentStepState> {
  const id = String(formData.get("id") ?? "");
  const invoice = String(formData.get("invoice_no") ?? "");

  try {
    await authedFetch(`/payments/${id}/certificate`, { method: "POST" });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 403) {
      return { error: "Only admins can issue certificates." };
    }
    return { error: error.message };
  }

  done(`Certificate issued for ${invoice}`);
}

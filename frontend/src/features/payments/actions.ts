"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { isDepositDeadline, type Deadline } from "@/features/deadlines/api";
import { ApiError } from "@/lib/api";
import { authedFetch } from "@/lib/auth";
import { isMonth, monthLabel, periodRange, plural } from "@/lib/format";

import { listPayments, listPaymentsBetween, type Breakdown } from "./api";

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

export async function depositMonth(
  _previous: PaymentStepState,
  formData: FormData,
): Promise<PaymentStepState> {
  const month = String(formData.get("month") ?? "");
  const range = isMonth(month) ? periodRange(month) : null;
  if (!range) return { error: "Pick a month first." };
  const text = (name: string) =>
    String(formData.get(name) ?? "").trim() || null;
  const tdsChallan = text("tds_challan_no");
  const vdsChallan = text("vds_challan_no");
  const depositedOn = text("deposited_on");

  let deposited = 0;
  let waiting = 0;
  try {
    const { items } = await listPaymentsBetween(range, "pending");
    waiting = items.length;
    if (waiting === 0) return { error: "Nothing is waiting for this month." };
    if (items.some((p) => Number(p.tds_amount) > 0) && !tdsChallan) {
      return { error: "Enter the TDS challan number." };
    }
    if (items.some((p) => Number(p.vds_amount) > 0) && !vdsChallan) {
      return { error: "Enter the VDS challan number." };
    }

    for (const payment of items) {
      await authedFetch(`/payments/${payment.id}/deposit`, {
        method: "POST",
        json: {
          tds_challan_no: Number(payment.tds_amount) > 0 ? tdsChallan : null,
          vds_challan_no: Number(payment.vds_amount) > 0 ? vdsChallan : null,
          ...(depositedOn && { deposited_on: depositedOn }),
        },
      });
      deposited += 1;
    }

    const open = await authedFetch<{ items: Deadline[] }>(
      "/deadlines?status=open&size=100",
    );
    for (const deadline of open.items) {
      if (isDepositDeadline(deadline) && deadline.period_label === month) {
        await authedFetch(`/deadlines/${deadline.id}`, {
          method: "PATCH",
          json: { status: "done" },
        });
      }
    }
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 403) return { error: "Only admins can deposit." };
    if (deposited > 0) revalidatePath("/", "layout");
    return {
      error:
        deposited > 0
          ? `${deposited} of ${waiting} payments were deposited, then this failed: ${error.message}`
          : error.message,
    };
  }

  done(
    `${plural(deposited, "payment")} for ${monthLabel(month)} deposited and the deposit deadlines marked done`,
  );
}

export async function issueAllCertificates(): Promise<PaymentStepState> {
  let issued = 0;
  try {
    const { items } = await listPayments("certificates");
    if (items.length === 0) return { error: "No certificates are due." };
    for (const payment of items) {
      await authedFetch(`/payments/${payment.id}/certificate`, {
        method: "POST",
      });
      issued += 1;
    }
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 403) {
      return { error: "Only admins can issue certificates." };
    }
    if (issued > 0) revalidatePath("/", "layout");
    return {
      error:
        issued > 0
          ? `${plural(issued, "certificate")} issued, then this failed: ${error.message}`
          : error.message,
    };
  }

  done(`${plural(issued, "certificate")} issued`);
}

export async function deletePayment(
  _previous: PaymentStepState,
  formData: FormData,
): Promise<PaymentStepState> {
  const id = String(formData.get("id") ?? "");
  const invoice = String(formData.get("invoice_no") ?? "");
  try {
    await authedFetch(`/payments/${id}`, { method: "DELETE" });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 403)
      return { error: "Only admins can delete payments." };
    if (error.status === 409) {
      return { error: "Deposited payments are locked and can't be deleted." };
    }
    return { error: error.message };
  }
  done(`Payment ${invoice} deleted`);
}

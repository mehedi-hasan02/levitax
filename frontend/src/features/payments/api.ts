import "server-only";

import { authedFetch } from "@/lib/auth";

export type Payment = {
  id: string;
  vendor_id: string;
  vendor_name: string;
  service_code: string;
  service_name: string;
  invoice_no: string;
  payment_date: string;
  fiscal_year: string;
  description: string | null;
  base_amount: string;
  vat_amount: string;
  tds_percent_applied: string;
  vds_percent_applied: string;
  tds_amount: string;
  vds_amount: string;
  net_payable: string;
  deposit_status: "pending" | "deposited";
  tds_challan_no: string | null;
  vds_challan_no: string | null;
  deposited_on: string | null;
  certificate_issued: boolean;
};

export type Breakdown = {
  vendor_name: string;
  service_code: string;
  service_name: string;
  fiscal_year: string;
  base_amount: string;
  vat_amount: string;
  tds_percent: string;
  vds_percent: string;
  tds_amount: string;
  vds_amount: string;
  net_payable: string;
  tds_law_ref: string | null;
  vds_law_ref: string | null;
};

type PaymentPage = { items: Payment[]; total: number };

export const PAYMENT_FILTERS = ["all", "pending", "deposited"] as const;

export type PaymentFilter = (typeof PAYMENT_FILTERS)[number];

export async function listPayments(filter: PaymentFilter) {
  const query = new URLSearchParams({ size: "50" });
  if (filter !== "all") query.set("deposit_status", filter);
  return authedFetch<PaymentPage>(`/payments?${query}`);
}

export async function getPayment(id: string) {
  return authedFetch<Payment>(`/payments/${id}`);
}

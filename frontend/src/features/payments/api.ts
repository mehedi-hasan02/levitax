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

export const PAYMENT_FILTERS = [
  "all",
  "pending",
  "deposited",
  "certificates",
] as const;

export type PaymentFilter = (typeof PAYMENT_FILTERS)[number];

export async function listPayments(filter: PaymentFilter) {
  if (filter === "certificates") {
    const page = await authedFetch<PaymentPage>(
      "/payments?deposit_status=deposited&size=100",
    );
    const items = page.items.filter((payment) => !payment.certificate_issued);
    return { items, total: items.length };
  }
  const query = new URLSearchParams({ size: "50" });
  if (filter !== "all") query.set("deposit_status", filter);
  return authedFetch<PaymentPage>(`/payments?${query}`);
}

export async function listPaymentsBetween(
  range: { from: string; to: string },
  status?: "pending",
) {
  const query = new URLSearchParams({
    size: "100",
    date_from: range.from,
    date_to: range.to,
  });
  if (status) query.set("deposit_status", status);
  return authedFetch<PaymentPage>(`/payments?${query}`);
}

export async function listPendingPayments() {
  return authedFetch<PaymentPage>("/payments?deposit_status=pending&size=100");
}

export function totalsOf(payments: Payment[]) {
  let tds = 0;
  let vds = 0;
  for (const payment of payments) {
    tds += Number(payment.tds_amount);
    vds += Number(payment.vds_amount);
  }
  return { count: payments.length, tds, vds };
}

export async function getPayment(id: string) {
  return authedFetch<Payment>(`/payments/${id}`);
}

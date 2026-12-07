import "server-only";

import { authedFetch } from "@/lib/auth";

export type Rate = {
  id: string;
  service_code: string;
  service_name: string;
  fiscal_year: string;
  amount_from: string;
  amount_to: string | null;
  tds_percent: string;
  vds_percent: string;
  tds_law_ref: string | null;
  vds_law_ref: string | null;
  notes: string | null;
};

type RatePage = { items: Rate[]; total: number };

export async function listRates(
  options: { fiscalYear?: string; search?: string } = {},
) {
  const query = new URLSearchParams({ size: "100" });
  if (options.fiscalYear) query.set("fiscal_year", options.fiscalYear);
  if (options.search && options.search.trim().length >= 2) {
    query.set("search", options.search.trim());
  }
  return authedFetch<RatePage>(`/rates?${query}`);
}

export function servicesOf(rates: Rate[]) {
  const services = new Map<string, string>();
  for (const rate of rates) services.set(rate.service_code, rate.service_name);
  return [...services].map(([code, name]) => ({ code, name }));
}

export async function getRate(id: string) {
  return authedFetch<Rate>(`/rates/${id}`);
}

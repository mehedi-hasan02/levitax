import "server-only";

import { authedFetch } from "@/lib/auth";

export const VENDOR_TYPES = [
  "company",
  "individual",
  "ngo",
  "government",
] as const;

export type VendorType = (typeof VENDOR_TYPES)[number];

export type Vendor = {
  id: string;
  name: string;
  vendor_type: VendorType;
  tin: string | null;
  bin: string | null;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  is_active: boolean;
};

type VendorPage = { items: Vendor[]; total: number };

export type VendorFilter = "all" | "missing-tin" | "missing-bin" | "inactive";

export async function listVendors(filter: VendorFilter, search?: string) {
  const query = new URLSearchParams({ size: "100" });
  if (filter === "missing-tin") query.set("has_tin", "false");
  if (filter === "missing-bin") query.set("has_bin", "false");
  if (filter === "inactive") query.set("is_active", "false");
  if (search && search.trim().length >= 2) query.set("search", search.trim());
  return authedFetch<VendorPage>(`/vendors?${query}`);
}

export async function getVendor(id: string) {
  return authedFetch<Vendor>(`/vendors/${id}`);
}

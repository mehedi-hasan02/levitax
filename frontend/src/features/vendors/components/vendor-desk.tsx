import Form from "next/form";
import Link from "next/link";

import { StaffSays } from "@/features/desks/components/desk-panel";
import { getDashboardSummary } from "@/features/dashboard/api";
import { DESKS_BY_ID } from "@/features/office/office-plan";
import { getCurrentUser } from "@/lib/auth";

import { getVendor, listVendors, type Vendor, type VendorFilter } from "../api";
import { VendorForm } from "./vendor-form";

const COLOR = DESKS_BY_ID.vendors.color;

type Query = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function parseFilter(value: string | undefined): VendorFilter {
  return value === "missing-tin" || value === "missing-bin" ? value : "all";
}

function IdBadge({ label, value }: { label: string; value: string | null }) {
  return value ? (
    <span className="font-mono text-[11px] text-slate-500">
      {label} {value}
    </span>
  ) : (
    <span className="rounded bg-red-50 px-1.5 py-0.5 text-[11px] font-medium text-red-600">
      No {label}
    </span>
  );
}

function VendorCard({ vendor, canEdit }: { vendor: Vendor; canEdit: boolean }) {
  const missing = !vendor.tin || !vendor.bin;
  return (
    <li className="space-y-1.5 rounded-xl border border-slate-200 bg-white p-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-medium text-slate-900">{vendor.name}</p>
          <p className="text-xs text-slate-500 capitalize">
            {vendor.vendor_type}
            {vendor.contact_person && ` · ${vendor.contact_person}`}
          </p>
        </div>
        {canEdit && (
          <Link
            href={`/reception/vendors?edit=${vendor.id}`}
            scroll={false}
            className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              missing
                ? "bg-red-600 text-white hover:bg-red-500"
                : "border border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            {missing ? "Fix" : "Edit"}
          </Link>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <IdBadge label="TIN" value={vendor.tin} />
        <IdBadge label="BIN" value={vendor.bin} />
      </div>
    </li>
  );
}

const FILTERS: { value: VendorFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "missing-tin", label: "Missing TIN" },
  { value: "missing-bin", label: "Missing BIN" },
];

export async function VendorDesk({ query }: { query: Query }) {
  const filter = parseFilter(first(query.show));
  const search = first(query.q) ?? "";
  const editId = first(query.edit);
  const adding = first(query.new) === "1";
  const saved = first(query.saved);

  const [user, summary, page, editing] = await Promise.all([
    getCurrentUser(),
    getDashboardSummary(),
    listVendors(filter, search),
    editId ? getVendor(editId) : Promise.resolve(null),
  ]);
  const canEdit = user.role === "admin";
  const firstName = user.full_name.split(" ")[0];
  const { missing_tin, missing_bin } = summary.vendors;

  if (adding || editing) {
    return (
      <>
        <StaffSays color={COLOR}>
          {!canEdit
            ? "Sorry, only admins can change vendor records. You can still look."
            : editing
              ? `Sure, let's update ${editing.name}.`
              : "Great! Tell me about the new vendor."}
        </StaffSays>
        <VendorForm vendor={editing} canEdit={canEdit} />
      </>
    );
  }

  const intro = saved
    ? `Done! ${saved}.`
    : missing_tin + missing_bin > 0
      ? `Hi ${firstName}! ${missing_tin} vendor${missing_tin === 1 ? " is" : "s are"} missing a TIN and ${missing_bin} a BIN. ${canEdit ? "Want to fix them?" : "An admin can fix them."}`
      : `Hi ${firstName}! Every vendor has a TIN and BIN on file.`;

  return (
    <>
      <StaffSays color={COLOR}>{intro}</StaffSays>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((option) => {
          const count =
            option.value === "missing-tin"
              ? missing_tin
              : option.value === "missing-bin"
                ? missing_bin
                : null;
          const active = filter === option.value;
          return (
            <Link
              key={option.value}
              href={
                option.value === "all"
                  ? "/reception/vendors"
                  : `/reception/vendors?show=${option.value}`
              }
              scroll={false}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                active
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {option.label}
              {count !== null && ` (${count})`}
            </Link>
          );
        })}
        {canEdit && (
          <Link
            href="/reception/vendors?new=1"
            scroll={false}
            className="ml-auto rounded-full bg-blue-600 px-3 py-1 text-xs font-semibold text-white transition hover:bg-blue-500"
          >
            + Add vendor
          </Link>
        )}
      </div>

      <Form action="/reception/vendors" scroll={false} className="flex gap-2">
        {filter !== "all" && <input type="hidden" name="show" value={filter} />}
        <input
          name="q"
          defaultValue={search}
          placeholder="Search by name, TIN or BIN"
          className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
        />
        <button
          type="submit"
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Search
        </button>
      </Form>

      {page.items.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">
          No vendors match this.
        </p>
      ) : (
        <ul className="space-y-2">
          {page.items.map((vendor) => (
            <VendorCard key={vendor.id} vendor={vendor} canEdit={canEdit} />
          ))}
        </ul>
      )}
      {!canEdit && (
        <p className="text-center text-xs text-slate-400">
          You can view vendors. Only admins can add or change them.
        </p>
      )}
    </>
  );
}

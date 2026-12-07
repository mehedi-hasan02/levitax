import Form from "next/form";
import Link from "next/link";

import { ConfirmButton } from "@/features/desks/components/confirm-button";
import { StaffSays } from "@/features/desks/components/desk-panel";
import { DESKS_BY_ID } from "@/features/office/office-plan";
import { getCurrentUser } from "@/lib/auth";
import { first, plural, taka } from "@/lib/format";

import { deleteRate } from "../actions";
import { getRate, listRates, type Rate } from "../api";
import { RateForm } from "./rate-form";

const COLOR = DESKS_BY_ID.rates.color;

type Query = Record<string, string | string[] | undefined>;

function slabOf(rate: Rate) {
  const from = Number(rate.amount_from);
  if (rate.amount_to === null) {
    return from === 0 ? "Any amount" : `Above ${taka(from)}`;
  }
  return from === 0
    ? `Up to ${taka(rate.amount_to)}`
    : `${taka(from)} to ${taka(rate.amount_to)}`;
}

function percent(value: string) {
  return `${Number(value)}%`;
}

function ServiceCard({ rates, canEdit }: { rates: Rate[]; canEdit: boolean }) {
  const [main] = rates;
  return (
    <li className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-medium text-slate-900">
            {main.service_name}
          </p>
          <p className="font-mono text-[11px] text-slate-400">
            {main.service_code}
          </p>
        </div>
        {canEdit && (
          <Link
            href={`/reception/rates?new=1&fy=${main.fiscal_year}&code=${main.service_code}&name=${encodeURIComponent(main.service_name)}`}
            scroll={false}
            className="shrink-0 text-[11px] font-medium text-emerald-700 hover:underline"
          >
            + Add slab
          </Link>
        )}
      </div>
      <table className="w-full text-xs">
        <thead>
          <tr className="text-left text-[11px] text-slate-400">
            <th className="font-normal">Bill size</th>
            <th className="w-14 text-right font-normal">TDS</th>
            <th className="w-14 text-right font-normal">VDS</th>
            {canEdit && <th className="w-10" />}
          </tr>
        </thead>
        <tbody>
          {rates.map((rate) => (
            <tr key={rate.id} className="border-t border-slate-100">
              <td className="py-1 text-slate-600">{slabOf(rate)}</td>
              <td className="py-1 text-right font-semibold text-slate-900">
                {percent(rate.tds_percent)}
              </td>
              <td className="py-1 text-right font-semibold text-slate-900">
                {percent(rate.vds_percent)}
              </td>
              {canEdit && (
                <td className="py-1 text-right">
                  <Link
                    href={`/reception/rates?edit=${rate.id}`}
                    scroll={false}
                    className="text-[11px] font-medium text-emerald-700 hover:underline"
                  >
                    Edit
                  </Link>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {(main.tds_law_ref || main.vds_law_ref) && (
        <p className="text-[11px] text-slate-400">
          {[main.tds_law_ref, main.vds_law_ref].filter(Boolean).join(" · ")}
        </p>
      )}
    </li>
  );
}

async function EditRate({
  editId,
  query,
  canEdit,
}: {
  editId: string | undefined;
  query: Query;
  canEdit: boolean;
}) {
  if (!canEdit) {
    return (
      <StaffSays color={COLOR}>
        Sorry, only admins can change rates. You can still look them up.
      </StaffSays>
    );
  }
  const rate = editId ? await getRate(editId) : null;
  const draft = {
    fiscal_year: first(query.fy) ?? "",
    service_code: first(query.code) ?? "",
    service_name: first(query.name) ?? "",
  };
  return (
    <>
      <StaffSays color={COLOR}>
        {rate
          ? `Let's update ${rate.service_name} (${slabOf(rate)}) for FY ${rate.fiscal_year}.`
          : draft.service_code
            ? `A new bill-size slab for ${draft.service_name}.`
            : "A new rate? Tell me the service, the bill size and the percents."}
      </StaffSays>
      <RateForm rate={rate} draft={draft} />
      {rate && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
          <p className="text-xs text-slate-500">
            Delete this slab if it was added by mistake. Rates already used by
            payments can&apos;t be deleted.
          </p>
          <ConfirmButton
            action={deleteRate}
            fields={{
              id: rate.id,
              name: rate.service_name,
              fiscal_year: rate.fiscal_year,
            }}
            label="Delete"
            busyLabel="Deleting…"
            confirm={`Delete the ${rate.service_name} slab (${slabOf(rate)}) for FY ${rate.fiscal_year}?`}
          />
        </div>
      )}
    </>
  );
}

export async function RateDesk({ query }: { query: Query }) {
  const search = (first(query.q) ?? "").trim();
  const editId = first(query.edit);
  const adding = first(query.new) === "1";

  if (adding || editId) {
    const user = await getCurrentUser();
    return (
      <EditRate editId={editId} query={query} canEdit={user.role === "admin"} />
    );
  }

  const [user, all, found] = await Promise.all([
    getCurrentUser(),
    listRates(),
    search.length >= 2 ? listRates({ search }) : Promise.resolve(null),
  ]);
  const years = [...new Set(all.items.map((rate) => rate.fiscal_year))]
    .sort()
    .reverse();
  const requested = first(query.fy);
  const year = requested && years.includes(requested) ? requested : years[0];
  const rates = (found ?? all).items.filter(
    (rate) => rate.fiscal_year === year,
  );

  const services = new Map<string, Rate[]>();
  for (const rate of rates) {
    services.set(rate.service_code, [
      ...(services.get(rate.service_code) ?? []),
      rate,
    ]);
  }

  const firstName = user.full_name.split(" ")[0];
  const canEdit = user.role === "admin";
  const saved = first(query.saved);
  const intro = saved
    ? `Done! ${saved}.`
    : search
      ? services.size > 0
        ? `Here ${services.size === 1 ? "is the rate" : "are the rates"} for "${search}" in FY ${year}.`
        : `No service matches "${search}" in FY ${year}.`
      : `Hi ${firstName}! These are the TDS and VDS rates for ${plural(services.size, "service")} in FY ${year}.`;

  const yearLink = (fy: string) =>
    `/reception/rates?fy=${fy}${search ? `&q=${encodeURIComponent(search)}` : ""}`;

  return (
    <>
      <StaffSays color={COLOR}>{intro}</StaffSays>

      <div className="flex flex-wrap gap-2">
        {years.map((fy) => (
          <Link
            key={fy}
            href={yearLink(fy)}
            scroll={false}
            className={`rounded-full px-3 py-1 text-xs font-medium transition ${
              fy === year
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            FY {fy}
          </Link>
        ))}
        {canEdit && (
          <Link
            href={`/reception/rates?new=1&fy=${year ?? ""}`}
            scroll={false}
            className="ml-auto rounded-full bg-emerald-600 px-3 py-1 text-xs font-semibold text-white transition hover:bg-emerald-500"
          >
            + Add rate
          </Link>
        )}
      </div>

      <Form action="/reception/rates" scroll={false} className="flex gap-2">
        <input type="hidden" name="fy" value={year} />
        <input
          name="q"
          defaultValue={search}
          placeholder="Search a service, like rent or supply"
          className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
        />
        <button
          type="submit"
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Search
        </button>
      </Form>

      {services.size === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">
          No rates here.
        </p>
      ) : (
        <ul className="space-y-2">
          {[...services.values()].map((group) => (
            <ServiceCard
              key={group[0].service_code}
              rates={group}
              canEdit={canEdit}
            />
          ))}
        </ul>
      )}
      <p className="text-center text-xs text-slate-400">
        Both TDS and VDS are worked out on the bill amount before VAT.
      </p>
    </>
  );
}

import Form from "next/form";
import Link from "next/link";

import { StaffSays } from "@/features/desks/components/desk-panel";
import { DESKS_BY_ID } from "@/features/office/office-plan";
import { getCurrentUser } from "@/lib/auth";
import { first, plural, taka } from "@/lib/format";

import { listRates, type Rate } from "../api";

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

function ServiceCard({ rates }: { rates: Rate[] }) {
  const [main] = rates;
  return (
    <li className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
      <div>
        <p className="text-sm font-medium text-slate-900">
          {main.service_name}
        </p>
        <p className="font-mono text-[11px] text-slate-400">
          {main.service_code}
        </p>
      </div>
      <table className="w-full text-xs">
        <thead>
          <tr className="text-left text-[11px] text-slate-400">
            <th className="font-normal">Bill size</th>
            <th className="w-14 text-right font-normal">TDS</th>
            <th className="w-14 text-right font-normal">VDS</th>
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

export async function RateDesk({ query }: { query: Query }) {
  const search = (first(query.q) ?? "").trim();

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
  const intro = search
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
            <ServiceCard key={group[0].service_code} rates={group} />
          ))}
        </ul>
      )}
      <p className="text-center text-xs text-slate-400">
        Both TDS and VDS are worked out on the bill amount before VAT.
      </p>
    </>
  );
}

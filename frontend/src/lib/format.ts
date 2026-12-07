const takaFormat = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

export function taka(value: string | number) {
  return `৳${takaFormat.format(Number(value))}`;
}

export function formatDate(value: string) {
  return new Date(value.slice(0, 10) + "T00:00:00Z").toLocaleDateString(
    "en-GB",
    { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" },
  );
}

export function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

export function todayInDhaka() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
}

export function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const HALF_YEAR = /^(\d{4})-\d{2} H([12])$/;

export function isMonth(value: string | null | undefined): value is string {
  return !!value && MONTH.test(value);
}

export function monthLabel(month: string) {
  return new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function lastDayOf(year: number, month: number) {
  return new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
}

export function periodRange(
  period: string | null,
): { from: string; to: string } | null {
  if (!period) return null;
  if (MONTH.test(period)) {
    const [year, month] = period.split("-").map(Number);
    return { from: `${period}-01`, to: lastDayOf(year, month) };
  }
  const half = period.match(HALF_YEAR);
  if (!half) return null;
  const start = Number(half[1]);
  return half[2] === "1"
    ? { from: `${start}-07-01`, to: `${start}-12-31` }
    : { from: `${start + 1}-01-01`, to: `${start + 1}-06-30` };
}

export function dueText(days: number, overdue: boolean) {
  if (overdue) return `${plural(-days, "day")} late`;
  if (days === 0) return "due today";
  return `due in ${plural(days, "day")}`;
}

export function fiscalYearOf(day: string) {
  const [year, month] = day.split("-").map(Number);
  const start = month >= 7 ? year : year - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
}

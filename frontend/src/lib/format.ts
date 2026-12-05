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

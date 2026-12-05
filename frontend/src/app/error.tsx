"use client";

export default function Error({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-linear-to-b from-amber-50 to-sky-100 p-6">
      <div className="max-w-sm space-y-4 rounded-2xl bg-white/85 p-8 text-center shadow-xl">
        <h1 className="text-xl font-semibold">
          The office is closed right now
        </h1>
        <p className="text-sm text-slate-600">
          We couldn&apos;t reach the Levitax server. If it was asleep, it can
          take about a minute to wake up.
        </p>
        <button
          type="button"
          onClick={() => retry()}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700"
        >
          Try again
        </button>
      </div>
    </main>
  );
}

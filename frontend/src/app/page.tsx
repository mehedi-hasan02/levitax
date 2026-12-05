import { OfficeView } from "@/features/office/components/office-view";

export default function HomePage() {
  return (
    <main className="relative h-dvh overflow-hidden bg-linear-to-b from-amber-50 via-orange-50 to-sky-100">
      <OfficeView />

      <header className="pointer-events-none absolute top-6 left-6">
        <h1 className="text-2xl font-semibold tracking-tight">Levitax</h1>
        <p className="max-w-xs text-sm text-slate-600">
          Your TDS and VDS office, run by an AI team.
        </p>
      </header>

      <p className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-white/80 px-4 py-1.5 text-xs whitespace-nowrap text-slate-600 shadow-sm">
        Drag to look around · Zoom in · Hover a desk
      </p>
    </main>
  );
}

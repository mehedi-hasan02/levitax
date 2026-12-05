import { Suspense } from "react";

import { UserMenu } from "@/features/auth/components/user-menu";
import { getDashboardSummary } from "@/features/dashboard/api";
import {
  OfficeLoading,
  OfficeView,
} from "@/features/office/components/office-view";
import { buildDeskNotes } from "@/features/office/desk-notes";
import { buildOfficeScript } from "@/features/office/errands";
import { OfficeEventsProvider } from "@/features/office/office-events";
import { getCurrentUser } from "@/lib/auth";

async function Office() {
  const [user, summary] = await Promise.all([
    getCurrentUser(),
    getDashboardSummary(),
  ]);
  return (
    <OfficeView
      notes={buildDeskNotes(user, summary)}
      script={buildOfficeScript(user, summary)}
    />
  );
}

export default function OfficeLayout({ children }: LayoutProps<"/">) {
  return (
    <OfficeEventsProvider>
      <main className="relative h-dvh overflow-hidden bg-linear-to-b from-amber-50 via-orange-50 to-sky-100">
        <Suspense
          fallback={
            <div className="absolute inset-0">
              <OfficeLoading />
            </div>
          }
        >
          <Office />
        </Suspense>

        <header className="pointer-events-none absolute top-6 left-6">
          <h1 className="text-2xl font-semibold tracking-tight">Levitax</h1>
          <p className="max-w-xs text-sm text-slate-600">
            Your TDS and VDS office, run by an AI team.
          </p>
        </header>

        <div className="absolute top-6 right-6">
          <Suspense fallback={null}>
            <UserMenu />
          </Suspense>
        </div>

        <p className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-white/80 px-4 py-1.5 text-xs whitespace-nowrap text-slate-600 shadow-sm">
          Click Reception to get things done · Drag to look around
        </p>

        {children}
      </main>
    </OfficeEventsProvider>
  );
}

import { notFound } from "next/navigation";
import { Suspense } from "react";

import { getDashboardSummary } from "@/features/dashboard/api";
import {
  DeskPanel,
  PanelLoading,
  StaffSays,
} from "@/features/desks/components/desk-panel";
import { buildDeskNotes } from "@/features/office/desk-notes";
import {
  DESKS_BY_ID,
  STAFF_DESKS,
  type DeskId,
  type StaffDesk,
} from "@/features/office/office-plan";
import { VendorDesk } from "@/features/vendors/components/vendor-desk";
import { getCurrentUser } from "@/lib/auth";

export function generateStaticParams() {
  return STAFF_DESKS.map((desk) => ({ deskId: desk.id }));
}

const COMING_NEXT: Partial<Record<DeskId, string>> = {
  assistant: "Soon you'll be able to ask me tax questions right here.",
  rates: "Soon I'll show the TDS and VDS rate table here.",
  deadlines: "Soon you'll see and complete every deadline here.",
  payments: "Soon you'll record payments and deposits here.",
  library: "Soon you'll search the tax law documents here.",
  manager: "This is your desk. Your daily overview will live here.",
};

async function GenericDesk({ desk }: { desk: StaffDesk }) {
  const [user, summary] = await Promise.all([
    getCurrentUser(),
    getDashboardSummary(),
  ]);
  const note = buildDeskNotes(user, summary)[desk.id];
  const firstName = user.full_name.split(" ")[0];
  return (
    <>
      <StaffSays color={desk.color}>
        Hi {firstName}!{note && desk.id !== "manager" && ` ${note.note}.`}
      </StaffSays>
      <StaffSays color={desk.color}>{COMING_NEXT[desk.id]}</StaffSays>
    </>
  );
}

async function DeskContent({
  params,
  searchParams,
}: PageProps<"/desk/[deskId]">) {
  const { deskId } = await params;
  const desk = DESKS_BY_ID[deskId as DeskId];
  if (!desk) notFound();

  return (
    <DeskPanel desk={desk}>
      {desk.id === "vendors" ? (
        <VendorDesk query={await searchParams} />
      ) : (
        <GenericDesk desk={desk} />
      )}
    </DeskPanel>
  );
}

export default function DeskPage(props: PageProps<"/desk/[deskId]">) {
  return (
    <Suspense fallback={<PanelLoading />}>
      <DeskContent {...props} />
    </Suspense>
  );
}

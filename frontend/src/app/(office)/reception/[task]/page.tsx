import { notFound } from "next/navigation";
import { Suspense } from "react";

import { DeadlineDesk } from "@/features/deadlines/components/deadline-desk";
import {
  DeskPanel,
  PanelLoading,
} from "@/features/desks/components/desk-panel";
import { LibraryDesk } from "@/features/library/components/library-desk";
import { DESKS_BY_ID } from "@/features/office/office-plan";
import { PaymentDesk } from "@/features/payments/components/payment-desk";
import { RateDesk } from "@/features/rates/components/rate-desk";
import {
  TASK_IDS,
  TASKS,
  isTaskId,
  type TaskId,
} from "@/features/reception/tasks";
import { TeamDesk } from "@/features/team/components/team-desk";
import { VendorDesk } from "@/features/vendors/components/vendor-desk";

type Query = Record<string, string | string[] | undefined>;

const DESK_CONTENT: Record<
  TaskId,
  (props: { query: Query }) => Promise<React.ReactNode>
> = {
  vendors: VendorDesk,
  payments: PaymentDesk,
  deadlines: DeadlineDesk,
  rates: RateDesk,
  library: LibraryDesk,
  team: TeamDesk,
};

export function generateStaticParams() {
  return TASK_IDS.map((task) => ({ task }));
}

async function TaskContent({
  params,
  searchParams,
}: PageProps<"/reception/[task]">) {
  const { task: taskId } = await params;
  if (!isTaskId(taskId)) notFound();
  const Content = DESK_CONTENT[taskId];

  return (
    <DeskPanel helper={DESKS_BY_ID[TASKS[taskId].desk]}>
      <Content query={await searchParams} />
    </DeskPanel>
  );
}

export default function TaskPage(props: PageProps<"/reception/[task]">) {
  return (
    <Suspense fallback={<PanelLoading />}>
      <TaskContent {...props} />
    </Suspense>
  );
}

import { notFound } from "next/navigation";
import { Suspense } from "react";

import {
  DeskPanel,
  PanelLoading,
  StaffSays,
} from "@/features/desks/components/desk-panel";
import { DeadlineDesk } from "@/features/deadlines/components/deadline-desk";
import { DESKS_BY_ID } from "@/features/office/office-plan";
import {
  TASK_IDS,
  TASKS,
  isTaskId,
  type Task,
} from "@/features/reception/tasks";
import { PaymentDesk } from "@/features/payments/components/payment-desk";
import { VendorDesk } from "@/features/vendors/components/vendor-desk";

export function generateStaticParams() {
  return TASK_IDS.map((task) => ({ task }));
}

function ComingSoon({ task }: { task: Task }) {
  return (
    <StaffSays color={DESKS_BY_ID[task.desk].color}>
      I&apos;m getting the {task.label.toLowerCase()} ready. Coming very soon!
    </StaffSays>
  );
}

async function TaskContent({
  params,
  searchParams,
}: PageProps<"/reception/[task]">) {
  const { task: taskId } = await params;
  if (!isTaskId(taskId)) notFound();
  const task = TASKS[taskId];

  return (
    <DeskPanel helper={DESKS_BY_ID[task.desk]}>
      {task.id === "vendors" ? (
        <VendorDesk query={await searchParams} />
      ) : task.id === "payments" ? (
        <PaymentDesk query={await searchParams} />
      ) : task.id === "deadlines" ? (
        <DeadlineDesk query={await searchParams} />
      ) : (
        <ComingSoon task={task} />
      )}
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

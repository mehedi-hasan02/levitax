import type { DeskId } from "@/features/office/office-plan";

export const TASK_IDS = [
  "vendors",
  "payments",
  "deadlines",
  "rates",
  "library",
] as const;

export type TaskId = (typeof TASK_IDS)[number];

export type Task = {
  id: TaskId;
  desk: DeskId;
  label: string;
  description: string;
  request: string;
  reply: string;
};

export const TASKS: Record<TaskId, Task> = {
  vendors: {
    id: "vendors",
    desk: "vendors",
    label: "Vendors",
    description: "Vendor list, TIN and BIN",
    request: "The manager needs the vendor records.",
    reply: "Here they are!",
  },
  payments: {
    id: "payments",
    desk: "payments",
    label: "Payments",
    description: "Record payments, deposits",
    request: "Can you bring the payment records?",
    reply: "Coming right up.",
  },
  deadlines: {
    id: "deadlines",
    desk: "deadlines",
    label: "Deadlines",
    description: "What's due and when",
    request: "What deadlines do we have?",
    reply: "Here's the calendar.",
  },
  rates: {
    id: "rates",
    desk: "rates",
    label: "Rates",
    description: "TDS and VDS rate table",
    request: "The manager wants to see the rates.",
    reply: "Here's the rate table.",
  },
  library: {
    id: "library",
    desk: "library",
    label: "Tax law",
    description: "Search the law documents",
    request: "We need to look something up in the law.",
    reply: "Let's search together.",
  },
};

export const TOOL_DESKS: Record<string, DeskId> = {
  calculate_deduction: "rates",
  search_rates: "rates",
  upcoming_deadlines: "deadlines",
  get_vendor_status: "vendors",
  payments_summary: "payments",
  search_knowledge: "library",
};

export function isTaskId(value: string): value is TaskId {
  return (TASK_IDS as readonly string[]).includes(value);
}

export type OfficeFocus = { task: TaskId | null } | null;

export function focusFromPath(pathname: string): OfficeFocus {
  const [, root, task] = pathname.split("/");
  if (root !== "reception") return null;
  return { task: task && isTaskId(task) ? task : null };
}

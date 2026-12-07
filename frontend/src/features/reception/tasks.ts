import type { DeskId } from "@/features/office/office-plan";

export const TASK_IDS = [
  "vendors",
  "payments",
  "deadlines",
  "rates",
  "library",
  "team",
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
  team: {
    id: "team",
    desk: "assistant",
    label: "Team",
    description: "Staff, roles and sign-ins",
    request: "Here's the staff list.",
    reply: "Here's the staff list.",
  },
};

export const TOOL_VISITS: Record<
  string,
  { desk: DeskId; ask: string; reply: string }
> = {
  calculate_deduction: {
    desk: "rates",
    ask: "Please calculate this deduction.",
    reply: "Done, here's the breakdown.",
  },
  search_rates: {
    desk: "rates",
    ask: "Which rate applies here?",
    reply: "Here's the rate.",
  },
  upcoming_deadlines: {
    desk: "deadlines",
    ask: "What's coming up?",
    reply: "Here are the due dates.",
  },
  get_vendor_status: {
    desk: "vendors",
    ask: "How is this vendor's file?",
    reply: "Here's their status.",
  },
  payments_summary: {
    desk: "payments",
    ask: "Can I get the payment totals?",
    reply: "Here are the numbers.",
  },
  search_knowledge: {
    desk: "library",
    ask: "What does the law say?",
    reply: "Found the section!",
  },
};

export function visitsForTools(
  tools: { name: string; status: "ok" | "error" }[],
) {
  const seen = new Set<DeskId>();
  const visits: { desk: DeskId; ask: string; reply: string }[] = [];
  for (const tool of tools) {
    const visit = TOOL_VISITS[tool.name];
    if (!visit || seen.has(visit.desk)) continue;
    seen.add(visit.desk);
    visits.push(
      tool.status === "ok"
        ? visit
        : { ...visit, reply: "Hmm, I couldn't find that." },
    );
  }
  return visits;
}

export function isTaskId(value: string): value is TaskId {
  return (TASK_IDS as readonly string[]).includes(value);
}

export type OfficeFocus = { task: TaskId | null } | null;

export function focusFromPath(pathname: string): OfficeFocus {
  const [, root, task] = pathname.split("/");
  if (root !== "reception") return null;
  return { task: task && isTaskId(task) ? task : null };
}

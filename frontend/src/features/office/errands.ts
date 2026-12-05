import type { DashboardSummary } from "@/features/dashboard/api";
import type { User } from "@/lib/auth";

import type { DeskId } from "./office-plan";

export type Errand =
  | { kind: "visit"; actor: DeskId; target: DeskId; say: string; reply: string }
  | { kind: "break"; actor: DeskId; say: string };

export type OfficeScript = {
  firstName: string;
  deskGreetings: Partial<Record<DeskId, string>>;
  greeting: string;
  managerReply: string;
  errands: Errand[];
};

const taka = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function deadlineErrand({ deadlines }: DashboardSummary): Errand {
  const next = deadlines.next[0];
  if (deadlines.overdue > 0) {
    return {
      kind: "visit",
      actor: "deadlines",
      target: "manager",
      say: `We have ${plural(deadlines.overdue, "overdue deadline")}!`,
      reply: "Let's clear it today.",
    };
  }
  return {
    kind: "visit",
    actor: "deadlines",
    target: "manager",
    say: next
      ? `${next.title} is due in ${plural(next.days_left, "day")}.`
      : "No open deadlines right now.",
    reply: "Thanks, keep me posted.",
  };
}

export function buildOfficeScript(
  user: User,
  summary: DashboardSummary,
): OfficeScript {
  const firstName = user.full_name.split(" ")[0];
  const { vendors, pending_deposits, deadlines } = summary;
  const errands: Errand[] = [deadlineErrand(summary)];

  if (vendors.missing_tin > 0) {
    errands.push({
      kind: "visit",
      actor: "vendors",
      target: "library",
      say: `${plural(vendors.missing_tin, "vendor")} ${vendors.missing_tin === 1 ? "has" : "have"} no TIN. What does the law say?`,
      reply: "Let me check the tax law documents.",
    });
  }

  if (pending_deposits.count > 0) {
    errands.push({
      kind: "visit",
      actor: "payments",
      target: "manager",
      say: `${plural(pending_deposits.count, "deposit")} ${pending_deposits.count === 1 ? "is" : "are"} waiting, ৳${taka.format(Number(pending_deposits.total))} in total.`,
      reply: "Please prepare the challans.",
    });
  }

  errands.push({
    kind: "visit",
    actor: "payments",
    target: "rates",
    say: "What rate applies to this supplier bill?",
    reply: "Checking the current rate table…",
  });

  errands.push({ kind: "break", actor: "rates", say: "Quick tea break ☕" });

  errands.push({
    kind: "visit",
    actor: "assistant",
    target: "library",
    say: "Someone asked how to issue Mushak-6.6.",
    reply: "There's a guide for that. Here you go.",
  });

  if (vendors.missing_bin > 0) {
    errands.push({
      kind: "visit",
      actor: "vendors",
      target: "manager",
      say: `${plural(vendors.missing_bin, "vendor")} still missing a BIN.`,
      reply: "Please follow up with them.",
    });
  }

  if (summary.certificates_to_issue > 0) {
    errands.push({
      kind: "visit",
      actor: "payments",
      target: "deadlines",
      say: `${plural(summary.certificates_to_issue, "certificate")} to issue. Any rush?`,
      reply:
        deadlines.overdue > 0
          ? "Yes, one deadline is already late."
          : "Not urgent, but don't wait too long.",
    });
  }

  errands.push({ kind: "break", actor: "vendors", say: "Water break 💧" });

  const tinGap = vendors.missing_tin;
  const deskGreetings: OfficeScript["deskGreetings"] = {
    assistant: `Hi ${firstName}! Ask me anything.`,
    rates: "Need a rate checked?",
    deadlines:
      deadlines.overdue > 0
        ? `${firstName}, ${plural(deadlines.overdue, "deadline")} overdue!`
        : "All deadlines are on track.",
    vendors:
      tinGap > 0
        ? `Hi ${firstName}! ${plural(tinGap, "vendor")} still ${tinGap === 1 ? "needs" : "need"} a TIN.`
        : `Hi ${firstName}! Vendors are in good shape.`,
    payments: `${plural(pending_deposits.count, "deposit")} to make.`,
    library: "Looking for a law section?",
  };

  return {
    firstName,
    deskGreetings,
    greeting: `Good morning, ${firstName}!`,
    managerReply: "Morning! Let's get to work.",
    errands,
  };
}

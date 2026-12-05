import type { Place } from "./navigation";
import type { DeskId, Vec2 } from "./office-plan";

export type AgentMode = "sitting" | "walking" | "standing";

export type Agent = {
  id: DeskId;
  mode: AgentMode;
  x: number;
  z: number;
  yaw: number;
  targetYaw: number;
  path: Vec2[];
  phase: number;
  talking: boolean;
  place: Place;
};

export type AgentMap = Map<DeskId, Agent>;

export type Look = { skin: string; hair: string; pants: string };

export const LOOKS: Record<DeskId, Look> = {
  assistant: { skin: "#d9a066", hair: "#2b1d14", pants: "#334155" },
  rates: { skin: "#8d5524", hair: "#1c1917", pants: "#1e293b" },
  deadlines: { skin: "#c68642", hair: "#3f2a1d", pants: "#475569" },
  vendors: { skin: "#e0ac69", hair: "#111827", pants: "#334155" },
  payments: { skin: "#a86b3c", hair: "#292524", pants: "#1e293b" },
  library: { skin: "#f1c27d", hair: "#57534e", pants: "#475569" },
  manager: { skin: "#c68642", hair: "#1c1917", pants: "#0f172a" },
};

export function yawTowards(from: Vec2, to: Vec2) {
  return Math.atan2(to[0] - from[0], to[1] - from[1]);
}

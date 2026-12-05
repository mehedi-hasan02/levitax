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

export type Look = {
  skin: string;
  hair: string;
  style: "short" | "long" | "bun";
  pants: string;
  shoes: string;
  jacket?: string;
  glasses?: boolean;
};

export const LOOKS: Record<DeskId, Look> = {
  assistant: {
    skin: "#c98e5f",
    hair: "#1f1410",
    style: "long",
    pants: "#2f3542",
    shoes: "#1a1a1a",
    jacket: "#3d4a5c",
  },
  rates: {
    skin: "#8d5524",
    hair: "#151210",
    style: "short",
    pants: "#24303f",
    shoes: "#3b2a20",
    glasses: true,
  },
  deadlines: {
    skin: "#c68642",
    hair: "#2e1f16",
    style: "bun",
    pants: "#454c57",
    shoes: "#1a1a1a",
  },
  vendors: {
    skin: "#e0ac69",
    hair: "#111827",
    style: "short",
    pants: "#30394a",
    shoes: "#2b2b2b",
  },
  payments: {
    skin: "#a86b3c",
    hair: "#221a16",
    style: "long",
    pants: "#1f2733",
    shoes: "#1a1a1a",
    glasses: true,
  },
  library: {
    skin: "#f1c27d",
    hair: "#6b625a",
    style: "short",
    pants: "#4a4f57",
    shoes: "#4a3424",
    glasses: true,
  },
  manager: {
    skin: "#b97a4e",
    hair: "#141210",
    style: "short",
    pants: "#1c2230",
    shoes: "#111111",
    jacket: "#232b3a",
  },
};

export function yawTowards(from: Vec2, to: Vec2) {
  return Math.atan2(to[0] - from[0], to[1] - from[1]);
}

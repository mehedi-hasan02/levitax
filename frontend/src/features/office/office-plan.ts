export type Vec3 = [number, number, number];
export type Vec2 = [number, number];

export type DeskId =
  | "assistant"
  | "rates"
  | "deadlines"
  | "vendors"
  | "payments"
  | "library"
  | "manager";

export const LABEL_HEIGHT = 2.3;

/** The office interior in metres. The camera stands near the front wall. */
export const ROOM = { minX: -9, maxX: 9, minZ: -7, maxZ: 12.5, height: 3.4 };

export type StaffDesk = {
  id: DeskId;
  title: string;
  role: string;
  color: string;
  position: Vec3;
  rotation: number;
};

export const STAFF_DESKS: StaffDesk[] = [
  {
    id: "assistant",
    title: "Reception",
    role: "AI Assistant",
    color: "#f59e0b",
    position: [-4.4, 0, 4.2],
    rotation: Math.PI,
  },
  {
    id: "rates",
    title: "Rates Officer",
    role: "TDS & VDS rates",
    color: "#10b981",
    position: [-4.4, 0, -4],
    rotation: 0,
  },
  {
    id: "deadlines",
    title: "Deadline Clerk",
    role: "Due dates",
    color: "#ef4444",
    position: [-0.9, 0, -4],
    rotation: 0,
  },
  {
    id: "vendors",
    title: "Vendor Desk",
    role: "Vendors & TINs",
    color: "#3b82f6",
    position: [2.6, 0, -4],
    rotation: 0,
  },
  {
    id: "payments",
    title: "Payments",
    role: "Deductions & challans",
    color: "#8b5cf6",
    position: [6.1, 0, -4],
    rotation: 0,
  },
  {
    id: "library",
    title: "Librarian",
    role: "Tax law documents",
    color: "#14b8a6",
    position: [-7, 0, -0.6],
    rotation: Math.PI / 2,
  },
  {
    id: "manager",
    title: "Manager",
    role: "You",
    color: "#0ea5e9",
    position: [4.8, 0, 4.2],
    rotation: Math.PI,
  },
];

export const DESKS_BY_ID = Object.fromEntries(
  STAFF_DESKS.map((desk) => [desk.id, desk]),
) as Record<DeskId, StaffDesk>;

function toWorld(desk: StaffDesk, [localX, localZ]: Vec2): Vec2 {
  const cos = Math.cos(desk.rotation);
  const sin = Math.sin(desk.rotation);
  return [
    desk.position[0] + localX * cos + localZ * sin,
    desk.position[2] - localX * sin + localZ * cos,
  ];
}

export function seatOf(id: DeskId): Vec2 {
  return toWorld(DESKS_BY_ID[id], [0, 0.8]);
}

export function visitSpotOf(id: DeskId): Vec2 {
  return toWorld(DESKS_BY_ID[id], [0.95, 0.85]);
}

export function seatedYaw(id: DeskId): number {
  return DESKS_BY_ID[id].rotation + Math.PI;
}

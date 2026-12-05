export type Vec3 = [number, number, number];

export type DeskId =
  | "assistant"
  | "rates"
  | "deadlines"
  | "vendors"
  | "payments"
  | "library"
  | "manager";

export const LABEL_HEIGHT = 2.05;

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
    position: [-5, 0, 3.6],
    rotation: 0,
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
    position: [5.4, 0, 3.6],
    rotation: 0,
  },
];

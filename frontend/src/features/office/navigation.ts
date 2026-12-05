import { seatOf, visitSpotOf, type DeskId, type Vec2 } from "./office-plan";

const BACK_AISLE = -2.3;
const FRONT_AISLE = 2.7;
const LEFT_AISLE = -5.3;
const RIGHT_AISLE = 4.4;

const NODES = {
  backLeft: [LEFT_AISLE, BACK_AISLE],
  rates: [-4.4, BACK_AISLE],
  deadlines: [-0.9, BACK_AISLE],
  tableBack: [1.6, BACK_AISLE],
  vendors: [2.6, BACK_AISLE],
  backRight: [RIGHT_AISLE, BACK_AISLE],
  payments: [6.1, BACK_AISLE],
  coolerAisle: [7.8, BACK_AISLE],
  library: [LEFT_AISLE, -0.6],
  doorway: [-7.6, -4.6],
  frontLeft: [LEFT_AISLE, FRONT_AISLE],
  assistant: [-4.4, FRONT_AISLE],
  tableFront: [1.6, FRONT_AISLE],
  frontRight: [RIGHT_AISLE, FRONT_AISLE],
  manager: [4.8, FRONT_AISLE],
} satisfies Record<string, Vec2>;

type NodeId = keyof typeof NODES;

const EDGES: [NodeId, NodeId][] = [
  ["backLeft", "rates"],
  ["rates", "deadlines"],
  ["deadlines", "tableBack"],
  ["tableBack", "vendors"],
  ["vendors", "backRight"],
  ["backRight", "payments"],
  ["payments", "coolerAisle"],
  ["backLeft", "library"],
  ["library", "frontLeft"],
  ["doorway", "backLeft"],
  ["frontLeft", "assistant"],
  ["assistant", "tableFront"],
  ["tableFront", "frontRight"],
  ["frontRight", "manager"],
  ["backRight", "frontRight"],
];

export type Place = { point: Vec2; node: NodeId };

export const DOOR: Place = { point: [-8.6, -5], node: "doorway" };
export const WATER_COOLER: Place = { point: [7.7, -5.7], node: "coolerAisle" };

export function seatPlace(id: DeskId): Place {
  return { point: seatOf(id), node: id };
}

export function visitPlace(id: DeskId): Place {
  return { point: visitSpotOf(id), node: id };
}

function distance(a: Vec2, b: Vec2) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

function shortestNodePath(from: NodeId, to: NodeId): NodeId[] {
  const best = new Map<NodeId, number>([[from, 0]]);
  const previous = new Map<NodeId, NodeId>();
  const open = new Set<NodeId>([from]);

  while (open.size > 0) {
    const current = [...open].reduce((a, b) =>
      (best.get(a) ?? Infinity) <= (best.get(b) ?? Infinity) ? a : b,
    );
    if (current === to) break;
    open.delete(current);

    for (const [a, b] of EDGES) {
      const next = a === current ? b : b === current ? a : null;
      if (!next) continue;
      const cost =
        (best.get(current) ?? Infinity) + distance(NODES[current], NODES[next]);
      if (cost < (best.get(next) ?? Infinity)) {
        best.set(next, cost);
        previous.set(next, current);
        open.add(next);
      }
    }
  }

  const path: NodeId[] = [to];
  while (path[0] !== from) {
    const step = previous.get(path[0]);
    if (!step) return [from, to];
    path.unshift(step);
  }
  return path;
}

export function route(from: Place, to: Place): Vec2[] {
  const points: Vec2[] = [
    from.point,
    ...shortestNodePath(from.node, to.node).map((id) => NODES[id]),
    to.point,
  ];
  return points.filter(
    (point, index) => index === 0 || distance(point, points[index - 1]) > 0.05,
  );
}

import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import { Vector3 } from "three";

import { LOOKS, yawTowards, type Agent, type AgentMap } from "../agents";
import type { Errand, OfficeScript } from "../errands";
import { TASKS, type OfficeFocus } from "@/features/reception/tasks";

import type { Visit } from "../office-events";
import {
  DOOR,
  WATER_COOLER,
  route,
  seatPlace,
  visitPlace,
  type Place,
} from "../navigation";
import {
  STAFF_DESKS,
  seatOf,
  seatedYaw,
  type DeskId,
  type Vec2,
} from "../office-plan";
import { Person } from "./person";

const WALK_SPEED = 1.4;
const TURN_SPEED = 8;
const COOLER: Vec2 = [-8.3, -6.3];

type Step =
  | { type: "walk"; who: DeskId; to: Place; face: Vec2 }
  | { type: "say"; who: DeskId; text: string; seconds: number }
  | { type: "wait"; seconds: number }
  | { type: "hold" }
  | { type: "sit"; who: DeskId };

type Run = {
  errand?: boolean;
  steps: Step[];
  index: number;
  started: boolean;
  timer: number;
  actors: DeskId[];
};

type Director = {
  focusKey: string;
  runs: Run[];
  cooldown: number;
  nextErrand: number;
  arrived: boolean;
};

export type BubbleElements = RefObject<Map<DeskId, HTMLDivElement>>;
export type SayHandler = (who: DeskId, text: string | null) => void;

function createAgents(animate: boolean): AgentMap {
  return new Map(
    STAFF_DESKS.map((desk): [DeskId, Agent] => {
      const atDoor = animate && desk.id === "manager";
      const [x, z] = atDoor ? DOOR.point : seatOf(desk.id);
      const yaw = atDoor ? Math.PI / 2 : seatedYaw(desk.id);
      return [
        desk.id,
        {
          id: desk.id,
          mode: atDoor ? "standing" : "sitting",
          x,
          z,
          yaw,
          targetYaw: yaw,
          path: [],
          phase: Math.random() * 10,
          talking: false,
          place: atDoor ? DOOR : seatPlace(desk.id),
        },
      ];
    }),
  );
}

function talkLength(text: string) {
  return Math.min(5, 1.6 + text.length * 0.045);
}

function errandSteps(errand: Errand): Step[] {
  const { actor } = errand;
  const goHome: Step[] = [
    { type: "walk", who: actor, to: seatPlace(actor), face: [0, 0] },
    { type: "sit", who: actor },
  ];

  if (errand.kind === "break") {
    return [
      { type: "walk", who: actor, to: WATER_COOLER, face: COOLER },
      {
        type: "say",
        who: actor,
        text: errand.say,
        seconds: talkLength(errand.say),
      },
      { type: "wait", seconds: 1.5 },
      ...goHome,
    ];
  }

  return [
    {
      type: "walk",
      who: actor,
      to: visitPlace(errand.target),
      face: seatOf(errand.target),
    },
    {
      type: "say",
      who: actor,
      text: errand.say,
      seconds: talkLength(errand.say),
    },
    {
      type: "say",
      who: errand.target,
      text: errand.reply,
      seconds: talkLength(errand.reply),
    },
    ...goHome,
  ];
}

function arrivalSteps(script: OfficeScript): Step[] {
  return [
    {
      type: "walk",
      who: "manager",
      to: visitPlace("assistant"),
      face: seatOf("assistant"),
    },
    {
      type: "say",
      who: "assistant",
      text: script.greeting,
      seconds: talkLength(script.greeting),
    },
    {
      type: "say",
      who: "manager",
      text: script.managerReply,
      seconds: talkLength(script.managerReply),
    },
    { type: "walk", who: "manager", to: seatPlace("manager"), face: [0, 0] },
    { type: "sit", who: "manager" },
  ];
}

function turnToward(agent: Agent, delta: number) {
  let diff = agent.targetYaw - agent.yaw;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  agent.yaw += diff * Math.min(1, delta * TURN_SPEED);
}

function walk(agent: Agent, delta: number): boolean {
  let budget = WALK_SPEED * delta;
  while (budget > 0 && agent.path.length > 0) {
    const [tx, tz] = agent.path[0];
    const dx = tx - agent.x;
    const dz = tz - agent.z;
    const gap = Math.hypot(dx, dz);
    if (gap > 0.001) agent.targetYaw = Math.atan2(dx, dz);
    if (gap <= budget) {
      agent.x = tx;
      agent.z = tz;
      agent.path.shift();
      budget -= gap;
    } else {
      agent.x += (dx / gap) * budget;
      agent.z += (dz / gap) * budget;
      budget = 0;
    }
  }
  return agent.path.length === 0;
}

function stepActors(step: Step): DeskId[] {
  return step.type === "wait" || step.type === "hold" ? [] : [step.who];
}

function homeSteps(who: DeskId): Step[] {
  return [
    { type: "walk", who, to: seatPlace(who), face: [0, 0] },
    { type: "sit", who },
  ];
}

function newRun(steps: Step[], actors: DeskId[]): Run {
  return { steps, index: 0, started: false, timer: 0, actors };
}

type StaffProps = {
  script: OfficeScript;
  animate: boolean;
  focus: OfficeFocus;
  visitQueue: RefObject<Visit[][]>;
  bubbles: BubbleElements;
  onSay: SayHandler;
  onSelect: (id: DeskId) => void;
};

const anchor = new Vector3();

export function Staff({
  script,
  animate,
  focus,
  visitQueue,
  bubbles,
  onSay,
  onSelect,
}: StaffProps) {
  const agents = useRef(createAgents(animate));
  const director = useRef<Director>({
    focusKey: "",
    runs: [],
    cooldown: 4,
    nextErrand: 0,
    arrived: !animate,
  });

  function startStep(step: Step, map: AgentMap) {
    if (step.type === "walk") {
      const agent = map.get(step.who)!;
      agent.path = route(agent.place, step.to).slice(1);
      agent.mode = "walking";
    } else if (step.type === "say") {
      map.get(step.who)!.talking = true;
      onSay(step.who, step.text);
    } else if (step.type === "sit") {
      const agent = map.get(step.who)!;
      [agent.x, agent.z] = seatOf(step.who);
      agent.yaw = agent.targetYaw = seatedYaw(step.who);
      agent.mode = "sitting";
      agent.place = seatPlace(step.who);
    }
  }

  function updateRun(run: Run, map: AgentMap, delta: number): boolean {
    const step = run.steps[run.index];
    if (!step) return true;
    if (!run.started) {
      run.started = true;
      run.timer = 0;
      startStep(step, map);
    }
    run.timer += delta;

    let done = false;
    if (step.type === "walk") {
      const agent = map.get(step.who)!;
      if (walk(agent, delta)) {
        agent.mode = "standing";
        agent.place = step.to;
        agent.targetYaw = yawTowards([agent.x, agent.z], step.face);
        done = true;
      }
    } else if (step.type === "say") {
      if (run.timer >= step.seconds) {
        map.get(step.who)!.talking = false;
        onSay(step.who, null);
        done = true;
      }
    } else if (step.type === "wait") {
      done = run.timer >= step.seconds;
    } else if (step.type === "hold") {
      done = director.current.focusKey === "";
    } else {
      done = true;
    }

    if (done) {
      run.index += 1;
      run.started = false;
    }
    return run.index >= run.steps.length;
  }

  function cancelRuns(
    state: Director,
    map: AgentMap,
    ids: DeskId[],
    reassigned: DeskId[] = [],
  ) {
    const cancelled = state.runs.filter((run) =>
      run.actors.some((actor) => ids.includes(actor)),
    );
    state.runs = state.runs.filter((run) => !cancelled.includes(run));
    for (const run of cancelled) {
      for (const actor of run.actors) {
        const agent = map.get(actor)!;
        agent.talking = false;
        onSay(actor, null);
        if (agent.mode === "walking") {
          agent.mode = "standing";
          agent.path = [];
        }
        const getsNewRun = actor === "manager" || reassigned.includes(actor);
        if (!getsNewRun && agent.mode !== "sitting") {
          state.runs.push(newRun(homeSteps(actor), [actor]));
        }
      }
    }
  }

  function delegate(state: Director, map: AgentMap, visits: Visit[]) {
    const desks = visits.map((visit) => visit.desk);
    cancelRuns(state, map, ["assistant", ...desks], ["assistant"]);
    const steps: Step[] = visits.flatMap(({ desk, ask, reply }): Step[] => [
      {
        type: "walk",
        who: "assistant",
        to: visitPlace(desk),
        face: seatOf(desk),
      },
      { type: "say", who: "assistant", text: ask, seconds: talkLength(ask) },
      { type: "say", who: desk, text: reply, seconds: talkLength(reply) },
    ]);
    state.runs.push(
      newRun([...steps, ...homeSteps("assistant")], ["assistant", ...desks]),
    );
  }

  function changeFocus(state: Director, map: AgentMap, next: OfficeFocus) {
    const wasAway = state.focusKey === "";
    state.focusKey = next ? `reception:${next.task ?? ""}` : "";

    if (!next) {
      cancelRuns(state, map, ["manager"]);
      if (map.get("manager")!.mode !== "sitting") {
        state.runs.push(newRun(homeSteps("manager"), ["manager"]));
      }
      return;
    }

    if (wasAway) {
      cancelRuns(state, map, ["manager", "assistant"], ["assistant"]);
      const steps: Step[] = [
        {
          type: "walk",
          who: "manager",
          to: visitPlace("assistant"),
          face: seatOf("assistant"),
        },
      ];
      if (!next.task) {
        const greeting = script.deskGreetings.assistant ?? "Hi!";
        steps.push({
          type: "say",
          who: "assistant",
          text: greeting,
          seconds: talkLength(greeting),
        });
      }
      steps.push({ type: "hold" }, ...homeSteps("manager"));
      state.runs.push(newRun(steps, ["manager"]));
    }

    if (next.task) {
      const task = TASKS[next.task];
      delegate(state, map, [
        { desk: task.desk, ask: task.request, reply: task.reply },
      ]);
    }
  }

  function schedule(state: Director, delta: number) {
    if (!state.arrived) {
      state.arrived = true;
      if (state.runs.some((run) => run.actors.includes("manager"))) return;
      state.runs.push({
        steps: arrivalSteps(script),
        index: 0,
        started: false,
        timer: 0,
        actors: ["manager", "assistant"],
      });
      return;
    }

    state.cooldown -= delta;
    const errandRuns = state.runs.filter((run) => run.errand).length;
    if (state.cooldown > 0 || errandRuns >= 2) return;

    const busy = new Set(state.runs.flatMap((run) => run.actors));
    if (state.focusKey) {
      busy.add("manager");
      busy.add("assistant");
    }
    const { errands } = script;
    for (let tries = 0; tries < errands.length; tries++) {
      const index = (state.nextErrand + tries) % errands.length;
      const errand = errands[index];
      const steps = errandSteps(errand);
      const actors = [...new Set(steps.flatMap(stepActors))];
      if (actors.some((id) => busy.has(id))) continue;
      state.runs.push({ ...newRun(steps, actors), errand: true });
      state.nextErrand = index + 1;
      state.cooldown = 3 + (index % 3) * 1.5;
      return;
    }
    state.cooldown = 1;
  }

  useFrame(({ camera, size }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1);
    const map = agents.current;
    const state = director.current;

    if (animate) {
      const key = focus ? `reception:${focus.task ?? ""}` : "";
      if (key !== state.focusKey) changeFocus(state, map, focus);
      for (const visits of visitQueue.current.splice(0)) {
        delegate(state, map, visits);
      }
      schedule(state, delta);
      state.runs = state.runs.filter((run) => !updateRun(run, map, delta));
    }

    for (const agent of map.values()) {
      turnToward(agent, delta);
      agent.phase +=
        delta *
        (agent.mode === "walking" ? 9 : agent.mode === "sitting" ? 6 : 3);

      const element = bubbles.current.get(agent.id);
      if (!element) continue;
      anchor
        .set(agent.x, agent.mode === "sitting" ? 1.75 : 1.9, agent.z)
        .project(camera);
      const x = ((anchor.x + 1) / 2) * size.width;
      const y = ((1 - anchor.y) / 2) * size.height;
      element.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -100%)`;
    }
  });

  return (
    <>
      {STAFF_DESKS.map((desk) => (
        <Person
          key={desk.id}
          id={desk.id}
          agents={agents}
          shirt={desk.color}
          look={LOOKS[desk.id]}
          onSelect={onSelect}
        />
      ))}
    </>
  );
}

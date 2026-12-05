import { RoundedBox } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import type { Group } from "three";

import type { AgentMap, Look } from "../agents";
import type { DeskId } from "../office-plan";

function Leg({
  side,
  thighRef,
  kneeRef,
  pants,
}: {
  side: 1 | -1;
  thighRef: RefObject<Group | null>;
  kneeRef: RefObject<Group | null>;
  pants: string;
}) {
  return (
    <group ref={thighRef} position={[0.09 * side, 0.52, 0]}>
      <mesh position={[0, -0.13, 0]} castShadow>
        <boxGeometry args={[0.13, 0.27, 0.15]} />
        <meshStandardMaterial color={pants} />
      </mesh>
      <group ref={kneeRef} position={[0, -0.26, 0]}>
        <mesh position={[0, -0.12, 0]} castShadow>
          <boxGeometry args={[0.12, 0.24, 0.14]} />
          <meshStandardMaterial color={pants} />
        </mesh>
        <mesh position={[0, -0.24, 0.03]} castShadow>
          <boxGeometry args={[0.13, 0.06, 0.2]} />
          <meshStandardMaterial color="#1f2937" />
        </mesh>
      </group>
    </group>
  );
}

function Arm({
  side,
  armRef,
  shirt,
  skin,
}: {
  side: 1 | -1;
  armRef: RefObject<Group | null>;
  shirt: string;
  skin: string;
}) {
  return (
    <group ref={armRef} position={[0.245 * side, 0.95, 0]}>
      <mesh position={[0, -0.2, 0]} castShadow>
        <boxGeometry args={[0.1, 0.42, 0.11]} />
        <meshStandardMaterial color={shirt} />
      </mesh>
      <mesh position={[0, -0.43, 0]} castShadow>
        <sphereGeometry args={[0.055, 8, 6]} />
        <meshStandardMaterial color={skin} />
      </mesh>
    </group>
  );
}

type PersonProps = {
  id: DeskId;
  agents: RefObject<AgentMap>;
  shirt: string;
  look: Look;
  onSelect: (id: DeskId) => void;
};

export function Person({ id, agents, shirt, look, onSelect }: PersonProps) {
  const root = useRef<Group>(null);
  const body = useRef<Group>(null);
  const head = useRef<Group>(null);
  const leftArm = useRef<Group>(null);
  const rightArm = useRef<Group>(null);
  const leftThigh = useRef<Group>(null);
  const leftKnee = useRef<Group>(null);
  const rightThigh = useRef<Group>(null);
  const rightKnee = useRef<Group>(null);

  useFrame(() => {
    const agent = agents.current.get(id);
    const parts = [
      root.current,
      body.current,
      head.current,
      leftArm.current,
      rightArm.current,
      leftThigh.current,
      leftKnee.current,
      rightThigh.current,
      rightKnee.current,
    ];
    if (!agent || parts.some((part) => !part)) return;
    const [r, b, h, la, ra, lt, lk, rt, rk] = parts as Group[];
    const t = agent.phase;

    r.position.set(agent.x, 0, agent.z);
    r.rotation.y = agent.yaw;

    if (agent.mode === "sitting") {
      b.position.y = 0.03;
      lt.rotation.x = rt.rotation.x = -Math.PI / 2;
      lk.rotation.x = rk.rotation.x = Math.PI / 2;
      if (agent.talking) {
        la.rotation.x = ra.rotation.x = -0.5;
        h.rotation.x = Math.sin(t * 4) * 0.08;
        h.rotation.y = 0;
      } else {
        la.rotation.x = -1.15 + Math.sin(t * 2.2) * 0.08;
        ra.rotation.x = -1.15 + Math.sin(t * 2.2 + Math.PI) * 0.08;
        h.rotation.x = 0.18 + Math.sin(t * 0.6) * 0.04;
        h.rotation.y = Math.sin(t * 0.25) * 0.2;
      }
      return;
    }

    lk.rotation.x = rk.rotation.x = 0;
    h.rotation.y = 0;

    if (agent.mode === "walking") {
      const swing = Math.sin(t);
      b.position.y = Math.abs(Math.cos(t)) * 0.035;
      lt.rotation.x = swing * 0.55;
      rt.rotation.x = -swing * 0.55;
      lk.rotation.x = Math.max(0, -swing) * 0.5;
      rk.rotation.x = Math.max(0, swing) * 0.5;
      la.rotation.x = -swing * 0.45;
      ra.rotation.x = swing * 0.45;
      h.rotation.x = 0;
      return;
    }

    b.position.y = 0;
    lt.rotation.x = rt.rotation.x = 0;
    la.rotation.x = 0.05;
    ra.rotation.x = agent.talking ? -0.7 + Math.sin(t * 3) * 0.25 : 0.05;
    h.rotation.x = agent.talking ? Math.sin(t * 4) * 0.08 : 0;
  });

  function handleClick(event: ThreeEvent<MouseEvent>) {
    event.stopPropagation();
    if (event.delta > 6) return;
    onSelect(id);
  }

  return (
    <group ref={root} onClick={handleClick}>
      <group ref={body}>
        <Leg
          side={1}
          thighRef={leftThigh}
          kneeRef={leftKnee}
          pants={look.pants}
        />
        <Leg
          side={-1}
          thighRef={rightThigh}
          kneeRef={rightKnee}
          pants={look.pants}
        />
        <RoundedBox
          args={[0.38, 0.46, 0.24]}
          radius={0.06}
          position={[0, 0.76, 0]}
          castShadow
        >
          <meshStandardMaterial color={shirt} />
        </RoundedBox>
        <Arm side={1} armRef={leftArm} shirt={shirt} skin={look.skin} />
        <Arm side={-1} armRef={rightArm} shirt={shirt} skin={look.skin} />
        <mesh position={[0, 1.02, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 0.08, 6]} />
          <meshStandardMaterial color={look.skin} />
        </mesh>
        <group ref={head} position={[0, 1.08, 0]}>
          <mesh position={[0, 0.13, 0]} castShadow>
            <icosahedronGeometry args={[0.19, 1]} />
            <meshStandardMaterial color={look.skin} flatShading />
          </mesh>
          <mesh position={[0, 0.23, -0.04]} scale={[1.02, 0.62, 1]} castShadow>
            <sphereGeometry args={[0.2, 10, 8]} />
            <meshStandardMaterial color={look.hair} flatShading />
          </mesh>
          {[-0.07, 0.07].map((x) => (
            <mesh key={x} position={[x, 0.14, 0.19]}>
              <boxGeometry args={[0.035, 0.045, 0.02]} />
              <meshStandardMaterial color="#1f2937" />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

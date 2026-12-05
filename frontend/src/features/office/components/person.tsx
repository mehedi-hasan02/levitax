import { RoundedBox } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import { Color, type Group } from "three";

import type { AgentMap, Look } from "../agents";
import type { DeskId } from "../office-plan";

const HIP = 0.92;
const SHOULDER = 1.43;
const SIT_DROP = -0.4;

function Leg({
  side,
  thighRef,
  kneeRef,
  pants,
  shoes,
}: {
  side: 1 | -1;
  thighRef: RefObject<Group | null>;
  kneeRef: RefObject<Group | null>;
  pants: string;
  shoes: string;
}) {
  return (
    <group ref={thighRef} position={[0.095 * side, HIP, 0]}>
      <mesh position={[0, -0.21, 0]} castShadow>
        <capsuleGeometry args={[0.072, 0.3, 6, 14]} />
        <meshStandardMaterial color={pants} roughness={0.85} />
      </mesh>
      <group ref={kneeRef} position={[0, -0.43, 0]}>
        <mesh position={[0, -0.2, 0]} castShadow>
          <capsuleGeometry args={[0.056, 0.31, 6, 14]} />
          <meshStandardMaterial color={pants} roughness={0.85} />
        </mesh>
        <RoundedBox
          args={[0.1, 0.07, 0.26]}
          radius={0.03}
          smoothness={3}
          position={[0, -0.455, 0.05]}
          castShadow
        >
          <meshStandardMaterial color={shoes} roughness={0.45} />
        </RoundedBox>
      </group>
    </group>
  );
}

function Arm({
  side,
  armRef,
  elbowRef,
  sleeve,
  skin,
}: {
  side: 1 | -1;
  armRef: RefObject<Group | null>;
  elbowRef: RefObject<Group | null>;
  sleeve: string;
  skin: string;
}) {
  return (
    <group ref={armRef} position={[0.205 * side, SHOULDER - HIP, 0]}>
      <mesh position={[0, -0.15, 0]} castShadow>
        <capsuleGeometry args={[0.047, 0.22, 6, 12]} />
        <meshStandardMaterial color={sleeve} roughness={0.85} />
      </mesh>
      <group ref={elbowRef} position={[0, -0.29, 0]}>
        <mesh position={[0, -0.12, 0]} castShadow>
          <capsuleGeometry args={[0.04, 0.2, 6, 12]} />
          <meshStandardMaterial color={sleeve} roughness={0.85} />
        </mesh>
        <mesh position={[0, -0.28, 0]} scale={[0.75, 1.15, 0.5]} castShadow>
          <sphereGeometry args={[0.045, 12, 10]} />
          <meshStandardMaterial color={skin} roughness={0.6} />
        </mesh>
      </group>
    </group>
  );
}

function Hair({ look }: { look: Look }) {
  const material = <meshStandardMaterial color={look.hair} roughness={0.75} />;
  return (
    <group>
      <mesh position={[0, 0.125, -0.008]} rotation-x={-0.45} castShadow>
        <sphereGeometry args={[0.114, 24, 16, 0, Math.PI * 2, 0, 1.75]} />
        {material}
      </mesh>
      {look.style === "long" && (
        <mesh position={[0, 0.02, -0.06]} scale={[1, 1, 0.55]} castShadow>
          <capsuleGeometry args={[0.1, 0.18, 6, 16]} />
          {material}
        </mesh>
      )}
      {look.style === "bun" && (
        <mesh position={[0, 0.2, -0.1]} castShadow>
          <sphereGeometry args={[0.055, 14, 12]} />
          {material}
        </mesh>
      )}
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
  const torso = useRef<Group>(null);
  const head = useRef<Group>(null);
  const leftArm = useRef<Group>(null);
  const leftElbow = useRef<Group>(null);
  const rightArm = useRef<Group>(null);
  const rightElbow = useRef<Group>(null);
  const leftThigh = useRef<Group>(null);
  const leftKnee = useRef<Group>(null);
  const rightThigh = useRef<Group>(null);
  const rightKnee = useRef<Group>(null);

  const top = useMemo(
    () =>
      `#${new Color(shirt).lerp(new Color("#e8ebef"), 0.45).getHexString()}`,
    [shirt],
  );
  const sleeve = look.jacket ?? top;

  useFrame(() => {
    const agent = agents.current.get(id);
    const parts = [
      root.current,
      body.current,
      torso.current,
      head.current,
      leftArm.current,
      leftElbow.current,
      rightArm.current,
      rightElbow.current,
      leftThigh.current,
      leftKnee.current,
      rightThigh.current,
      rightKnee.current,
    ];
    if (!agent || parts.some((part) => !part)) return;
    const [r, b, t0, h, la, le, ra, re, lt, lk, rt, rk] = parts as Group[];
    const t = agent.phase;

    r.position.set(agent.x, 0, agent.z);
    r.rotation.y = agent.yaw;

    if (agent.mode === "sitting") {
      b.position.y = SIT_DROP;
      lt.rotation.x = rt.rotation.x = -Math.PI / 2;
      lk.rotation.x = rk.rotation.x = Math.PI / 2;
      if (agent.talking) {
        t0.rotation.x = 0;
        la.rotation.x = -0.35;
        le.rotation.x = -1.1;
        ra.rotation.x = -0.6 + Math.sin(t * 3) * 0.2;
        re.rotation.x = -1.2;
        h.rotation.x = Math.sin(t * 4) * 0.06;
        h.rotation.y = 0;
      } else {
        t0.rotation.x = 0.1;
        la.rotation.x = -0.72 + Math.sin(t * 2.2) * 0.04;
        ra.rotation.x = -0.72 + Math.sin(t * 2.2 + Math.PI) * 0.04;
        le.rotation.x = re.rotation.x = -0.85;
        h.rotation.x = 0.12 + Math.sin(t * 0.6) * 0.03;
        h.rotation.y = Math.sin(t * 0.25) * 0.18;
      }
      return;
    }

    t0.rotation.x = 0;
    h.rotation.y = 0;

    if (agent.mode === "walking") {
      const swing = Math.sin(t);
      b.position.y = Math.abs(Math.cos(t)) * 0.025;
      lt.rotation.x = swing * 0.5;
      rt.rotation.x = -swing * 0.5;
      lk.rotation.x = Math.max(0, -swing) * 0.7 + 0.05;
      rk.rotation.x = Math.max(0, swing) * 0.7 + 0.05;
      la.rotation.x = -swing * 0.4;
      ra.rotation.x = swing * 0.4;
      le.rotation.x = -0.25 - Math.max(0, swing) * 0.2;
      re.rotation.x = -0.25 - Math.max(0, -swing) * 0.2;
      h.rotation.x = 0;
      return;
    }

    b.position.y = 0;
    lt.rotation.x = rt.rotation.x = 0;
    lk.rotation.x = rk.rotation.x = 0;
    la.rotation.x = 0.04;
    le.rotation.x = -0.1;
    if (agent.talking) {
      ra.rotation.x = -0.45 + Math.sin(t * 3) * 0.2;
      re.rotation.x = -1.1 + Math.sin(t * 3 + 1) * 0.15;
      h.rotation.x = Math.sin(t * 4) * 0.06;
    } else {
      ra.rotation.x = 0.04;
      re.rotation.x = -0.1;
      h.rotation.x = Math.sin(t * 0.8) * 0.02;
    }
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
          shoes={look.shoes}
        />
        <Leg
          side={-1}
          thighRef={rightThigh}
          kneeRef={rightKnee}
          pants={look.pants}
          shoes={look.shoes}
        />
        <mesh position={[0, HIP + 0.02, 0]} scale={[1, 0.62, 0.72]} castShadow>
          <capsuleGeometry args={[0.13, 0.1, 6, 16]} />
          <meshStandardMaterial color={look.pants} roughness={0.85} />
        </mesh>

        <group ref={torso} position={[0, HIP, 0]}>
          <mesh position={[0, 0.3, 0]} scale={[1, 1, 0.66]} castShadow>
            <capsuleGeometry args={[0.15, 0.3, 8, 20]} />
            <meshStandardMaterial color={top} roughness={0.85} />
          </mesh>
          <mesh
            position={[0, SHOULDER - HIP - 0.02, 0]}
            rotation-z={Math.PI / 2}
            scale={[1, 1, 0.8]}
            castShadow
          >
            <capsuleGeometry args={[0.07, 0.27, 6, 14]} />
            <meshStandardMaterial color={sleeve} roughness={0.85} />
          </mesh>
          {look.jacket && (
            <>
              <mesh position={[0, 0.3, 0]} scale={[1.05, 1.01, 0.7]} castShadow>
                <capsuleGeometry args={[0.15, 0.3, 8, 20]} />
                <meshStandardMaterial color={look.jacket} roughness={0.8} />
              </mesh>
              <mesh position={[0, 0.43, 0.104]} rotation-x={-0.12}>
                <boxGeometry args={[0.08, 0.26, 0.01]} />
                <meshStandardMaterial color={top} roughness={0.8} />
              </mesh>
            </>
          )}
          <mesh position={[0, 0.6, 0.02]} rotation-x={0.25}>
            <torusGeometry args={[0.06, 0.018, 8, 20, Math.PI]} />
            <meshStandardMaterial color={top} roughness={0.8} />
          </mesh>
          <Arm
            side={1}
            armRef={leftArm}
            elbowRef={leftElbow}
            sleeve={sleeve}
            skin={look.skin}
          />
          <Arm
            side={-1}
            armRef={rightArm}
            elbowRef={rightElbow}
            sleeve={sleeve}
            skin={look.skin}
          />

          <mesh position={[0, 0.66, 0]} castShadow>
            <cylinderGeometry args={[0.042, 0.048, 0.1, 14]} />
            <meshStandardMaterial color={look.skin} roughness={0.6} />
          </mesh>
          <group ref={head} position={[0, 0.69, 0]}>
            <mesh position={[0, 0.11, 0]} scale={[0.9, 1.08, 0.98]} castShadow>
              <sphereGeometry args={[0.105, 28, 20]} />
              <meshStandardMaterial color={look.skin} roughness={0.55} />
            </mesh>
            {[-1, 1].map((side) => (
              <mesh
                key={side}
                position={[0.094 * side, 0.105, -0.005]}
                scale={[0.4, 1, 0.7]}
              >
                <sphereGeometry args={[0.03, 10, 8]} />
                <meshStandardMaterial color={look.skin} roughness={0.6} />
              </mesh>
            ))}
            {[-1, 1].map((side) => (
              <group key={side} position={[0.034 * side, 0.125, 0.092]}>
                <mesh scale={[1, 0.8, 0.5]}>
                  <sphereGeometry args={[0.014, 10, 8]} />
                  <meshStandardMaterial color="#fafafa" roughness={0.3} />
                </mesh>
                <mesh position={[0, 0, 0.006]}>
                  <sphereGeometry args={[0.0085, 10, 8]} />
                  <meshStandardMaterial color="#1c1410" roughness={0.2} />
                </mesh>
                <mesh position={[0, 0.026, 0.004]} rotation-z={0.08 * side}>
                  <boxGeometry args={[0.032, 0.006, 0.006]} />
                  <meshStandardMaterial color={look.hair} />
                </mesh>
              </group>
            ))}
            <mesh
              position={[0, 0.095, 0.1]}
              rotation-x={0.3}
              scale={[0.8, 1, 0.9]}
            >
              <coneGeometry args={[0.016, 0.04, 10]} />
              <meshStandardMaterial color={look.skin} roughness={0.55} />
            </mesh>
            <mesh position={[0, 0.058, 0.094]}>
              <boxGeometry args={[0.034, 0.005, 0.005]} />
              <meshStandardMaterial color="#8a4b3c" roughness={0.6} />
            </mesh>
            {look.glasses && (
              <group position={[0, 0.125, 0.104]}>
                {[-1, 1].map((side) => (
                  <mesh key={side} position={[0.034 * side, 0, 0]}>
                    <torusGeometry args={[0.02, 0.003, 6, 18]} />
                    <meshStandardMaterial color="#1f2937" metalness={0.5} />
                  </mesh>
                ))}
                <mesh>
                  <boxGeometry args={[0.03, 0.003, 0.003]} />
                  <meshStandardMaterial color="#1f2937" />
                </mesh>
              </group>
            )}
            <Hair look={look} />
          </group>
        </group>
      </group>
    </group>
  );
}

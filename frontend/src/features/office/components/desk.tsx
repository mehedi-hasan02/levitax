import { RoundedBox, useCursor } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import type { Dispatch, SetStateAction } from "react";

import type { DeskId, StaffDesk } from "../office-plan";

const WOOD = "#c99a6b";
const DARK = "#334155";

function Chair({ color }: { color: string }) {
  return (
    <group position={[0, 0, 0.8]}>
      <RoundedBox
        args={[0.55, 0.1, 0.55]}
        radius={0.04}
        position={[0, 0.48, 0]}
        castShadow
      >
        <meshStandardMaterial color={color} roughness={0.6} />
      </RoundedBox>
      <RoundedBox
        args={[0.55, 0.55, 0.1]}
        radius={0.04}
        position={[0, 0.8, 0.25]}
        castShadow
      >
        <meshStandardMaterial color={color} roughness={0.6} />
      </RoundedBox>
      <mesh position={[0, 0.24, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.04, 0.44, 6]} />
        <meshStandardMaterial color={DARK} />
      </mesh>
      <mesh position={[0, 0.03, 0]} castShadow>
        <cylinderGeometry args={[0.28, 0.28, 0.05, 5]} />
        <meshStandardMaterial color={DARK} />
      </mesh>
    </group>
  );
}

function Monitor({ color }: { color: string }) {
  return (
    <group position={[0, 0.8, -0.22]}>
      <mesh position={[0, 0.02, 0]} castShadow>
        <boxGeometry args={[0.26, 0.03, 0.16]} />
        <meshStandardMaterial color={DARK} />
      </mesh>
      <mesh position={[0, 0.15, 0]} castShadow>
        <boxGeometry args={[0.05, 0.25, 0.05]} />
        <meshStandardMaterial color={DARK} />
      </mesh>
      <RoundedBox
        args={[0.82, 0.5, 0.05]}
        radius={0.02}
        position={[0, 0.42, 0]}
        castShadow
      >
        <meshStandardMaterial color={DARK} />
      </RoundedBox>
      <mesh position={[0, 0.42, 0.027]}>
        <planeGeometry args={[0.74, 0.42]} />
        <meshStandardMaterial
          color="#0f172a"
          emissive={color}
          emissiveIntensity={0.45}
        />
      </mesh>
    </group>
  );
}

type DeskProps = {
  desk: StaffDesk;
  hovered: boolean;
  selected: boolean;
  onHover: Dispatch<SetStateAction<DeskId | null>>;
  onSelect: (id: DeskId) => void;
};

export function Desk({
  desk,
  hovered,
  selected,
  onHover,
  onSelect,
}: DeskProps) {
  useCursor(hovered);

  function handleOver(event: ThreeEvent<PointerEvent>) {
    event.stopPropagation();
    onHover(desk.id);
  }

  function handleClick(event: ThreeEvent<MouseEvent>) {
    event.stopPropagation();
    if (event.delta > 6) return;
    onSelect(desk.id);
  }

  function handleOut() {
    onHover((current) => (current === desk.id ? null : current));
  }

  return (
    <group
      position={desk.position}
      rotation={[0, desk.rotation, 0]}
      onPointerOver={handleOver}
      onPointerOut={handleOut}
      onClick={handleClick}
    >
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.012, 0.35]} receiveShadow>
        <circleGeometry args={[1.45, 6]} />
        <meshStandardMaterial
          color={desk.color}
          transparent
          opacity={selected ? 0.7 : hovered ? 0.5 : 0.18}
        />
      </mesh>

      <RoundedBox
        args={[1.7, 0.08, 0.85]}
        radius={0.03}
        position={[0, 0.76, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={WOOD} roughness={0.7} />
      </RoundedBox>
      {[
        [-0.75, -0.35],
        [0.75, -0.35],
        [-0.75, 0.35],
        [0.75, 0.35],
      ].map(([x, z]) => (
        <mesh key={`${x}:${z}`} position={[x, 0.36, z]} castShadow>
          <boxGeometry args={[0.07, 0.72, 0.07]} />
          <meshStandardMaterial color={WOOD} roughness={0.8} />
        </mesh>
      ))}

      <Monitor color={desk.color} />
      <mesh position={[0, 0.81, 0.12]} castShadow>
        <boxGeometry args={[0.5, 0.02, 0.16]} />
        <meshStandardMaterial color="#e2e8f0" />
      </mesh>
      <mesh position={[0.6, 0.86, 0.1]} castShadow>
        <cylinderGeometry args={[0.05, 0.045, 0.12, 8]} />
        <meshStandardMaterial color={desk.color} />
      </mesh>

      <Chair color={desk.color} />
    </group>
  );
}

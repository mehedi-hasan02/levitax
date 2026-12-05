import { RoundedBox } from "@react-three/drei";

import type { Vec3 } from "../office-plan";

function Plant({ position, size = 1 }: { position: Vec3; size?: number }) {
  return (
    <group position={position} scale={size}>
      <mesh position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.28, 0.22, 0.5, 7]} />
        <meshStandardMaterial color="#e07a5f" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.85, 0]} castShadow>
        <icosahedronGeometry args={[0.5, 0]} />
        <meshStandardMaterial color="#4f9d69" flatShading />
      </mesh>
      <mesh position={[0.18, 1.25, 0.05]} castShadow>
        <icosahedronGeometry args={[0.32, 0]} />
        <meshStandardMaterial color="#5fb87a" flatShading />
      </mesh>
    </group>
  );
}

const BOOK_COLORS = ["#ef4444", "#3b82f6", "#f59e0b", "#10b981", "#8b5cf6"];

function Bookshelf({ position }: { position: Vec3 }) {
  const shelves = [0.45, 1.05, 1.65];
  return (
    <group position={position} rotation-y={Math.PI / 2}>
      <mesh position={[0, 1.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[3, 2.2, 0.42]} />
        <meshStandardMaterial color="#a47148" roughness={0.8} />
      </mesh>
      {shelves.map((y, row) =>
        Array.from({ length: 12 }, (_, i) => {
          const height = 0.36 + ((i * 7 + row * 3) % 5) * 0.03;
          return (
            <mesh
              key={`${row}:${i}`}
              position={[-1.3 + i * 0.22, y + height / 2 - 0.12, 0.12]}
              castShadow
            >
              <boxGeometry args={[0.16, height, 0.3]} />
              <meshStandardMaterial
                color={BOOK_COLORS[(i + row * 2) % BOOK_COLORS.length]}
              />
            </mesh>
          );
        }),
      )}
    </group>
  );
}

function WaterCooler({ position }: { position: Vec3 }) {
  return (
    <group position={position}>
      <RoundedBox
        args={[0.5, 1, 0.5]}
        radius={0.05}
        position={[0, 0.5, 0]}
        castShadow
      >
        <meshStandardMaterial color="#f8fafc" />
      </RoundedBox>
      <mesh position={[0, 1.3, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.2, 0.6, 12]} />
        <meshStandardMaterial
          color="#7dd3fc"
          transparent
          opacity={0.75}
          roughness={0.1}
        />
      </mesh>
    </group>
  );
}

function MeetingTable({ position }: { position: Vec3 }) {
  const seats = [0, 1, 2, 3, 4, 5].map((i) => (i / 6) * Math.PI * 2);
  return (
    <group position={position}>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.006, 0]} receiveShadow>
        <circleGeometry args={[2.2, 8]} />
        <meshStandardMaterial color="#d9c2e9" />
      </mesh>
      <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.1, 1.1, 0.08, 10]} />
        <meshStandardMaterial color="#c99a6b" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.37, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.3, 0.72, 8]} />
        <meshStandardMaterial color="#8b6a4f" />
      </mesh>
      {seats.map((angle) => (
        <group
          key={angle}
          position={[Math.sin(angle) * 1.55, 0, Math.cos(angle) * 1.55]}
          rotation-y={angle}
        >
          <RoundedBox
            args={[0.5, 0.45, 0.5]}
            radius={0.08}
            position={[0, 0.23, 0]}
            castShadow
          >
            <meshStandardMaterial color="#f1e4c8" />
          </RoundedBox>
        </group>
      ))}
    </group>
  );
}

export function OfficeProps() {
  return (
    <group>
      <Bookshelf position={[-8.72, 0, -0.7]} />
      <MeetingTable position={[1.6, 0, 0.6]} />
      <WaterCooler position={[-8.3, 0, -6.3]} />
      <Plant position={[8.3, 0, -6.3]} size={1.2} />
      <Plant position={[-8.3, 0, 2.3]} />
      <Plant position={[8.3, 0, 6.2]} size={1.1} />
      <Plant position={[-1.6, 0, 6.2]} size={0.9} />
    </group>
  );
}

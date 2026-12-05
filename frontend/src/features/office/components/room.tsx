import { RoundedBox } from "@react-three/drei";

export const ROOM = { width: 18, depth: 14, height: 3.2 };

const WALL = "#f5efe6";
const TRIM = "#d6c4a8";
const halfW = ROOM.width / 2;
const halfD = ROOM.depth / 2;

function Floor() {
  const planks = Array.from({ length: ROOM.depth }, (_, i) => i);
  return (
    <group>
      <mesh position={[0, -0.15, 0]} receiveShadow>
        <boxGeometry args={[ROOM.width, 0.3, ROOM.depth]} />
        <meshStandardMaterial color="#e7d3b3" roughness={0.9} />
      </mesh>
      {planks.map((i) => (
        <mesh
          key={i}
          rotation-x={-Math.PI / 2}
          position={[0, 0.002, -halfD + i + 0.5]}
          receiveShadow
        >
          <planeGeometry args={[ROOM.width, 0.96]} />
          <meshStandardMaterial
            color={i % 2 === 0 ? "#ead8ba" : "#e3cfae"}
            roughness={0.9}
          />
        </mesh>
      ))}
    </group>
  );
}

function Window({ x }: { x: number }) {
  return (
    <group position={[x, 1.75, -halfD + 0.02]}>
      <mesh>
        <boxGeometry args={[2.2, 1.5, 0.08]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0, 0, 0.045]}>
        <planeGeometry args={[2, 1.3]} />
        <meshStandardMaterial
          color="#bfe3f5"
          emissive="#d7f0ff"
          emissiveIntensity={0.6}
        />
      </mesh>
      <mesh position={[0, 0, 0.06]}>
        <boxGeometry args={[0.06, 1.3, 0.02]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0, -0.8, 0.12]} castShadow>
        <boxGeometry args={[2.4, 0.08, 0.25]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
    </group>
  );
}

function Door() {
  return (
    <group position={[-halfW + 0.03, 0, 4]}>
      <mesh position={[0, 1.15, 0]}>
        <boxGeometry args={[0.1, 2.3, 1.4]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0.06, 1.1, 0]} castShadow>
        <boxGeometry args={[0.05, 2.15, 1.2]} />
        <meshStandardMaterial color="#9a6b45" roughness={0.7} />
      </mesh>
      <mesh position={[0.11, 1.05, 0.45]}>
        <sphereGeometry args={[0.05, 8, 8]} />
        <meshStandardMaterial color="#facc15" metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0.9, 0.006, 0]}>
        <planeGeometry args={[1.4, 1.6]} />
        <meshStandardMaterial color="#94a3b8" />
      </mesh>
    </group>
  );
}

function Whiteboard() {
  return (
    <group position={[0, 1.55, -halfD + 0.03]}>
      <RoundedBox args={[2.4, 1.3, 0.06]} radius={0.02}>
        <meshStandardMaterial color="#cbd5e1" />
      </RoundedBox>
      <mesh position={[0, 0, 0.035]}>
        <planeGeometry args={[2.25, 1.15]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      {[0.3, 0.1, -0.1, -0.3].map((y, i) => (
        <mesh key={y} position={[-0.25 + i * 0.05, y, 0.04]}>
          <planeGeometry args={[1.4 - i * 0.2, 0.05]} />
          <meshStandardMaterial
            color={["#3b82f6", "#10b981", "#ef4444", "#8b5cf6"][i]}
          />
        </mesh>
      ))}
    </group>
  );
}

function Clock() {
  return (
    <group position={[0, 2.75, -halfD + 0.05]} rotation-x={Math.PI / 2}>
      <mesh>
        <cylinderGeometry args={[0.3, 0.3, 0.05, 16]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.26, 0.26, 0.02, 16]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0, 0.045, -0.08]}>
        <boxGeometry args={[0.02, 0.01, 0.16]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      <mesh position={[0.06, 0.045, 0]}>
        <boxGeometry args={[0.12, 0.01, 0.02]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
    </group>
  );
}

export function Room() {
  return (
    <group>
      <Floor />
      <mesh position={[0, ROOM.height / 2, -halfD - 0.1]} receiveShadow>
        <boxGeometry args={[ROOM.width + 0.4, ROOM.height, 0.2]} />
        <meshStandardMaterial color={WALL} />
      </mesh>
      <mesh position={[-halfW - 0.1, ROOM.height / 2, 0]} receiveShadow>
        <boxGeometry args={[0.2, ROOM.height, ROOM.depth]} />
        <meshStandardMaterial color={WALL} />
      </mesh>
      <mesh position={[0, 0.08, -halfD + 0.02]}>
        <boxGeometry args={[ROOM.width, 0.16, 0.04]} />
        <meshStandardMaterial color={TRIM} />
      </mesh>
      <mesh position={[-halfW + 0.02, 0.08, 0]}>
        <boxGeometry args={[0.04, 0.16, ROOM.depth]} />
        <meshStandardMaterial color={TRIM} />
      </mesh>
      {[-4.5, 4.5].map((x) => (
        <Window key={x} x={x} />
      ))}
      <Door />
      <Whiteboard />
      <Clock />
    </group>
  );
}

import { RoundedBox } from "@react-three/drei";
import { useLayoutEffect, useMemo, useRef } from "react";
import {
  Color,
  DoubleSide,
  LatheGeometry,
  Object3D,
  Shape,
  ShapeGeometry,
  Vector2,
  type InstancedMesh,
} from "three";

import type { Vec3 } from "../office-plan";
import { carpetTexture } from "../textures";
import { OfficeChair } from "./desk";

const OAK = "#cfae84";
const METAL = "#3a3f46";
const CHROME = "#b9bec4";

function seeded(seed: number) {
  let value = seed * 9301 + 49297;
  return () => {
    value = (value * 9301 + 49297) % 233280;
    return value / 233280;
  };
}

function potGeometry(radius: number, height: number) {
  const points = [
    new Vector2(0, 0),
    new Vector2(radius * 0.72, 0),
    new Vector2(radius * 0.9, height * 0.5),
    new Vector2(radius, height),
    new Vector2(radius * 0.92, height),
    new Vector2(0, height * 0.94),
  ];
  return new LatheGeometry(points, 32);
}

function leafGeometry(length: number, width: number) {
  const shape = new Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(width, length * 0.35, 0, length);
  shape.quadraticCurveTo(-width, length * 0.35, 0, 0);
  return new ShapeGeometry(shape, 6);
}

type PlantKind = "ficus" | "snake";

function Plant({
  position,
  kind = "ficus",
  height = 1.4,
  pot = "#ebe7df",
  seed = 1,
  potless = false,
}: {
  position: Vec3;
  kind?: PlantKind;
  height?: number;
  pot?: string;
  seed?: number;
  potless?: boolean;
}) {
  const leaves = useRef<InstancedMesh>(null);
  const count = kind === "ficus" ? 90 : 14;
  const potShape = useMemo(() => potGeometry(0.22, 0.38), []);
  const leafShape = useMemo(
    () =>
      kind === "ficus"
        ? leafGeometry(0.16, 0.07)
        : leafGeometry(height * 0.75, 0.05),
    [kind, height],
  );

  useLayoutEffect(() => {
    const mesh = leaves.current;
    if (!mesh) return;
    const random = seeded(seed);
    const dummy = new Object3D();
    for (let i = 0; i < count; i++) {
      if (kind === "ficus") {
        const t = random();
        const angle = random() * Math.PI * 2;
        const radius = 0.08 + Math.sin(t * Math.PI) * 0.32 * random();
        dummy.position.set(
          Math.cos(angle) * radius,
          0.55 + t * (height - 0.6),
          Math.sin(angle) * radius,
        );
        dummy.rotation.set(
          -0.6 - random() * 1.2,
          angle + Math.PI / 2,
          (random() - 0.5) * 0.8,
        );
      } else {
        const angle = (i / count) * Math.PI * 2 + random() * 0.4;
        dummy.position.set(
          Math.cos(angle) * 0.06,
          0.36,
          Math.sin(angle) * 0.06,
        );
        dummy.rotation.set(
          (random() - 0.5) * 0.35,
          angle,
          (random() - 0.5) * 0.35,
        );
      }
      const scale = 0.75 + random() * 0.5;
      dummy.scale.set(scale, scale, scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [count, height, kind, seed]);

  return (
    <group position={position}>
      {!potless && (
        <>
          <mesh geometry={potShape} castShadow receiveShadow>
            <meshStandardMaterial color={pot} roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.355, 0]} rotation-x={-Math.PI / 2}>
            <circleGeometry args={[0.2, 24]} />
            <meshStandardMaterial color="#3b2a1e" roughness={1} />
          </mesh>
        </>
      )}
      {kind === "ficus" && (
        <mesh position={[0, 0.36 + (height - 0.36) / 2, 0]} castShadow>
          <cylinderGeometry args={[0.015, 0.025, height - 0.36, 6]} />
          <meshStandardMaterial color="#5b4636" roughness={0.9} />
        </mesh>
      )}
      <instancedMesh
        ref={leaves}
        args={[leafShape, undefined, count]}
        castShadow
      >
        <meshStandardMaterial
          color={kind === "ficus" ? "#3f6e3a" : "#3c6b45"}
          roughness={0.6}
          side={DoubleSide}
        />
      </instancedMesh>
    </group>
  );
}

const BOOK_COLORS = [
  "#7c2d12",
  "#1e3a5f",
  "#365314",
  "#78350f",
  "#334155",
  "#9f1239",
  "#e7e5e4",
  "#0f766e",
  "#a16207",
];

const SHELVES = [0.06, 0.6, 1.14, 1.68];
const width = 3;
const height = 2.2;
const depth = 0.38;

function Bookshelf({ position }: { position: Vec3 }) {
  const spines = useRef<InstancedMesh>(null);
  const books = useMemo(() => {
    const random = seeded(5);
    const result: {
      x: number;
      y: number;
      w: number;
      h: number;
      tilt: number;
      color: string;
    }[] = [];
    for (const y of SHELVES) {
      let x = -width / 2 + 0.06;
      while (x < width / 2 - 0.1) {
        if (random() > 0.88) {
          x += 0.15 + random() * 0.2;
          continue;
        }
        const w = 0.03 + random() * 0.04;
        const h = 0.26 + random() * 0.16;
        result.push({
          x: x + w / 2,
          y: y + 0.02,
          w,
          h,
          tilt: random() > 0.94 ? 0.25 : 0,
          color: BOOK_COLORS[Math.floor(random() * BOOK_COLORS.length)],
        });
        x += w + 0.004;
      }
    }
    return result;
  }, []);

  useLayoutEffect(() => {
    const mesh = spines.current;
    if (!mesh) return;
    const dummy = new Object3D();
    const color = new Color();
    books.forEach((book, i) => {
      dummy.position.set(book.x, book.y + book.h / 2, 0.02);
      dummy.rotation.set(0, 0, book.tilt);
      dummy.scale.set(book.w, book.h, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, color.set(book.color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [books]);

  return (
    <group position={position} rotation-y={Math.PI / 2}>
      <mesh position={[0, height / 2, -depth / 2 + 0.01]} receiveShadow>
        <boxGeometry args={[width, height, 0.02]} />
        <meshStandardMaterial color="#e9e3d8" roughness={0.8} />
      </mesh>
      {[-width / 2, width / 2].map((x) => (
        <mesh key={x} position={[x, height / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.03, height, depth]} />
          <meshStandardMaterial color={OAK} roughness={0.5} />
        </mesh>
      ))}
      {[...SHELVES, height - 0.015].map((y) => (
        <mesh key={y} position={[0, y, 0]} castShadow receiveShadow>
          <boxGeometry args={[width, 0.03, depth]} />
          <meshStandardMaterial color={OAK} roughness={0.5} />
        </mesh>
      ))}
      <instancedMesh
        ref={spines}
        args={[undefined, undefined, books.length]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[1, 1, 0.24]} />
        <meshStandardMaterial roughness={0.75} />
      </instancedMesh>
    </group>
  );
}

function WaterCooler({ position }: { position: Vec3 }) {
  const bottle = useMemo(
    () =>
      new LatheGeometry(
        [
          new Vector2(0, 0),
          new Vector2(0.03, 0),
          new Vector2(0.03, 0.05),
          new Vector2(0.14, 0.12),
          new Vector2(0.15, 0.2),
          new Vector2(0.15, 0.42),
          new Vector2(0.13, 0.46),
          new Vector2(0, 0.47),
        ],
        32,
      ),
    [],
  );
  return (
    <group position={position} rotation-y={-Math.PI / 2}>
      <RoundedBox
        args={[0.32, 0.95, 0.32]}
        radius={0.02}
        position={[0, 0.475, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#f4f4f2" roughness={0.4} />
      </RoundedBox>
      <mesh position={[0, 0.75, 0.161]}>
        <planeGeometry args={[0.24, 0.16]} />
        <meshStandardMaterial color="#d4d4d0" roughness={0.6} />
      </mesh>
      {[
        [-0.05, "#2563eb"],
        [0.05, "#dc2626"],
      ].map(([x, color]) => (
        <mesh
          key={x as number}
          position={[x as number, 0.73, 0.175]}
          castShadow
        >
          <boxGeometry args={[0.03, 0.04, 0.03]} />
          <meshStandardMaterial color={color as string} roughness={0.4} />
        </mesh>
      ))}
      <mesh
        geometry={bottle}
        position={[0, 1.42, 0]}
        rotation-x={Math.PI}
        castShadow
      >
        <meshStandardMaterial
          color="#7cc4ec"
          transparent
          opacity={0.55}
          roughness={0.05}
          metalness={0.1}
        />
      </mesh>
    </group>
  );
}

function MeetingTable({ position }: { position: Vec3 }) {
  const seats = [0, 1, 2, 3, 4, 5].map((i) => (i / 6) * Math.PI * 2 + 0.3);
  return (
    <group position={position}>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.003, 0]} receiveShadow>
        <circleGeometry args={[2.25, 64]} />
        <meshStandardMaterial
          map={carpetTexture("#8a9097", [4, 4])}
          roughness={1}
        />
      </mesh>
      <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1, 1, 0.035, 64]} />
        <meshStandardMaterial color="#f3f1ec" roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.38, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.06, 0.72, 16]} />
        <meshStandardMaterial color={METAL} metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.015, 0]} castShadow>
        <cylinderGeometry args={[0.42, 0.45, 0.03, 32]} />
        <meshStandardMaterial color={METAL} metalness={0.6} roughness={0.4} />
      </mesh>
      {seats.map((angle) => (
        <group
          key={angle}
          position={[Math.sin(angle) * 1.32, 0, Math.cos(angle) * 1.32]}
          rotation-y={angle}
        >
          <OfficeChair arms={false} />
        </group>
      ))}
      <mesh position={[0.3, 0.76, -0.2]} rotation-y={0.4} castShadow>
        <boxGeometry args={[0.33, 0.012, 0.23]} />
        <meshStandardMaterial color="#9ca3af" metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh position={[-0.35, 0.8, 0.25]} castShadow>
        <cylinderGeometry args={[0.035, 0.035, 0.12, 16]} />
        <meshStandardMaterial
          color="#bfdbfe"
          transparent
          opacity={0.6}
          roughness={0.05}
        />
      </mesh>
    </group>
  );
}

function Armchair({
  position,
  rotation,
}: {
  position: Vec3;
  rotation: number;
}) {
  const fabric = "#5f7f7a";
  return (
    <group position={position} rotation-y={rotation}>
      {[
        [-0.3, -0.3],
        [0.3, -0.3],
        [-0.3, 0.3],
        [0.3, 0.3],
      ].map(([x, z]) => (
        <mesh key={`${x}:${z}`} position={[x, 0.07, z]} castShadow>
          <cylinderGeometry args={[0.018, 0.012, 0.14, 8]} />
          <meshStandardMaterial color="#4a3426" roughness={0.6} />
        </mesh>
      ))}
      <RoundedBox
        args={[0.78, 0.2, 0.76]}
        radius={0.06}
        position={[0, 0.24, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={fabric} roughness={0.95} />
      </RoundedBox>
      <RoundedBox
        args={[0.6, 0.12, 0.6]}
        radius={0.05}
        position={[0, 0.39, 0.04]}
        castShadow
      >
        <meshStandardMaterial color={fabric} roughness={0.95} />
      </RoundedBox>
      <RoundedBox
        args={[0.78, 0.5, 0.16]}
        radius={0.06}
        position={[0, 0.58, -0.3]}
        castShadow
      >
        <meshStandardMaterial color={fabric} roughness={0.95} />
      </RoundedBox>
      {[-0.33, 0.33].map((x) => (
        <RoundedBox
          key={x}
          args={[0.12, 0.26, 0.7]}
          radius={0.05}
          position={[x, 0.46, 0]}
          castShadow
        >
          <meshStandardMaterial color={fabric} roughness={0.95} />
        </RoundedBox>
      ))}
    </group>
  );
}

function Lounge({ position }: { position: Vec3 }) {
  return (
    <group position={position}>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.004, 0]} receiveShadow>
        <planeGeometry args={[3.4, 2.2]} />
        <meshStandardMaterial
          map={carpetTexture("#c9bba4", [3, 2])}
          roughness={1}
        />
      </mesh>
      <Armchair position={[-1.05, 0, 0]} rotation={Math.PI / 2} />
      <Armchair position={[1.05, 0, 0]} rotation={-Math.PI / 2} />
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.4, 0.4, 0.03, 48]} />
        <meshStandardMaterial color={OAK} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.21, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.12, 0.4, 16]} />
        <meshStandardMaterial color={METAL} metalness={0.6} roughness={0.4} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          position={[0.1, 0.44 + i * 0.012, -0.05]}
          rotation-y={i * 0.15}
          castShadow
        >
          <boxGeometry args={[0.24, 0.011, 0.31]} />
          <meshStandardMaterial
            color={["#1e3a5f", "#f5f5f4", "#9f1239"][i]}
            roughness={0.7}
          />
        </mesh>
      ))}
    </group>
  );
}

function FilingCabinets({ position }: { position: Vec3 }) {
  return (
    <group position={position} rotation-y={-Math.PI / 2}>
      {[-0.46, 0, 0.46].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <RoundedBox
            args={[0.44, 1.32, 0.6]}
            radius={0.01}
            position={[0, 0.66, 0]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              color="#c7ccd1"
              metalness={0.35}
              roughness={0.45}
            />
          </RoundedBox>
          {[0.22, 0.54, 0.86, 1.18].map((y) => (
            <group key={y}>
              <mesh position={[0, y - 0.15, 0.301]}>
                <boxGeometry args={[0.42, 0.004, 0.002]} />
                <meshStandardMaterial color="#9aa1a8" />
              </mesh>
              <mesh position={[0, y, 0.31]}>
                <boxGeometry args={[0.12, 0.02, 0.02]} />
                <meshStandardMaterial
                  color={CHROME}
                  metalness={0.9}
                  roughness={0.3}
                />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}

function Printer({ position }: { position: Vec3 }) {
  return (
    <group position={position} rotation-y={-Math.PI / 2}>
      <RoundedBox
        args={[0.6, 0.85, 0.55]}
        radius={0.02}
        position={[0, 0.425, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#e5e7eb" roughness={0.5} />
      </RoundedBox>
      <RoundedBox
        args={[0.6, 0.18, 0.55]}
        radius={0.02}
        position={[0, 0.94, 0]}
        castShadow
      >
        <meshStandardMaterial color="#f3f4f6" roughness={0.45} />
      </RoundedBox>
      <mesh position={[0.15, 1.035, 0.15]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[0.18, 0.1]} />
        <meshBasicMaterial color="#38bdf8" toneMapped={false} />
      </mesh>
      <mesh position={[-0.05, 0.87, 0.2]} castShadow>
        <boxGeometry args={[0.3, 0.01, 0.2]} />
        <meshStandardMaterial color="#fafafa" />
      </mesh>
    </group>
  );
}

function CoatStand({ position }: { position: Vec3 }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.9, 0]} castShadow>
        <cylinderGeometry args={[0.018, 0.022, 1.8, 10]} />
        <meshStandardMaterial color="#2b2b2b" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.015, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.22, 0.03, 24]} />
        <meshStandardMaterial color="#2b2b2b" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0.07, 1.35, 0.02]} castShadow>
        <capsuleGeometry args={[0.11, 0.55, 6, 12]} />
        <meshStandardMaterial color="#3f4a5a" roughness={0.9} />
      </mesh>
    </group>
  );
}

function Planter({ position }: { position: Vec3 }) {
  const clumps = [-1.2, -0.6, 0, 0.6, 1.2];
  return (
    <group position={position}>
      <RoundedBox
        args={[2.9, 0.34, 0.36]}
        radius={0.02}
        position={[0, 0.17, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#3d3a36" roughness={0.6} />
      </RoundedBox>
      <mesh position={[0, 0.345, 0]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[2.82, 0.3]} />
        <meshStandardMaterial color="#3b2a1e" roughness={1} />
      </mesh>
      {clumps.map((x, i) => (
        <Plant
          key={x}
          position={[x, -0.02, 0]}
          kind="snake"
          height={0.6 + (i % 2) * 0.15}
          seed={20 + i}
          potless
        />
      ))}
    </group>
  );
}

export function OfficeProps() {
  return (
    <group>
      <Bookshelf position={[-8.8, 0, -0.7]} />
      <MeetingTable position={[1.6, 0, 0.6]} />
      <WaterCooler position={[8.5, 0, -6.5]} />
      <Lounge position={[0.2, 0, 6.85]} />
      <FilingCabinets position={[8.65, 0, 1]} />
      <Printer position={[8.6, 0, 2.6]} />
      <CoatStand position={[-8.55, 0, -3.5]} />
      <Plant
        position={[-8.35, 0, -6.4]}
        kind="snake"
        height={1.1}
        pot="#3f3f46"
        seed={2}
      />
      <Plant position={[8.35, 0, -4.4]} height={1.6} seed={3} />
      <Plant position={[-8.35, 0, 1.4]} height={1.5} pot="#c2734a" seed={4} />
      <Plant position={[8.35, 0, 7.4]} height={1.7} seed={5} />
      <Plant
        position={[-7.2, 0, 9.4]}
        kind="snake"
        height={1.2}
        pot="#e7e2d9"
        seed={6}
      />
      <Planter position={[0.2, 0, 5.15]} />
    </group>
  );
}

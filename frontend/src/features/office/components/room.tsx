import { useLayoutEffect, useRef } from "react";
import { DoubleSide, Object3D, type InstancedMesh } from "three";

import type { DeskNotes } from "../desk-notes";
import { ROOM, type Vec3 } from "../office-plan";
import {
  artTexture,
  boardTexture,
  ceilingTexture,
  cityTexture,
  plasterTexture,
  whiteboardTexture,
  woodFloorTexture,
} from "../textures";

const WALL_THICKNESS = 0.2;
const WIDTH = ROOM.maxX - ROOM.minX;
const DEPTH = ROOM.maxZ - ROOM.minZ;
const CENTER_X = (ROOM.minX + ROOM.maxX) / 2;
const CENTER_Z = (ROOM.minZ + ROOM.maxZ) / 2;
const FRAME = "#2b3036";
const TRIM = "#e9e6e0";

type Side = "back" | "front" | "left" | "right";
type Opening = { at: number; width: number; bottom: number; top: number };

const WINDOW = { width: 3, bottom: 0.9, top: 2.65 };
const DOOR = { at: -5, width: 1.05, bottom: 0, top: 2.2 };

const OPENINGS: Record<Side, Opening[]> = {
  back: [
    { at: -5.6, ...WINDOW, width: 3.2 },
    { at: 5, ...WINDOW, width: 3.2 },
  ],
  left: [DOOR, { at: 6, ...WINDOW }],
  right: [
    { at: -2.6, ...WINDOW },
    { at: 4.6, ...WINDOW },
  ],
  front: [],
};

const WALL_COLOR: Record<Side, string> = {
  back: "#ffffff",
  front: "#ffffff",
  left: "#cfd9df",
  right: "#ffffff",
};

/** Where a wall runs and which way its room side faces. */
function wallFrame(side: Side) {
  switch (side) {
    case "back":
      return { from: ROOM.minX, to: ROOM.maxX, rotation: 0 };
    case "front":
      return { from: ROOM.minX, to: ROOM.maxX, rotation: Math.PI };
    case "left":
      return { from: ROOM.minZ, to: ROOM.maxZ, rotation: Math.PI / 2 };
    case "right":
      return { from: ROOM.minZ, to: ROOM.maxZ, rotation: -Math.PI / 2 };
  }
}

/** World position of a point `along` the wall, `inward` metres into the room. */
function onWall(side: Side, along: number, y: number, inward = 0): Vec3 {
  switch (side) {
    case "back":
      return [along, y, ROOM.minZ + inward];
    case "front":
      return [along, y, ROOM.maxZ - inward];
    case "left":
      return [ROOM.minX + inward, y, along];
    case "right":
      return [ROOM.maxX - inward, y, along];
  }
}

function wallPieces(from: number, to: number, openings: Opening[]) {
  const pieces: { u0: number; u1: number; y0: number; y1: number }[] = [];
  let cursor = from;
  for (const opening of [...openings].sort((a, b) => a.at - b.at)) {
    const start = opening.at - opening.width / 2;
    const end = opening.at + opening.width / 2;
    pieces.push({ u0: cursor, u1: start, y0: 0, y1: ROOM.height });
    if (opening.bottom > 0) {
      pieces.push({ u0: start, u1: end, y0: 0, y1: opening.bottom });
    }
    pieces.push({ u0: start, u1: end, y0: opening.top, y1: ROOM.height });
    cursor = end;
  }
  pieces.push({ u0: cursor, u1: to, y0: 0, y1: ROOM.height });
  return pieces.filter((piece) => piece.u1 - piece.u0 > 0.001);
}

function Wall({ side }: { side: Side }) {
  const { from, to, rotation } = wallFrame(side);
  const map = plasterTexture([3, 1.5]);
  const runsAlongX = side === "back" || side === "front";
  return (
    <group>
      {wallPieces(from, to, OPENINGS[side]).map((piece) => {
        const length = piece.u1 - piece.u0;
        const height = piece.y1 - piece.y0;
        const position = onWall(
          side,
          (piece.u0 + piece.u1) / 2,
          (piece.y0 + piece.y1) / 2,
          -WALL_THICKNESS / 2,
        );
        return (
          <mesh
            key={`${piece.u0}:${piece.y0}`}
            position={position}
            receiveShadow
          >
            <boxGeometry
              args={
                runsAlongX
                  ? [length, height, WALL_THICKNESS]
                  : [WALL_THICKNESS, height, length]
              }
            />
            <meshStandardMaterial
              color={WALL_COLOR[side]}
              map={map}
              roughness={0.92}
            />
          </mesh>
        );
      })}
      {wallPieces(
        from,
        to,
        OPENINGS[side].filter((opening) => opening.bottom === 0),
      ).map((piece) => (
        <mesh
          key={`base:${piece.u0}`}
          position={onWall(side, (piece.u0 + piece.u1) / 2, 0.05, 0.008)}
          rotation-y={rotation}
        >
          <boxGeometry args={[piece.u1 - piece.u0, 0.1, 0.016]} />
          <meshStandardMaterial color={TRIM} roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

function WindowUnit({ side, opening }: { side: Side; opening: Opening }) {
  const { rotation } = wallFrame(side);
  const width = opening.width;
  const height = opening.top - opening.bottom;
  const bar = 0.05;
  const depth = -WALL_THICKNESS / 2;
  return (
    <group
      position={onWall(side, opening.at, opening.bottom)}
      rotation-y={rotation}
    >
      {[
        [0, height - bar / 2, width, bar],
        [0, bar / 2, width, bar],
        [-width / 2 + bar / 2, height / 2, bar, height],
        [width / 2 - bar / 2, height / 2, bar, height],
        [0, height / 2, bar * 0.8, height],
      ].map(([x, y, w, h]) => (
        <mesh key={`${x}:${y}`} position={[x, y, depth]}>
          <boxGeometry args={[w, h, 0.07]} />
          <meshStandardMaterial
            color={FRAME}
            metalness={0.6}
            roughness={0.35}
          />
        </mesh>
      ))}
      <mesh position={[0, height / 2, depth]}>
        <planeGeometry args={[width - bar, height - bar]} />
        <meshStandardMaterial
          color="#d6e7f0"
          transparent
          opacity={0.14}
          roughness={0.04}
          metalness={0.2}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, -0.015, 0.06]} receiveShadow>
        <boxGeometry args={[width + 0.12, 0.03, 0.2]} />
        <meshStandardMaterial color="#f3f1ec" roughness={0.4} />
      </mesh>
      <mesh position={[0, height - 0.06, 0.07]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.035, 0.035, width - 0.1, 12]} />
        <meshStandardMaterial color="#e6e1d6" roughness={0.8} />
      </mesh>
      <mesh position={[0, height - 0.32, 0.075]}>
        <planeGeometry args={[width - 0.14, 0.5]} />
        <meshStandardMaterial
          color="#ece6da"
          roughness={0.95}
          side={DoubleSide}
        />
      </mesh>
    </group>
  );
}

function Door() {
  const height = DOOR.top;
  const width = DOOR.width;
  return (
    <group position={onWall("left", DOOR.at, 0)} rotation-y={Math.PI / 2}>
      {[
        [-width / 2 - 0.03, height / 2, 0.06, height + 0.06],
        [width / 2 + 0.03, height / 2, 0.06, height + 0.06],
        [0, height + 0.03, width + 0.12, 0.06],
      ].map(([x, y, w, h]) => (
        <mesh key={`${x}:${y}`} position={[x, y, 0.01]}>
          <boxGeometry args={[w, h, 0.05]} />
          <meshStandardMaterial color={TRIM} roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, height / 2, -0.06]} castShadow>
        <boxGeometry args={[width, height, 0.045]} />
        <meshStandardMaterial color="#a77b55" roughness={0.55} />
      </mesh>
      <mesh position={[0, 1.6, -0.035]}>
        <planeGeometry args={[0.18, 0.9]} />
        <meshStandardMaterial
          color="#cfe3ee"
          roughness={0.05}
          metalness={0.3}
        />
      </mesh>
      <mesh position={[0.38, 1.02, -0.02]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.012, 0.012, 0.16, 8]} />
        <meshStandardMaterial
          color="#c0c4c8"
          metalness={0.9}
          roughness={0.25}
        />
      </mesh>
      <group position={[0, height + 0.25, 0.03]}>
        <mesh>
          <boxGeometry args={[0.36, 0.14, 0.04]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>
        <mesh position={[0, 0, 0.021]}>
          <planeGeometry args={[0.32, 0.1]} />
          <meshBasicMaterial color="#16a34a" toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

function CityView() {
  const map = cityTexture();
  const views: { position: Vec3; rotation: number }[] = [
    { position: [CENTER_X, 4.5, ROOM.minZ - 10], rotation: 0 },
    { position: [ROOM.minX - 10, 4.5, CENTER_Z], rotation: Math.PI / 2 },
    { position: [ROOM.maxX + 10, 4.5, CENTER_Z], rotation: -Math.PI / 2 },
  ];
  return (
    <group>
      {views.map((view) => (
        <mesh
          key={view.rotation}
          position={view.position}
          rotation-y={view.rotation}
        >
          <planeGeometry args={[72, 22.5]} />
          <meshBasicMaterial map={map} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

const PANEL_XS = [-6.6, -2.2, 2.2, 6.6];
const PANEL_ZS = [-5.2, -1.8, 1.6, 5, 8.4, 11.4];

function CeilingLights() {
  const panels = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = panels.current;
    if (!mesh) return;
    const dummy = new Object3D();
    let index = 0;
    for (const x of PANEL_XS) {
      for (const z of PANEL_ZS) {
        dummy.position.set(x, ROOM.height - 0.004, z);
        dummy.rotation.set(Math.PI / 2, 0, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(index++, dummy.matrix);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <instancedMesh
      ref={panels}
      args={[undefined, undefined, PANEL_XS.length * PANEL_ZS.length]}
    >
      <planeGeometry args={[0.62, 1.22]} />
      <meshBasicMaterial color="#ffffff" toneMapped={false} />
    </instancedMesh>
  );
}

function Ceiling() {
  return (
    <group>
      <mesh
        position={[CENTER_X, ROOM.height, CENTER_Z]}
        rotation-x={Math.PI / 2}
      >
        <planeGeometry args={[WIDTH, DEPTH]} />
        <meshStandardMaterial
          map={ceilingTexture([WIDTH / 1.2, DEPTH / 1.2])}
          emissiveMap={ceilingTexture([WIDTH / 1.2, DEPTH / 1.2])}
          emissive="#ffffff"
          emissiveIntensity={0.62}
          roughness={0.95}
        />
      </mesh>
      <CeilingLights />
      <group position={[1.6, 0, 0.6]}>
        <mesh position={[0, (ROOM.height + 2.25) / 2, 0]}>
          <cylinderGeometry args={[0.006, 0.006, ROOM.height - 2.25, 6]} />
          <meshStandardMaterial color="#1f2937" />
        </mesh>
        <mesh position={[0, 2.15, 0]}>
          <cylinderGeometry args={[0.1, 0.34, 0.24, 32, 1, true]} />
          <meshStandardMaterial
            color="#22272e"
            roughness={0.4}
            metalness={0.5}
            side={DoubleSide}
          />
        </mesh>
        <mesh position={[0, 2.04, 0]} rotation-x={Math.PI / 2}>
          <circleGeometry args={[0.3, 32]} />
          <meshBasicMaterial color="#fff4dc" toneMapped={false} />
        </mesh>
        <pointLight
          position={[0, 1.9, 0]}
          color="#ffd9a0"
          intensity={6}
          distance={5}
          decay={2}
        />
      </group>
    </group>
  );
}

function Floor() {
  return (
    <mesh
      position={[CENTER_X, 0, CENTER_Z]}
      rotation-x={-Math.PI / 2}
      receiveShadow
    >
      <planeGeometry args={[WIDTH, DEPTH]} />
      <meshStandardMaterial
        map={woodFloorTexture([WIDTH / 3, DEPTH / 3])}
        roughness={0.5}
      />
    </mesh>
  );
}

function OfficeBoard({ notes }: { notes: DeskNotes }) {
  return (
    <group position={onWall("back", -0.3, 1.72, 0.04)}>
      <mesh>
        <boxGeometry args={[2.02, 1.18, 0.05]} />
        <meshStandardMaterial color="#0b0d10" roughness={0.3} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0, 0.026]}>
        <planeGeometry args={[1.94, 1.09]} />
        <meshBasicMaterial map={boardTexture(notes)} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Clock() {
  return (
    <group position={onWall("back", -0.3, 2.82, 0.03)} rotation-x={Math.PI / 2}>
      <mesh>
        <cylinderGeometry args={[0.2, 0.2, 0.04, 40]} />
        <meshStandardMaterial color="#1f2937" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.021, 0]}>
        <cylinderGeometry args={[0.18, 0.18, 0.005, 40]} />
        <meshStandardMaterial color="#fafafa" />
      </mesh>
      <mesh position={[0, 0.026, -0.05]}>
        <boxGeometry args={[0.012, 0.004, 0.11]} />
        <meshStandardMaterial color="#111827" />
      </mesh>
      <mesh position={[0.04, 0.026, 0.02]} rotation-y={0.9}>
        <boxGeometry args={[0.012, 0.004, 0.1]} />
        <meshStandardMaterial color="#111827" />
      </mesh>
    </group>
  );
}

function Whiteboard() {
  return (
    <group position={onWall("left", 2.9, 1.55, 0.03)} rotation-y={Math.PI / 2}>
      <mesh>
        <boxGeometry args={[1.86, 1.06, 0.03]} />
        <meshStandardMaterial color="#b8bec6" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0, 0.016]}>
        <planeGeometry args={[1.8, 1]} />
        <meshStandardMaterial
          map={whiteboardTexture()}
          roughness={0.25}
          metalness={0.05}
        />
      </mesh>
      <mesh position={[0, -0.55, 0.04]}>
        <boxGeometry args={[1.2, 0.03, 0.07]} />
        <meshStandardMaterial color="#b8bec6" metalness={0.7} roughness={0.3} />
      </mesh>
    </group>
  );
}

function Artwork({ side, at, seed }: { side: Side; at: number; seed: number }) {
  return (
    <group
      position={onWall(side, at, 1.65, 0.025)}
      rotation-y={wallFrame(side).rotation}
    >
      <mesh castShadow>
        <boxGeometry args={[0.68, 0.88, 0.035]} />
        <meshStandardMaterial color="#2a2522" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0, 0.018]}>
        <planeGeometry args={[0.6, 0.8]} />
        <meshStandardMaterial map={artTexture(seed)} roughness={0.8} />
      </mesh>
    </group>
  );
}

export function Room({ notes }: { notes: DeskNotes }) {
  const sides: Side[] = ["back", "front", "left", "right"];
  return (
    <group>
      <Floor />
      <Ceiling />
      {sides.map((side) => (
        <Wall key={side} side={side} />
      ))}
      {sides.flatMap((side) =>
        OPENINGS[side]
          .filter((opening) => opening.bottom > 0)
          .map((opening) => (
            <WindowUnit
              key={`${side}:${opening.at}`}
              side={side}
              opening={opening}
            />
          )),
      )}
      <CityView />
      <Door />
      <OfficeBoard notes={notes} />
      <Clock />
      <Whiteboard />
      <Artwork side="right" at={9.4} seed={4} />
      <Artwork side="back" at={2.2} seed={9} />
    </group>
  );
}

import { RoundedBox, useCursor } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import type { Dispatch, SetStateAction } from "react";

import type { DeskId, StaffDesk } from "../office-plan";
import {
  glowTexture,
  keyboardTexture,
  logoTexture,
  screenTexture,
} from "../textures";

const METAL = "#3a3f46";
const CHROME = "#b9bec4";
const FABRIC = "#30353c";
const OAK = "#cfae84";
const WALNUT = "#6e4b33";
const WHITE = "#f1efea";

export function OfficeChair({
  executive = false,
  arms = true,
}: {
  executive?: boolean;
  arms?: boolean;
}) {
  const seat = executive ? "#1d1f22" : FABRIC;
  return (
    <group>
      {[0, 1, 2, 3, 4].map((i) => {
        const angle = (i / 5) * Math.PI * 2;
        return (
          <group key={i} rotation-y={angle}>
            <mesh position={[0, 0.07, 0.15]} castShadow>
              <boxGeometry args={[0.04, 0.03, 0.3]} />
              <meshStandardMaterial
                color={METAL}
                metalness={0.6}
                roughness={0.4}
              />
            </mesh>
            <mesh position={[0, 0.03, 0.29]} castShadow>
              <sphereGeometry args={[0.028, 10, 8]} />
              <meshStandardMaterial color="#15171a" roughness={0.5} />
            </mesh>
          </group>
        );
      })}
      <mesh position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.022, 0.03, 0.34, 12]} />
        <meshStandardMaterial color={CHROME} metalness={0.9} roughness={0.25} />
      </mesh>
      <RoundedBox
        args={[0.5, 0.07, 0.48]}
        radius={0.03}
        smoothness={3}
        position={[0, 0.43, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={seat} roughness={0.9} />
      </RoundedBox>
      <mesh position={[0, 0.6, 0.24]} rotation-x={-0.12} castShadow>
        <boxGeometry args={[0.05, 0.36, 0.03]} />
        <meshStandardMaterial color={METAL} metalness={0.6} roughness={0.4} />
      </mesh>
      <RoundedBox
        args={[0.46, executive ? 0.72 : 0.5, 0.06]}
        radius={0.03}
        smoothness={3}
        position={[0, executive ? 0.98 : 0.86, 0.27]}
        rotation-x={-0.12}
        castShadow
      >
        <meshStandardMaterial color={seat} roughness={0.85} />
      </RoundedBox>
      {arms &&
        [-1, 1].map((side) => (
          <group key={side} position={[0.27 * side, 0, 0.02]}>
            <mesh position={[0, 0.54, 0]} castShadow>
              <boxGeometry args={[0.03, 0.18, 0.04]} />
              <meshStandardMaterial
                color={METAL}
                metalness={0.6}
                roughness={0.4}
              />
            </mesh>
            <RoundedBox
              args={[0.06, 0.03, 0.26]}
              radius={0.012}
              position={[0, 0.64, 0]}
              castShadow
            >
              <meshStandardMaterial color="#1b1d20" roughness={0.7} />
            </RoundedBox>
          </group>
        ))}
    </group>
  );
}

function Monitor({ color }: { color: string }) {
  return (
    <group position={[0, 0.755, -0.2]}>
      <RoundedBox
        args={[0.24, 0.012, 0.17]}
        radius={0.005}
        position={[0, 0.006, 0]}
        castShadow
      >
        <meshStandardMaterial
          color="#26292e"
          metalness={0.5}
          roughness={0.35}
        />
      </RoundedBox>
      <mesh position={[0, 0.17, -0.03]} rotation-x={0.08} castShadow>
        <boxGeometry args={[0.05, 0.32, 0.018]} />
        <meshStandardMaterial
          color="#26292e"
          metalness={0.5}
          roughness={0.35}
        />
      </mesh>
      <group position={[0, 0.38, 0]} rotation-x={-0.06}>
        <RoundedBox args={[0.64, 0.39, 0.025]} radius={0.008} castShadow>
          <meshStandardMaterial
            color="#141618"
            roughness={0.4}
            metalness={0.3}
          />
        </RoundedBox>
        <mesh position={[0, 0.006, 0.0131]}>
          <planeGeometry args={[0.615, 0.35]} />
          <meshBasicMaterial map={screenTexture(color)} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

function DeskItems({ color, index }: { color: string; index: number }) {
  return (
    <group position={[0, 0.755, 0]}>
      <mesh position={[0, 0.008, 0.2]} castShadow receiveShadow>
        <boxGeometry args={[0.44, 0.016, 0.14]} />
        <meshStandardMaterial color="#d6dbe0" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.0165, 0.2]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[0.42, 0.125]} />
        <meshStandardMaterial map={keyboardTexture()} roughness={0.6} />
      </mesh>
      <mesh position={[0.32, 0.012, 0.21]} scale={[1, 0.55, 1.5]} castShadow>
        <sphereGeometry args={[0.03, 16, 10]} />
        <meshStandardMaterial color="#e5e7eb" roughness={0.4} />
      </mesh>
      <group position={[-0.56, 0, 0.12]}>
        <mesh position={[0, 0.05, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.036, 0.1, 20]} />
          <meshStandardMaterial color={color} roughness={0.35} />
        </mesh>
        <mesh position={[0.045, 0.05, 0]} rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.022, 0.007, 8, 16]} />
          <meshStandardMaterial color={color} roughness={0.35} />
        </mesh>
      </group>
      <group position={[-0.42, 0, -0.12]} rotation-y={0.2 + index * 0.3}>
        {[0, 1, 2, 3].map((i) => (
          <mesh
            key={i}
            position={[i * 0.004, 0.003 + i * 0.004, i * 0.003]}
            rotation-y={i * 0.05}
            receiveShadow
            castShadow
          >
            <boxGeometry args={[0.21, 0.003, 0.297]} />
            <meshStandardMaterial color="#fbfbf9" roughness={0.9} />
          </mesh>
        ))}
      </group>
      {index % 2 === 0 && (
        <group position={[0.62, 0, -0.18]}>
          <mesh position={[0, 0.05, 0]} castShadow>
            <cylinderGeometry args={[0.05, 0.04, 0.1, 20]} />
            <meshStandardMaterial color="#e7e2d9" roughness={0.6} />
          </mesh>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <mesh
              key={i}
              position={[Math.sin(i) * 0.02, 0.15, Math.cos(i) * 0.02]}
              rotation={[Math.sin(i * 2) * 0.35, i, Math.cos(i * 2) * 0.35]}
              castShadow
            >
              <coneGeometry args={[0.018, 0.16, 5]} />
              <meshStandardMaterial color="#4c7a45" roughness={0.7} />
            </mesh>
          ))}
        </group>
      )}
      {index % 2 === 1 && (
        <group position={[0.6, 0, -0.2]} rotation-y={-0.4}>
          <mesh position={[0, 0.115, 0]} castShadow>
            <boxGeometry args={[0.06, 0.23, 0.25]} />
            <meshStandardMaterial color={color} roughness={0.55} />
          </mesh>
          <mesh position={[0.07, 0.115, 0]} castShadow>
            <boxGeometry args={[0.06, 0.23, 0.25]} />
            <meshStandardMaterial color="#334155" roughness={0.55} />
          </mesh>
        </group>
      )}
    </group>
  );
}

function Pedestal() {
  return (
    <group position={[0.52, 0, -0.06]}>
      <RoundedBox
        args={[0.4, 0.56, 0.56]}
        radius={0.01}
        position={[0, 0.32, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={WHITE} roughness={0.5} />
      </RoundedBox>
      {[0.47, 0.32, 0.14].map((y) => (
        <group key={y}>
          <mesh position={[0, y - 0.075, 0.281]}>
            <boxGeometry args={[0.38, 0.004, 0.002]} />
            <meshStandardMaterial color="#c9c6c0" />
          </mesh>
          <mesh position={[0, y, 0.285]}>
            <boxGeometry args={[0.14, 0.012, 0.012]} />
            <meshStandardMaterial
              color={CHROME}
              metalness={0.9}
              roughness={0.3}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function DeskFrame({ top }: { top: string }) {
  return (
    <group>
      <RoundedBox
        args={[1.6, 0.03, 0.8]}
        radius={0.008}
        smoothness={2}
        position={[0, 0.74, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={top} roughness={0.45} />
      </RoundedBox>
      {[-0.74, 0.74].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 0.36, 0]} castShadow>
            <boxGeometry args={[0.05, 0.72, 0.05]} />
            <meshStandardMaterial
              color={METAL}
              metalness={0.6}
              roughness={0.4}
            />
          </mesh>
          <mesh position={[0, 0.015, 0]} castShadow>
            <boxGeometry args={[0.06, 0.03, 0.72]} />
            <meshStandardMaterial
              color={METAL}
              metalness={0.6}
              roughness={0.4}
            />
          </mesh>
          <mesh position={[0, 0.71, 0]}>
            <boxGeometry args={[0.05, 0.03, 0.7]} />
            <meshStandardMaterial
              color={METAL}
              metalness={0.6}
              roughness={0.4}
            />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.5, -0.36]} castShadow>
        <boxGeometry args={[1.42, 0.36, 0.012]} />
        <meshStandardMaterial color={METAL} metalness={0.4} roughness={0.5} />
      </mesh>
    </group>
  );
}

function ReceptionCounter() {
  return (
    <group position={[0, 0, -0.55]}>
      <RoundedBox
        args={[2.1, 1.08, 0.08]}
        radius={0.015}
        position={[0, 0.54, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={WHITE} roughness={0.35} />
      </RoundedBox>
      <RoundedBox
        args={[2.2, 0.035, 0.34]}
        radius={0.01}
        position={[0, 1.095, 0.06]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={OAK} roughness={0.4} />
      </RoundedBox>
      <mesh position={[0, 0.66, -0.041]} rotation-y={Math.PI}>
        <planeGeometry args={[1.2, 0.3]} />
        <meshStandardMaterial map={logoTexture()} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.06, -0.042]} rotation-y={Math.PI}>
        <planeGeometry args={[2.06, 0.08]} />
        <meshStandardMaterial color="#b45309" roughness={0.5} />
      </mesh>
      <group position={[-0.75, 1.12, 0.06]}>
        <mesh position={[0, 0.07, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.05, 0.14, 20]} />
          <meshStandardMaterial color="#f5f5f4" roughness={0.4} />
        </mesh>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh
            key={i}
            position={[Math.sin(i * 1.3) * 0.03, 0.2, Math.cos(i * 1.3) * 0.03]}
            rotation={[Math.sin(i) * 0.3, i, Math.cos(i) * 0.3]}
            castShadow
          >
            <sphereGeometry args={[0.05, 8, 6]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.8} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

type DeskProps = {
  desk: StaffDesk;
  index: number;
  hovered: boolean;
  selected: boolean;
  onHover: Dispatch<SetStateAction<DeskId | null>>;
  onSelect: (id: DeskId) => void;
};

export function Desk({
  desk,
  index,
  hovered,
  selected,
  onHover,
  onSelect,
}: DeskProps) {
  useCursor(hovered);
  const manager = desk.id === "manager";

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
      <mesh
        rotation-x={-Math.PI / 2}
        position={[0, 0.004, 0.3]}
        visible={hovered || selected}
      >
        <planeGeometry args={[3.2, 3.2]} />
        <meshBasicMaterial
          map={glowTexture()}
          color={desk.color}
          transparent
          opacity={selected ? 0.75 : 0.5}
          depthWrite={false}
        />
      </mesh>

      <DeskFrame top={manager ? WALNUT : OAK} />
      <Pedestal />
      <Monitor color={desk.color} />
      <DeskItems color={desk.color} index={index} />
      {desk.id === "assistant" && <ReceptionCounter />}

      <group position={[0, 0, 0.78]}>
        <OfficeChair executive={manager} />
      </group>
    </group>
  );
}

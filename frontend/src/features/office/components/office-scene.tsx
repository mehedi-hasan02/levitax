import { Environment, Lightformer } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import type { DeskNotes } from "../desk-notes";
import type { OfficeScript } from "../errands";
import { focusFromPath, TASK_IDS, TASKS } from "@/features/reception/tasks";

import { useOfficeEvents, type Visit } from "../office-events";
import { DESKS_BY_ID, STAFF_DESKS, type DeskId } from "../office-plan";
import { CameraRig } from "./camera-rig";
import { Desk } from "./desk";
import { DeskLabels, LabelTracker } from "./desk-labels";
import { OfficeProps } from "./props";
import { Room } from "./room";
import { SpeechBubbles } from "./speech-bubbles";
import { Staff, type SayHandler } from "./staff";

function Lighting() {
  return (
    <>
      <Environment resolution={256} frames={1} environmentIntensity={0.95}>
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#ffffff"
          scale={[18, 18, 1]}
          position={[0, 6, 0]}
          rotation-x={Math.PI / 2}
        />
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#dcefff"
          scale={[16, 3, 1]}
          position={[0, 2, -9]}
        />
        <Lightformer
          form="rect"
          intensity={1.4}
          color="#fff1dc"
          scale={[14, 3, 1]}
          position={[10, 2, 0]}
          rotation-y={-Math.PI / 2}
        />
        <Lightformer
          form="rect"
          intensity={0.5}
          color="#f3ede4"
          scale={[18, 6, 1]}
          position={[0, 1, 13]}
          rotation-y={Math.PI}
        />
      </Environment>
      <hemisphereLight args={["#fffaf0", "#c9b89c", 0.75]} />
      <directionalLight
        castShadow
        position={[5, 13, -3]}
        intensity={1.7}
        color="#fff6e8"
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={13}
        shadow-camera-bottom={-13}
        shadow-camera-near={1}
        shadow-camera-far={30}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-radius={5}
      />
    </>
  );
}

type OfficeSceneProps = {
  notes: DeskNotes;
  script: OfficeScript;
};

export default function OfficeScene({ notes, script }: OfficeSceneProps) {
  const [hovered, setHovered] = useState<DeskId | null>(null);
  const [messages, setMessages] = useState<Partial<Record<DeskId, string>>>({});
  const [animate] = useState(
    () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const router = useRouter();
  const pathname = usePathname();
  const focus = focusFromPath(pathname);
  const helperDesk = focus?.task ? TASKS[focus.task].desk : null;
  const labels = useRef(new Map<DeskId, HTMLDivElement>());
  const bubbles = useRef(new Map<DeskId, HTMLDivElement>());
  const visitQueue = useRef<Visit[][]>([]);
  const { listen } = useOfficeEvents();

  useEffect(
    () =>
      listen((visits) => {
        visitQueue.current.push(visits);
      }),
    [listen],
  );

  const handleSay = useCallback<SayHandler>((who, text) => {
    setMessages((current) => {
      const next = { ...current };
      if (text) next[who] = text;
      else delete next[who];
      return next;
    });
  }, []);

  const atReception = focus !== null;
  const handleSelect = useCallback(
    (id: DeskId) => {
      const task =
        id === "assistant"
          ? undefined
          : TASK_IDS.find((taskId) => TASKS[taskId].desk === id);
      if (task) {
        handleSay(id, "Coming! Reception will bring my desk over 🙂");
        window.setTimeout(() => handleSay(id, null), 2500);
        router.push(`/reception/${task}`, { scroll: false });
        return;
      }
      if (!atReception) router.push("/reception", { scroll: false });
    },
    [atReception, handleSay, router],
  );

  return (
    <div
      className={`relative h-full w-full cursor-grab touch-none active:cursor-grabbing ${atReception ? "sm:w-[calc(100%-460px)]" : ""}`}
    >
      <Canvas
        shadows="percentage"
        dpr={[1, 1.75]}
        camera={{ position: [0.2, 3.1, 10.2], fov: 60, near: 0.05, far: 120 }}
      >
        <CameraRig
          focus={helperDesk ? DESKS_BY_ID[helperDesk].position : null}
        />
        <Lighting />

        <Room notes={notes} />
        <OfficeProps />
        {STAFF_DESKS.map((desk, index) => (
          <Desk
            key={desk.id}
            desk={desk}
            index={index}
            hovered={hovered === desk.id}
            selected={
              atReception && (desk.id === "assistant" || desk.id === helperDesk)
            }
            onHover={setHovered}
            onSelect={handleSelect}
          />
        ))}
        <LabelTracker labels={labels} />
        <Staff
          script={script}
          animate={animate}
          focus={focus}
          visitQueue={visitQueue}
          bubbles={bubbles}
          onSay={handleSay}
          onSelect={handleSelect}
        />
      </Canvas>
      <DeskLabels
        labels={labels}
        hovered={hovered}
        notes={notes}
        speaking={messages}
      />
      <SpeechBubbles elements={bubbles} messages={messages} />
    </div>
  );
}

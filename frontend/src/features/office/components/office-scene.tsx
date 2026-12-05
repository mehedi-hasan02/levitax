import { OrbitControls, OrthographicCamera } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import type { DeskNotes } from "../desk-notes";
import type { OfficeScript } from "../errands";
import { focusFromPath, TASKS } from "@/features/reception/tasks";

import { useOfficeEvents, type Visit } from "../office-events";
import { STAFF_DESKS, type DeskId } from "../office-plan";
import { Desk } from "./desk";
import { DeskLabels, LabelTracker } from "./desk-labels";
import { OfficeProps } from "./props";
import { Room } from "./room";
import { SpeechBubbles } from "./speech-bubbles";
import { Staff, type SayHandler } from "./staff";

function OfficeCamera() {
  const width = useThree((state) => state.size.width);
  const height = useThree((state) => state.size.height);
  const zoom = Math.min(width / 28, height / 15);

  return (
    <OrthographicCamera
      makeDefault
      position={[18, 16, 18]}
      zoom={zoom}
      near={0.1}
      far={200}
    />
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
      if (id !== "assistant" && id !== "manager") {
        handleSay(id, "Please ask at Reception 🙂");
        window.setTimeout(() => handleSay(id, null), 2500);
      }
      if (!atReception) router.push("/reception", { scroll: false });
    },
    [atReception, handleSay, router],
  );

  return (
    <div
      className={`relative h-full w-full ${atReception ? "sm:w-[calc(100%-460px)]" : ""}`}
    >
      <Canvas shadows dpr={[1, 2]}>
        <OfficeCamera />
        <hemisphereLight args={["#fff7e8", "#d9c7a8", 1.1]} />
        <directionalLight
          castShadow
          position={[10, 18, 8]}
          intensity={1.8}
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-14}
          shadow-camera-right={14}
          shadow-camera-top={14}
          shadow-camera-bottom={-14}
          shadow-bias={-0.0005}
        />

        <Room />
        <OfficeProps />
        {STAFF_DESKS.map((desk) => (
          <Desk
            key={desk.id}
            desk={desk}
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

        <OrbitControls
          makeDefault
          target={[0, 2.2, 0]}
          enablePan={false}
          enableDamping
          minZoom={20}
          maxZoom={140}
          minPolarAngle={0.6}
          maxPolarAngle={1.15}
          minAzimuthAngle={Math.PI / 12}
          maxAzimuthAngle={(5 * Math.PI) / 12}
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

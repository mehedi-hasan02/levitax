import { OrbitControls, OrthographicCamera } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";

import { useCallback, useRef, useState } from "react";

import type { DeskNotes } from "../desk-notes";
import type { OfficeScript } from "../errands";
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
  const labels = useRef(new Map<DeskId, HTMLDivElement>());
  const bubbles = useRef(new Map<DeskId, HTMLDivElement>());

  const handleSay = useCallback<SayHandler>((who, text) => {
    setMessages((current) => {
      const next = { ...current };
      if (text) next[who] = text;
      else delete next[who];
      return next;
    });
  }, []);

  return (
    <div className="relative h-full w-full">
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
            onHover={setHovered}
          />
        ))}
        <LabelTracker labels={labels} />
        <Staff
          script={script}
          animate={animate}
          bubbles={bubbles}
          onSay={handleSay}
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

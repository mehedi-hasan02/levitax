import { useFrame } from "@react-three/fiber";
import type { RefObject } from "react";
import { Vector3 } from "three";

import type { DeskNotes } from "../desk-notes";
import { LABEL_HEIGHT, STAFF_DESKS, type DeskId } from "../office-plan";

export type LabelElements = RefObject<Map<DeskId, HTMLDivElement>>;

const anchor = new Vector3();

export function LabelTracker({ labels }: { labels: LabelElements }) {
  useFrame(({ camera, size }) => {
    for (const desk of STAFF_DESKS) {
      const element = labels.current.get(desk.id);
      if (!element) continue;
      anchor
        .set(desk.position[0], LABEL_HEIGHT, desk.position[2])
        .project(camera);
      const x = ((anchor.x + 1) / 2) * size.width;
      const y = ((1 - anchor.y) / 2) * size.height;
      element.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
    }
  });

  return null;
}

type DeskLabelsProps = {
  labels: LabelElements;
  hovered: DeskId | null;
  notes: DeskNotes;
  speaking: Partial<Record<DeskId, string>>;
};

export function DeskLabels({
  labels,
  hovered,
  notes,
  speaking,
}: DeskLabelsProps) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden select-none">
      {STAFF_DESKS.map((desk) => {
        const note = notes[desk.id];
        return (
          <div
            key={desk.id}
            ref={(element) => {
              if (element) labels.current.set(desk.id, element);
              return () => {
                labels.current.delete(desk.id);
              };
            }}
            className={`absolute top-0 left-0 transition-opacity duration-300 will-change-transform ${
              speaking[desk.id] ? "opacity-0" : "opacity-100"
            }`}
            style={{ transform: "translate3d(-9999px, 0, 0)" }}
          >
            <div
              className={`flex flex-col items-center rounded-xl border bg-white/90 px-2 py-0.5 whitespace-nowrap shadow-sm transition-transform duration-200 sm:px-3 sm:py-1 ${
                hovered === desk.id
                  ? "scale-110 border-slate-300"
                  : "border-transparent"
              }`}
            >
              <span className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-800 sm:text-xs">
                <span className="relative flex size-2">
                  {note?.alert && (
                    <span className="absolute inset-0 animate-ping rounded-full bg-red-400" />
                  )}
                  <span
                    className="relative size-2 rounded-full"
                    style={{ backgroundColor: desk.color }}
                  />
                </span>
                {note?.title ?? desk.title}
              </span>
              <span
                className={`hidden text-[10px] sm:block ${
                  note?.alert ? "font-medium text-red-600" : "text-slate-500"
                }`}
              >
                {note?.note ?? desk.role}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

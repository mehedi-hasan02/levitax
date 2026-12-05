import { STAFF_DESKS, type DeskId } from "../office-plan";
import type { BubbleElements } from "./staff";

type SpeechBubblesProps = {
  elements: BubbleElements;
  messages: Partial<Record<DeskId, string>>;
};

export function SpeechBubbles({ elements, messages }: SpeechBubblesProps) {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden select-none">
      {STAFF_DESKS.map((desk) => {
        const message = messages[desk.id];
        return (
          <div
            key={desk.id}
            ref={(element) => {
              if (element) elements.current.set(desk.id, element);
              return () => {
                elements.current.delete(desk.id);
              };
            }}
            className="absolute top-0 left-0 pb-2 will-change-transform"
            style={{ transform: "translate3d(-9999px, 0, 0)" }}
          >
            {message && (
              <div
                className="animate-pop relative max-w-56 rounded-2xl border-2 bg-white px-3 py-1.5 text-xs leading-snug font-medium text-slate-800 shadow-md"
                style={{ borderColor: desk.color }}
              >
                {message}
                <span
                  className="absolute -bottom-1.5 left-1/2 size-3 -translate-x-1/2 rotate-45 border-r-2 border-b-2 bg-white"
                  style={{ borderColor: desk.color }}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

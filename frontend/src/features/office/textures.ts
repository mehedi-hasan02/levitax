import {
  CanvasTexture,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
} from "three";

import type { DeskNotes } from "./desk-notes";
import { STAFF_DESKS } from "./office-plan";

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

const cache = new Map<string, Texture>();

function seeded(seed: number) {
  let value = seed;
  return () => {
    value = (value + 0x6d2b79f5) | 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function texture(
  key: string,
  width: number,
  height: number,
  draw: Draw,
  repeat?: [number, number],
) {
  const cached = cache.get(key);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx) draw(ctx, width, height);
  const result = new CanvasTexture(canvas);
  result.colorSpace = SRGBColorSpace;
  result.anisotropy = 8;
  if (repeat) {
    result.wrapS = result.wrapT = RepeatWrapping;
    result.repeat.set(...repeat);
  }
  cache.set(key, result);
  return result;
}

const FONT = "system-ui, -apple-system, 'Segoe UI', sans-serif";

/** Oak planks, 25 cm wide. One tile covers 3 m x 3 m of floor. */
export function woodFloorTexture(repeat: [number, number]) {
  return texture(
    `wood:${repeat}`,
    1024,
    1024,
    (ctx, w, h) => {
      const random = seeded(7);
      const rows = 12;
      const rowHeight = h / rows;
      for (let row = 0; row < rows; row++) {
        let x = -random() * 500;
        while (x < w) {
          const length = 320 + random() * 420;
          const tone = 172 + random() * 34;
          ctx.fillStyle = `rgb(${tone + 22}, ${tone - 8}, ${tone - 52})`;
          ctx.fillRect(x, row * rowHeight, length, rowHeight);
          for (let i = 0; i < 18; i++) {
            const y = row * rowHeight + random() * rowHeight;
            ctx.strokeStyle = `rgba(96, 60, 30, ${0.08 + random() * 0.16})`;
            ctx.lineWidth = 0.6 + random() * 1.6;
            ctx.beginPath();
            ctx.moveTo(x, y);
            for (let s = 0; s <= length; s += 40) {
              ctx.lineTo(x + s, y + Math.sin(s / 60 + i) * 2.2);
            }
            ctx.stroke();
          }
          if (random() > 0.55) {
            ctx.fillStyle = "rgba(120, 78, 40, 0.18)";
            ctx.beginPath();
            ctx.ellipse(
              x + random() * length,
              row * rowHeight + random() * rowHeight,
              9 + random() * 8,
              4,
              0,
              0,
              Math.PI * 2,
            );
            ctx.fill();
          }
          ctx.fillStyle = "rgba(70, 45, 25, 0.55)";
          ctx.fillRect(x, row * rowHeight, 2, rowHeight);
          x += length;
        }
        ctx.fillStyle = "rgba(70, 45, 25, 0.5)";
        ctx.fillRect(0, row * rowHeight, w, 2);
      }
    },
    repeat,
  );
}

/** Soft plaster grain for painted walls. */
export function plasterTexture(repeat: [number, number]) {
  return texture(
    `plaster:${repeat}`,
    256,
    256,
    (ctx, w, h) => {
      const random = seeded(3);
      ctx.fillStyle = "#f2efe9";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 5000; i++) {
        const shade = random() > 0.5 ? 255 : 200;
        ctx.fillStyle = `rgba(${shade}, ${shade}, ${shade - 8}, 0.06)`;
        ctx.fillRect(random() * w, random() * h, 2, 2);
      }
    },
    repeat,
  );
}

/** 60 cm acoustic ceiling tiles. One tile of texture covers 1.2 m. */
export function ceilingTexture(repeat: [number, number]) {
  return texture(
    `ceiling:${repeat}`,
    256,
    256,
    (ctx, w, h) => {
      const random = seeded(11);
      ctx.fillStyle = "#f4f4f2";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) {
        ctx.fillStyle = `rgba(150, 150, 150, ${random() * 0.18})`;
        ctx.fillRect(random() * w, random() * h, 1.5, 1.5);
      }
      ctx.fillStyle = "#d7d7d3";
      for (const p of [0, w / 2]) {
        ctx.fillRect(p, 0, 3, h);
        ctx.fillRect(0, p, w, 3);
      }
    },
    repeat,
  );
}

/** Woven carpet for rugs. */
export function carpetTexture(color: string, repeat: [number, number]) {
  return texture(
    `carpet:${color}:${repeat}`,
    256,
    256,
    (ctx, w, h) => {
      const random = seeded(5);
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) {
        const light = random() > 0.5;
        ctx.fillStyle = light ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.07)";
        ctx.fillRect(random() * w, random() * h, 1.5, 3);
      }
    },
    repeat,
  );
}

/** City skyline seen through the windows. */
export function cityTexture() {
  return texture("city", 2048, 640, (ctx, w, h) => {
    const random = seeded(21);
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#8ec5ee");
    sky.addColorStop(0.55, "#cfe6f6");
    sky.addColorStop(1, "#eef3f2");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = "rgba(255,255,255,0.8)";
    for (let i = 0; i < 7; i++) {
      const cx = random() * w;
      const cy = 60 + random() * 160;
      for (let j = 0; j < 5; j++) {
        ctx.beginPath();
        ctx.ellipse(cx + j * 38, cy + Math.sin(j) * 8, 60, 22, 0, 0, 7);
        ctx.fill();
      }
    }

    const layers = [
      { base: 0.62, height: 0.3, color: [176, 192, 208], windows: 0.08 },
      { base: 0.72, height: 0.42, color: [132, 150, 170], windows: 0.18 },
      { base: 0.84, height: 0.5, color: [96, 112, 130], windows: 0.3 },
    ];
    for (const layer of layers) {
      let x = -20;
      while (x < w) {
        const bw = 60 + random() * 150;
        const bh = (0.2 + random() * 0.8) * layer.height * h;
        const top = layer.base * h - bh;
        const [r, g, b] = layer.color;
        const shade = random() * 18 - 9;
        ctx.fillStyle = `rgb(${r + shade}, ${g + shade}, ${b + shade})`;
        ctx.fillRect(x, top, bw, h - top);
        ctx.fillStyle = `rgba(235, 245, 255, ${layer.windows})`;
        for (let wy = top + 10; wy < h - 10; wy += 16) {
          for (let wx = x + 8; wx < x + bw - 10; wx += 14) {
            if (random() > 0.25) ctx.fillRect(wx, wy, 7, 9);
          }
        }
        x += bw + random() * 12;
      }
    }

    for (let i = 0; i < 70; i++) {
      const tx = random() * w;
      const r = 18 + random() * 26;
      ctx.fillStyle = `rgb(${70 + random() * 30}, ${110 + random() * 30}, ${70 + random() * 20})`;
      ctx.beginPath();
      ctx.arc(tx, h - r * 0.6, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** A busy spreadsheet-style app on a monitor, tinted by the desk colour. */
export function screenTexture(color: string) {
  return texture(`screen:${color}`, 512, 320, (ctx, w, h) => {
    const random = seeded(color.length * 31 + color.charCodeAt(1));
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, 34);
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.font = `600 16px ${FONT}`;
    ctx.fillText("Levitax", 14, 23);
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(0, 34, 96, h - 34);
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = i === 1 ? color : "#94a3b8";
      ctx.fillRect(14, 54 + i * 30, 60 - (i % 3) * 10, 8);
    }
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(112 + i * 132, 50, 120, 56);
      ctx.fillStyle = "#64748b";
      ctx.fillRect(122 + i * 132, 62, 50, 6);
      ctx.fillStyle = i === 0 ? color : "#0f172a";
      ctx.fillRect(122 + i * 132, 78, 70 + random() * 30, 14);
    }
    for (let row = 0; row < 8; row++) {
      const y = 124 + row * 23;
      ctx.fillStyle = row % 2 ? "#ffffff" : "#f1f5f9";
      ctx.fillRect(112, y, 384, 22);
      for (let col = 0; col < 4; col++) {
        ctx.fillStyle = col === 3 && random() > 0.6 ? color : "#94a3b8";
        ctx.fillRect(120 + col * 96, y + 8, 40 + random() * 40, 6);
      }
    }
  });
}

/** Whiteboard covered in a planning sketch. */
export function whiteboardTexture() {
  return texture("whiteboard", 1024, 560, (ctx, w, h) => {
    ctx.fillStyle = "#fdfdfc";
    ctx.fillRect(0, 0, w, h);
    ctx.lineCap = "round";
    ctx.font = `600 46px 'Segoe Print', 'Bradley Hand', 'Comic Sans MS', cursive`;
    ctx.fillStyle = "#1d4ed8";
    ctx.fillText("December plan", 48, 80);
    ctx.font = `34px 'Segoe Print', 'Bradley Hand', 'Comic Sans MS', cursive`;
    ctx.fillStyle = "#0f172a";
    [
      "✓ Fix missing TINs",
      "• Deposit TDS by 14th",
      "• VAT return 15th",
      "• Issue Mushak-6.6",
    ].forEach((line, i) => ctx.fillText(line, 60, 150 + i * 62));
    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(250, 274, 210, 36, -0.04, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(600, 460);
    ctx.lineTo(600, 150);
    ctx.moveTo(600, 460);
    ctx.lineTo(960, 460);
    ctx.stroke();
    const bars = [120, 190, 150, 250, 290];
    bars.forEach((bar, i) => {
      ctx.fillStyle = i === 4 ? "#16a34a" : "#60a5fa";
      ctx.fillRect(630 + i * 64, 460 - bar, 40, bar);
    });
    const notes = [
      ["#fde047", 820, 40],
      ["#f9a8d4", 900, 110],
    ] as const;
    for (const [color, x, y] of notes) {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 96, 90);
    }
  });
}

/** The office TV, showing each desk's live note. */
export function boardTexture(notes: DeskNotes) {
  const key = `board:${JSON.stringify(notes)}`;
  return texture(key, 1024, 576, (ctx, w, h) => {
    const gradient = ctx.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, "#0f172a");
    gradient.addColorStop(1, "#1e293b");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#f8fafc";
    ctx.font = `700 44px ${FONT}`;
    ctx.fillText("Levitax office board", 48, 78);
    ctx.fillStyle = "#94a3b8";
    ctx.font = `400 24px ${FONT}`;
    ctx.fillText("Live from every desk", 48, 114);

    const rows = STAFF_DESKS.filter(
      (desk) => desk.id !== "manager" && desk.id !== "assistant",
    );
    rows.forEach((desk, i) => {
      const y = 170 + i * 76;
      const note = notes[desk.id];
      ctx.fillStyle = "rgba(255,255,255,0.05)";
      ctx.fillRect(40, y - 40, w - 80, 64);
      ctx.fillStyle = desk.color;
      ctx.beginPath();
      ctx.arc(70, y - 8, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e2e8f0";
      ctx.font = `600 30px ${FONT}`;
      ctx.fillText(desk.title, 96, y + 2);
      ctx.fillStyle = note?.alert ? "#f87171" : "#cbd5e1";
      ctx.font = `500 28px ${FONT}`;
      const text = note?.note ?? desk.role;
      ctx.fillText(text, w - 60 - ctx.measureText(text).width, y + 2);
    });
  });
}

/** Company name on the reception counter. */
export function logoTexture() {
  return texture("logo", 1024, 256, (ctx, w, h) => {
    ctx.fillStyle = "#f8f7f4";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#1f2937";
    ctx.font = `700 120px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText("LEVITAX", w / 2, 150);
    ctx.fillStyle = "#b45309";
    ctx.font = `500 40px ${FONT}`;
    ctx.fillText("TDS · VDS · COMPLIANCE", w / 2, 214);
  });
}

/** Simple abstract print for the wall frames. */
export function artTexture(seed: number) {
  return texture(`art:${seed}`, 384, 512, (ctx, w, h) => {
    const random = seeded(seed);
    const palettes = [
      ["#f4ede1", "#d97757", "#3d5a80", "#e0b589", "#293241"],
      ["#eef0eb", "#7a9e7e", "#c9a66b", "#3b4a3f", "#d8c3a5"],
    ];
    const palette = palettes[seed % palettes.length];
    ctx.fillStyle = palette[0];
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = palette[1 + (i % 4)];
      ctx.globalAlpha = 0.85;
      if (random() > 0.5) {
        ctx.beginPath();
        ctx.arc(random() * w, random() * h, 40 + random() * 90, 0, 7);
        ctx.fill();
      } else {
        ctx.fillRect(
          random() * w * 0.7,
          random() * h * 0.8,
          60 + random() * 140,
          30 + random() * 120,
        );
      }
    }
    ctx.globalAlpha = 1;
  });
}

/** Keys on a keyboard. */
export function keyboardTexture() {
  return texture("keyboard", 256, 80, (ctx, w, h) => {
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#f8fafc";
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 15; col++) {
        ctx.fillRect(4 + col * 16.8, 4 + row * 15, 14, 12);
      }
    }
  });
}

/** Soft round glow used to highlight a desk on the floor. */
export function glowTexture() {
  return texture("glow", 256, 256, (ctx, w, h) => {
    const gradient = ctx.createRadialGradient(
      w / 2,
      h / 2,
      0,
      w / 2,
      h / 2,
      w / 2,
    );
    gradient.addColorStop(0, "rgba(255,255,255,0.9)");
    gradient.addColorStop(0.6, "rgba(255,255,255,0.35)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
  });
}

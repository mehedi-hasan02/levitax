import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { MathUtils, Spherical, Vector3, type PerspectiveCamera } from "three";

import type { Vec3 } from "../office-plan";

/** A camera standing just inside the entrance, under the ceiling. */
const EYE_NEAR = 10.2;
const EYE_FAR = 11.6;
const EYE_HEIGHT = 3.1;
const HOME = new Vector3(0.2, -1.2, -1.5);
const WIDE_VIEW = MathUtils.degToRad(88);

const eye = new Vector3();
const target = new Vector3();
const focusPoint = new Vector3();
const direction = new Vector3();
const spherical = new Spherical();

type Look = {
  yaw: number;
  pitch: number;
  zoom: number;
  dragging: boolean;
  x: number;
  y: number;
  yawLimit: number;
};

/**
 * Drag to look around, scroll to zoom. When a colleague is helping, the camera
 * turns part of the way toward their desk.
 */
export function CameraRig({ focus }: { focus: Vec3 | null }) {
  const element = useThree((state) => state.gl.domElement);
  const look = useRef<Look>({
    yaw: 0,
    pitch: 0,
    zoom: 1,
    dragging: false,
    x: 0,
    y: 0,
    yawLimit: 0.45,
  });
  const view = useRef({ yaw: 0, pitch: 0, zoom: 1, target: HOME.clone() });

  useEffect(() => {
    const state = look.current;
    function down(event: PointerEvent) {
      state.dragging = true;
      state.x = event.clientX;
      state.y = event.clientY;
    }
    function move(event: PointerEvent) {
      if (!state.dragging) return;
      state.yaw = MathUtils.clamp(
        state.yaw + (event.clientX - state.x) * 0.0028,
        -state.yawLimit,
        state.yawLimit,
      );
      state.pitch = MathUtils.clamp(
        state.pitch + (event.clientY - state.y) * 0.002,
        -0.14,
        0.16,
      );
      state.x = event.clientX;
      state.y = event.clientY;
    }
    function up() {
      state.dragging = false;
    }
    function wheel(event: WheelEvent) {
      state.zoom = MathUtils.clamp(state.zoom + event.deltaY * 0.0006, 0.55, 1);
    }
    element.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    element.addEventListener("wheel", wheel, { passive: true });
    return () => {
      element.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      element.removeEventListener("wheel", wheel);
    };
  }, [element]);

  useFrame(({ camera, size }, delta) => {
    const lens = camera as PerspectiveCamera;
    const wanted = look.current;
    const current = view.current;
    const ease = 1 - Math.exp(-delta * 4);

    const aspect = size.width / Math.max(size.height, 1);
    const fitFov = 2 * Math.atan(Math.tan(WIDE_VIEW / 2) / aspect);
    const baseFov = MathUtils.clamp(
      fitFov,
      MathUtils.degToRad(48),
      MathUtils.degToRad(78),
    );
    const seen = 2 * Math.atan(Math.tan(baseFov / 2) * aspect);
    const wide = MathUtils.clamp((aspect - 0.9) / 0.6, 0, 1);
    eye.set(HOME.x, EYE_HEIGHT, MathUtils.lerp(EYE_FAR, EYE_NEAR, wide));
    const tilt = Math.max(0, (baseFov - MathUtils.degToRad(62)) / 5);
    wanted.yawLimit = 0.45 + Math.max(0, (WIDE_VIEW - seen) / 2);

    target.copy(HOME);
    if (focus) {
      focusPoint.set(focus[0], 0.4, focus[2]);
      target.lerp(focusPoint, 0.12);
    }
    current.target.lerp(target, 1 - Math.exp(-delta * 2));
    current.yaw += (wanted.yaw - current.yaw) * ease;
    current.pitch += (wanted.pitch - current.pitch) * ease;
    current.zoom += (wanted.zoom - current.zoom) * ease;

    direction.copy(current.target).sub(eye);
    spherical.setFromVector3(direction);
    spherical.theta += current.yaw;
    spherical.phi = MathUtils.clamp(
      spherical.phi - current.pitch + tilt,
      0.6,
      2.2,
    );
    direction.setFromSpherical(spherical);

    lens.position.copy(eye);
    lens.lookAt(target.copy(eye).add(direction));

    const fov = MathUtils.radToDeg(baseFov) * current.zoom;
    if (Math.abs(lens.fov - fov) > 0.01) {
      lens.fov = fov;
      lens.updateProjectionMatrix();
    }
  });

  return null;
}

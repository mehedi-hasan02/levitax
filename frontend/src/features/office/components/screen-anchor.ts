import type { Camera, Vector3 } from "three";

/** Pins a DOM overlay to a 3D point, hiding it when the point is behind the camera. */
export function pinToPoint(
  element: HTMLElement,
  point: Vector3,
  camera: Camera,
  size: { width: number; height: number },
  shift: string,
) {
  point.project(camera);
  if (point.z > 1 || Math.abs(point.x) > 1.3 || Math.abs(point.y) > 1.3) {
    element.style.transform = "translate3d(-9999px, 0, 0)";
    return;
  }
  const x = ((point.x + 1) / 2) * size.width;
  const y = ((1 - point.y) / 2) * size.height;
  element.style.transform = `translate3d(${x}px, ${y}px, 0) ${shift}`;
}

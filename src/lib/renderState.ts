/**
 * Shared camera/render state that the rAF loop writes and consumers read
 * imperatively (canvas uniforms, rail marker) — never React state.
 */
import { createRoomStore } from "./store";

export type CameraState = {
  depthP: number;
  targetP: number;
  yaw: number;
  pitch: number;
  pointerSpeed: number;
};

export const camera: CameraState = {
  depthP: 0,
  targetP: 0,
  yaw: 0,
  pitch: 0,
  pointerSpeed: 0,
};

export const roomStore = createRoomStore();

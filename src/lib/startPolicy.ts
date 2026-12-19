/**
 * Start policy for the WebGL renderer (tested).
 * - never under reduced motion or without WebGL2
 * - on desktop (corridor mode) starts on requestIdleCallback
 * - on touch or narrow screens only after the "Turn the lights on" pill
 */

export type Device = {
  reducedMotion: boolean;
  webgl2: boolean;
  corridorMode: boolean;
  touch: boolean;
  lightsOn: boolean;
  idleCallbackFired: boolean;
};

export type StartDecision = { start: boolean; reason: string };

export function shouldStartRenderer(device: Device): StartDecision {
  if (device.reducedMotion) return { start: false, reason: "reduced-motion" };
  if (!device.webgl2) return { start: false, reason: "no-webgl2" };
  if (device.corridorMode) {
    return device.idleCallbackFired
      ? { start: true, reason: "corridor-idle" }
      : { start: false, reason: "corridor-waiting-idle" };
  }
  return device.lightsOn
    ? { start: true, reason: "flow-lights-on" }
    : { start: false, reason: "flow-waiting-pill" };
}

/** Corridor mode media query, mirrored by the inline <head> script. */
export const CORRIDOR_MQ = "(min-width: 900px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)";

/** In flow mode with WebGL on, the shader draws a flat field of the room in view. */
export const FLAT_FIELD = true;

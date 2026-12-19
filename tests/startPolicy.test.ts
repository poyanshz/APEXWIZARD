import { describe, expect, it } from "vitest";
import { shouldStartRenderer, type Device } from "@/lib/startPolicy";

const device = (over: Partial<Device>): Device => ({
  reducedMotion: false,
  webgl2: true,
  corridorMode: true,
  touch: false,
  lightsOn: false,
  idleCallbackFired: true,
  ...over,
});

describe("start policy", () => {
  it("never starts under reduced motion", () => {
    expect(shouldStartRenderer(device({ reducedMotion: true }))).toEqual({
      start: false,
      reason: "reduced-motion",
    });
  });

  it("never starts without WebGL2", () => {
    expect(shouldStartRenderer(device({ webgl2: false }))).toEqual({
      start: false,
      reason: "no-webgl2",
    });
  });

  it("starts on desktop on requestIdleCallback", () => {
    expect(shouldStartRenderer(device({}))).toEqual({ start: true, reason: "corridor-idle" });
    expect(shouldStartRenderer(device({ idleCallbackFired: false }))).toEqual({
      start: false,
      reason: "corridor-waiting-idle",
    });
  });

  it("on touch or narrow screens waits for the lights-on pill", () => {
    const flow = device({ corridorMode: false, touch: true, idleCallbackFired: false });
    expect(shouldStartRenderer(flow)).toEqual({ start: false, reason: "flow-waiting-pill" });
    expect(shouldStartRenderer({ ...flow, lightsOn: true })).toEqual({
      start: true,
      reason: "flow-lights-on",
    });
  });
});

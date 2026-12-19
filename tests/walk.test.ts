import { describe, expect, it } from "vitest";
import {
  DWELL_FRACTION,
  GHOST_OPACITY,
  POINTER_PITCH_MAX,
  POINTER_YAW_MAX,
  STRIDE_VH,
  TRACK_VH,
  cameraAt,
  easeToward,
  planeOpacity,
  revealAfter,
  smootherstep,
  stationScrollVh,
} from "@/lib/walk";

describe("cameraAt", () => {
  it("dwells for the first 30% of a stride", () => {
    expect(cameraAt(0)).toBe(0);
    expect(cameraAt(STRIDE_VH * DWELL_FRACTION)).toBe(0);
    expect(cameraAt(STRIDE_VH * 0.15)).toBe(0);
  });

  it("walks to the next station over the remaining 70% with smootherstep", () => {
    expect(cameraAt(STRIDE_VH)).toBe(2.6);
    expect(cameraAt(STRIDE_VH * 2)).toBe(5.2);
    const mid = cameraAt(STRIDE_VH * (DWELL_FRACTION + 0.7 * 0.5));
    expect(mid).toBeCloseTo(2.6 * smootherstep(0.5), 6);
    expect(mid).toBeCloseTo(1.3, 6);
  });

  it("is monotonic and settles on the last station at the end of the track", () => {
    let prev = -1;
    for (let s = 0; s <= TRACK_VH; s += 4) {
      const d = cameraAt(s);
      expect(d).toBeGreaterThanOrEqual(prev - 1e-9);
      prev = d;
    }
    expect(cameraAt(TRACK_VH)).toBeCloseTo(18.2, 6);
  });

  it("stationScrollVh inverts cameraAt at station marks", () => {
    for (let i = 0; i < 8; i++) {
      expect(cameraAt(stationScrollVh(i))).toBeCloseTo(i * 2.6, 6);
    }
  });
});

describe("easeToward", () => {
  it("eases with 1 − e^(−9·dt)", () => {
    expect(easeToward(0, 10, 0)).toBe(0);
    expect(easeToward(0, 10, 0.1)).toBeCloseTo(10 * (1 - Math.exp(-0.9)), 6);
    expect(easeToward(0, 10, 1)).toBeCloseTo(10 * (1 - Math.exp(-9)), 6);
  });
});

describe("planeOpacity", () => {
  it("is solid from 0.8 to 2.6 P", () => {
    expect(planeOpacity(0.8)).toBe(1);
    expect(planeOpacity(1)).toBe(1);
    expect(planeOpacity(2.6)).toBe(1);
  });

  it("dissolves between 0.8 and 0.35 as you walk through", () => {
    expect(planeOpacity(0.35)).toBe(0);
    expect(planeOpacity(0)).toBe(0);
    expect(planeOpacity(0.575)).toBeCloseTo(0.5, 6);
  });

  it("shows a 0.28 ghost from 3.4 to 4.6 P and fades out by 6 P", () => {
    expect(planeOpacity(3.4)).toBeCloseTo(GHOST_OPACITY, 6);
    expect(planeOpacity(4.6)).toBeCloseTo(GHOST_OPACITY, 6);
    expect(planeOpacity(2.6)).toBe(1);
    expect(planeOpacity(3)).toBeLessThan(1);
    expect(planeOpacity(3)).toBeGreaterThan(GHOST_OPACITY);
    expect(planeOpacity(5.3)).toBeCloseTo(GHOST_OPACITY / 2, 6);
    expect(planeOpacity(6)).toBe(0);
    expect(planeOpacity(9)).toBe(0);
  });
});

describe("revealAfter", () => {
  it("waits until the plaque has dissolved", () => {
    const plaque = 2.6 * 1;
    expect(revealAfter(plaque, plaque)).toBe(true);
    expect(revealAfter(plaque, 0)).toBe(false);
    expect(revealAfter(plaque, plaque - 0.79)).toBe(true);
  });
});

describe("pointer look", () => {
  it("is small on fine pointers", () => {
    expect(POINTER_YAW_MAX).toBe(0.05);
    expect(POINTER_PITCH_MAX).toBe(0.035);
  });
});

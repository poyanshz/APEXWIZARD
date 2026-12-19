import { describe, expect, it } from "vitest";
import {
  SCORE_HUE_STEPS,
  SCORE_L_STOPS,
  SCORE_PRESETS,
  dominantWavelength,
  gamutClamp,
  oklchToLinear,
  scoreReadout,
  scoreStops,
} from "@/lib/score";

describe("score stops", () => {
  it("use L 0.14/0.34/0.64/0.90 and hue +0/+18/+38/+70", () => {
    expect([...SCORE_L_STOPS]).toEqual([0.14, 0.34, 0.64, 0.9]);
    expect([...SCORE_HUE_STEPS]).toEqual([0, 18, 38, 70]);
  });

  it("walk the hue from the dial", () => {
    const stops = scoreStops(200);
    expect(stops.map((s) => Math.round(s.h))).toEqual([200, 218, 238, 270]);
  });

  it("clamp to sRGB gamut", () => {
    const stops = scoreStops(30, 0.4);
    for (const s of stops) {
      const [r, g, b] = oklchToLinear(s);
      expect(r).toBeGreaterThanOrEqual(0);
      expect(r).toBeLessThanOrEqual(1);
      expect(g).toBeGreaterThanOrEqual(0);
      expect(g).toBeLessThanOrEqual(1);
      expect(b).toBeGreaterThanOrEqual(0);
      expect(b).toBeLessThanOrEqual(1);
    }
    const wild = gamutClamp({ l: 0.9, c: 0.5, h: 30 });
    expect(wild.c).toBeLessThan(0.5);
  });

  it("has the four presets", () => {
    expect(Object.keys(SCORE_PRESETS).sort()).toEqual(["Ember", "Glacier", "Moss", "Orchid"]);
  });
});

describe("dominantWavelength", () => {
  it("follows the hue anchors", () => {
    expect(dominantWavelength(30)).toBe(620);
    expect(dominantWavelength(65)).toBe(595);
    expect(dominantWavelength(100)).toBe(575);
    expect(dominantWavelength(145)).toBe(530);
    expect(dominantWavelength(195)).toBe(490);
    expect(dominantWavelength(265)).toBe(465);
    expect(dominantWavelength(300)).toBe(420);
    expect(dominantWavelength(47)).toBe(608);
  });

  it("falls back to the purple line outside the anchors", () => {
    expect(dominantWavelength(0)).toBe("purple line");
    expect(dominantWavelength(350)).toBe("purple line");
    expect(dominantWavelength(310)).toBe("purple line");
  });
});

describe("scoreReadout", () => {
  it("reads like 528 nm · drift 0.30 · bloom 46%", () => {
    expect(scoreReadout(147.5, 30, 46)).toBe("528 nm · drift 0.30 · bloom 46%");
    expect(scoreReadout(320, 0, 0)).toBe("purple line · drift 0.00 · bloom 0%");
  });
});

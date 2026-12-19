/**
 * OKLCH colour maths for The Score Room.
 * OKLCH → linear sRGB via OKLab (Björn Ottosson), with gamut clamping by
 * chroma reduction.
 */

export type Oklch = { l: number; c: number; h: number };

/** OKLab → linear sRGB. */
function oklabToLinearSrgb(L: number, a: number, b: number): [number, number, number] {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

function clamp01(x: number): number {
  return Math.min(1, Math.max(0, x));
}

/** Reduce chroma (binary search) until the colour sits inside sRGB gamut. */
export function gamutClamp(ch: Oklch): Oklch {
  const c = { l: clamp01(ch.l), c: Math.max(0, ch.c), h: ((ch.h % 360) + 360) % 360 };
  if (inGamut(c)) return c;
  let lo = 0;
  let hi = c.c;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (inGamut({ ...c, c: mid })) lo = mid;
    else hi = mid;
  }
  return { ...c, c: lo };
}

function inGamut(ch: Oklch): boolean {
  const hRad = (ch.h * Math.PI) / 180;
  const [r, g, b] = oklabToLinearSrgb(ch.l, ch.c * Math.cos(hRad), ch.c * Math.sin(hRad));
  const eps = 1e-4;
  return r >= -eps && r <= 1 + eps && g >= -eps && g <= 1 + eps && b >= -eps && b <= 1 + eps;
}

/** OKLCH → linear-light sRGB triplet in [0, 1] (shader-ready). */
export function oklchToLinear(ch: Oklch): [number, number, number] {
  const clamped = gamutClamp(ch);
  const hRad = (clamped.h * Math.PI) / 180;
  const [r, g, b] = oklabToLinearSrgb(
    clamped.l,
    clamped.c * Math.cos(hRad),
    clamped.c * Math.sin(hRad),
  );
  return [clamp01(r), clamp01(g), clamp01(b)];
}

/**
 * The four wall stops, built in OKLCH:
 * L fixed at 0.14 / 0.34 / 0.64 / 0.90, hue walked +0 / +18 / +38 / +70.
 */
export const SCORE_L_STOPS = [0.14, 0.34, 0.64, 0.9] as const;
export const SCORE_HUE_STEPS = [0, 18, 38, 70] as const;

export function scoreStops(hue: number, chroma = 0.12): Oklch[] {
  return SCORE_L_STOPS.map((l, i) =>
    gamutClamp({ l, c: chroma * (0.6 + 0.4 * (i / (SCORE_L_STOPS.length - 1))), h: hue + SCORE_HUE_STEPS[i] }),
  );
}

/** Preset base hues. */
export const SCORE_PRESETS = { Orchid: 305, Glacier: 220, Moss: 145, Ember: 45 } as const;
export type ScorePreset = keyof typeof SCORE_PRESETS;

/** Score dial ranges. */
export const HUE_RANGE = [0, 359] as const;
export const DRIFT_RANGE = [0, 100] as const;
export const BLOOM_RANGE = [0, 100] as const;

/** Hue → dominant wavelength anchors (nm). Anything outside is "purple line". */
export const WAVELENGTH_ANCHORS: ReadonlyArray<readonly [number, number]> = [
  [30, 620],
  [65, 595],
  [100, 575],
  [145, 530],
  [195, 490],
  [265, 465],
  [300, 420],
];

export function dominantWavelength(hue: number): number | "purple line" {
  const h = ((hue % 360) + 360) % 360;
  if (h < WAVELENGTH_ANCHORS[0][0] || h > WAVELENGTH_ANCHORS[WAVELENGTH_ANCHORS.length - 1][0]) {
    return "purple line";
  }
  for (let i = 0; i < WAVELENGTH_ANCHORS.length - 1; i++) {
    const [h0, w0] = WAVELENGTH_ANCHORS[i];
    const [h1, w1] = WAVELENGTH_ANCHORS[i + 1];
    if (h >= h0 && h <= h1) return Math.round(w0 + ((w1 - w0) * (h - h0)) / (h1 - h0));
  }
  return "purple line";
}

/** Readout line, e.g. "528 nm · drift 0.30 · bloom 46%". */
export function scoreReadout(hue: number, drift: number, bloom: number): string {
  const wl = dominantWavelength(hue);
  const wlLabel = typeof wl === "number" ? `${wl} nm` : wl;
  return `${wlLabel} · drift ${(drift / 100).toFixed(2)} · bloom ${Math.round(bloom)}%`;
}

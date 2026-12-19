/**
 * The walk: pure functions describing camera motion and plane dissolve curves.
 */

/** smootherstep, the walk easing. */
export function smootherstep(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x * x * x * (x * (x * 6 - 15) + 10);
}

/** Fraction of each station stride spent dwelling on the plaque before walking on. */
export const DWELL_FRACTION = 0.3;

/** Station stride in scroll vh (mirrors geometry.STATION_STRIDE_VH). */
export const STRIDE_VH = 160;

/** Total scrollable height in vh (7 strides + the settled final viewport). */
export const TRACK_VH = 7 * STRIDE_VH + 100;

export const STATION_COUNT = 8;

/**
 * Camera depth in P for a scroll position (in vh units).
 * Per stride: the first 30% dwells on the station, the rest walks to the
 * next with smootherstep. Rooms are 2.6 P apart.
 */
export function cameraAt(scrollVh: number): number {
  const stride = scrollVh / STRIDE_VH;
  const i = Math.floor(stride);
  const f = stride - i;
  const clamped = Math.min(i, STATION_COUNT - 1);
  if (f <= DWELL_FRACTION) return clamped * 2.6;
  const t = (f - DWELL_FRACTION) / (1 - DWELL_FRACTION);
  const walked = Math.min(i + 1, STATION_COUNT - 1);
  return clamped * 2.6 + (walked - clamped) * 2.6 * smootherstep(t);
}

/** Rendered depth eases toward the target: 1 − e^(−9·dt). */
export function easeToward(current: number, target: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-9 * dt));
}

/** Pointer look offsets, radians, fine pointers only. */
export const POINTER_YAW_MAX = 0.05;
export const POINTER_PITCH_MAX = 0.035;

/** Scroll offset (vh) that lands the camera on station i. */
export function stationScrollVh(i: number): number {
  return i * STRIDE_VH;
}

/**
 * Plane opacity by distance to the camera, in P.
 * - solid 1 from 0.8 to 2.6
 * - dissolving 1 → 0 between 0.8 and 0.35 (walking through it)
 * - 1 → 0.28 between 2.6 and 3.4, ghost 0.28 from 3.4 to 4.6 (next room
 *   seen through the door)
 * - 0.28 → 0 between 4.6 and 6; gone past 6
 */
export function planeOpacity(distanceP: number): number {
  const d = distanceP;
  if (d < 0.35) return 0;
  if (d < 0.8) return (d - 0.35) / (0.8 - 0.35);
  if (d <= 2.6) return 1;
  if (d < 3.4) return 1 + ((0.28 - 1) * (d - 2.6)) / (3.4 - 2.6);
  if (d <= 4.6) return 0.28;
  if (d < 6) return 0.28 * (1 - (d - 4.6) / (6 - 4.6));
  return 0;
}

/** Opacity curve for the far ghost door reveal. */
export const GHOST_OPACITY = 0.28;

/**
 * Wall labels in the wide rooms wait until their plaque has dissolved:
 * they reveal once the camera is closer than the plaque dissolve end (0.8 P)
 * minus a small delay expressed as distance already walked past the plaque.
 */
export function revealAfter(plaqueDistanceP: number, cameraDepthP: number): boolean {
  return plaqueDistanceP - cameraDepthP < 0.8;
}

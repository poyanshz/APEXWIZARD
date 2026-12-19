/**
 * Corridor geometry, in CSS px / vh units, y down, z toward the viewer.
 * Mirrored as CSS custom properties on the world element (see globals.css).
 *
 * fov 55° → P = 50 / tan(27.5°) = 96.05 vh (perspective length, in vh).
 */
export const FOV_DEG = 55;
export const P_VH = 96.05;

/** Perspective length for the CSS stage, in vh (used as `perspective: calc(var(--nl-p) * 1vh)`). */
export const PERSPECTIVE_VH = P_VH;

/** Rooms are 2.6 P apart along z. */
export const ROOM_STRIDE_P = 2.6;

/** Each station stride in the scroll track: 1.6 × viewport height. */
export const STATION_STRIDE_VH = 160;

/** Scroll track: 7 strides of 160vh + one final 100vh of settled view. */
export const TRACK_VH = 7 * STATION_STRIDE_VH + 100;

/** Tunnel cross-section, in vh. Half-width is min(36vw, 66vh) — vw-dependent half lives in CSS. */
export const TUNNEL_CEILING_VH = -40;
export const TUNNEL_FLOOR_VH = 33;

/** Plaques sit 1 P in front of their station, reading at exactly 1:1. */
export const PLAQUE_AHEAD_P = 1.0;

/** Wall labels: 1.38 P in, on the opposite wall, turned ±24°. */
export const LABEL_AHEAD_P = 1.38;
export const LABEL_TURN_DEG = 24;

/** Doorways: 1.7 P in front of the station they open into. */
export const DOORWAY_AHEAD_P = 1.7;

/** The end wall closes the corridor 2.4 P behind the Exit plaque. */
export const END_WALL_BEHIND_P = 2.4;

/** Total stations: Foyer, I–VI, Exit. */
export const STATION_COUNT = 8;

/** 7.2 m of corridor per room, for the depth readout. */
export const METERS_PER_ROOM = 7.2;

/** The world transform written per frame (JS writes only this). */
export function worldTransform(camZP: number, pitch: number, yaw: number): string {
  return `translateZ(var(--nl-p)) rotateX(${pitch}rad) rotateY(${yaw}rad) translate3d(0, 0, ${(-camZP * P_VH).toFixed(2)}vh)`;
}

/** z position (in P) of station i along the corridor (camera walks toward −z). */
export function stationZP(i: number): number {
  return i * ROOM_STRIDE_P;
}

/** Nearest station index for a camera depth (in P). */
export function roomAtDepth(camZP: number): number {
  const raw = Math.round(camZP / ROOM_STRIDE_P);
  return Math.min(STATION_COUNT - 1, Math.max(0, raw));
}

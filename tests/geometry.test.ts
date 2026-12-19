import { describe, expect, it } from "vitest";
import {
  DOORWAY_AHEAD_P,
  END_WALL_BEHIND_P,
  FOV_DEG,
  LABEL_AHEAD_P,
  LABEL_TURN_DEG,
  P_VH,
  ROOM_STRIDE_P,
  STATION_COUNT,
  TRACK_VH,
  TUNNEL_CEILING_VH,
  TUNNEL_FLOOR_VH,
  roomAtDepth,
  stationZP,
  worldTransform,
} from "@/lib/geometry";
import { PERSPECTIVE_VH } from "@/lib/geometry";

describe("geometry", () => {
  it("fov 55° gives P = 96.05 vh", () => {
    expect(FOV_DEG).toBe(55);
    const p = 50 / Math.tan(((FOV_DEG / 2) * Math.PI) / 180);
    expect(p).toBeCloseTo(96.046, 2);
    expect(P_VH).toBeCloseTo(96.05, 2);
    expect(PERSPECTIVE_VH).toBe(P_VH);
  });

  it("rooms are 2.6 P apart and stations run F…E", () => {
    expect(ROOM_STRIDE_P).toBe(2.6);
    expect(STATION_COUNT).toBe(8);
    expect(stationZP(0)).toBe(0);
    expect(stationZP(7)).toBeCloseTo(18.2, 5);
  });

  it("track is 7 × 160vh + 100vh", () => {
    expect(TRACK_VH).toBe(1220);
  });

  it("tunnel is ceiling −40 vh, floor +33 vh", () => {
    expect(TUNNEL_CEILING_VH).toBe(-40);
    expect(TUNNEL_FLOOR_VH).toBe(33);
  });

  it("plaque/label/door/end-wall offsets match the brief", () => {
    expect(LABEL_AHEAD_P).toBe(1.38);
    expect(LABEL_TURN_DEG).toBe(24);
    expect(DOORWAY_AHEAD_P).toBe(1.7);
    expect(END_WALL_BEHIND_P).toBe(2.4);
  });

  it("the depth custom property is named --nl-depth, not --nl-a…d", () => {
    const t = worldTransform(2.6, 0, 0);
    expect(t).toContain("--nl-p");
    expect(t).not.toMatch(/--nl-a|--nl-b|--nl-c|--nl-d/);
  });

  it("world transform walks toward −z and includes pitch then yaw", () => {
    const t = worldTransform(5.2, 0.02, -0.05);
    expect(t).toContain("rotateX(0.02rad)");
    expect(t).toContain("rotateY(-0.05rad)");
    expect(t).toMatch(/translate3d\(0, 0, -[0-9.]+vh\)/);
  });

  it("roomAtDepth clamps to the house", () => {
    expect(roomAtDepth(0)).toBe(0);
    expect(roomAtDepth(2.6)).toBe(1);
    expect(roomAtDepth(2.65)).toBe(1);
    expect(roomAtDepth(18.2)).toBe(7);
    expect(roomAtDepth(99)).toBe(7);
    expect(roomAtDepth(-5)).toBe(0);
  });
});

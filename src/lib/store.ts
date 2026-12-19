/**
 * Room store: a tiny external store that emits only when the nearest room
 * changes. React reads it with useSyncExternalStore; nothing re-renders per
 * frame.
 */
import { roomAtDepth } from "./geometry";

type Listener = () => void;

export type RoomStore = {
  subscribe: (fn: Listener) => () => void;
  getSnapshot: () => number;
  set: (depthP: number) => void;
};

export function createRoomStore(): RoomStore {
  let current = 0;
  const listeners = new Set<Listener>();
  return {
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    getSnapshot() {
      return current;
    },
    set(depthP) {
      const next = roomAtDepth(depthP);
      if (next !== current) {
        current = next;
        listeners.forEach((fn) => fn());
      }
    },
  };
}

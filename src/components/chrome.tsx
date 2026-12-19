"use client";

import { useSyncExternalStore } from "react";
import { roomStore } from "@/lib/renderState";
import { STATIONS } from "@/lib/rooms";
import { METERS_PER_ROOM, ROOM_STRIDE_P } from "@/lib/geometry";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="nl-logo">
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path d="M5 21V10a7 7 0 0 1 14 0v11" fill="none" stroke="var(--lumen)" strokeWidth="1.6" />
        <ellipse cx="12" cy="20" rx="5" ry="1.4" fill="var(--glow)" opacity="0.85" />
        <circle cx="12" cy="13" r="1.1" fill="var(--glow)" />
      </svg>
      {!compact && <span className="nl-logo-word">NOCTILUCA</span>}
    </span>
  );
}

export function TopBar() {
  const room = useSyncExternalStore(roomStore.subscribe, roomStore.getSnapshot, roomStore.getSnapshot);
  return (
    <header className="nl-topbar">
      <a href="#nl-foyer" className="nl-topbar-brand" aria-label="Noctiluca — back to the foyer">
        <Logo />
      </a>
      <nav className="nl-roomlinks" aria-label="Rooms">
        {STATIONS.map((s, i) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            aria-current={room === i ? "location" : undefined}
            title={s.name}
          >
            {s.numeral}
          </a>
        ))}
      </nav>
      <a className="nl-btn nl-btn-solid" href="#nl-visit">
        Book entry
      </a>
    </header>
  );
}

export function DepthRail() {
  const room = useSyncExternalStore(roomStore.subscribe, roomStore.getSnapshot, roomStore.getSnapshot);
  const st = STATIONS[room];
  return (
    <aside className="nl-rail" aria-hidden="true">
      <div className="nl-rail-ticks">
        {STATIONS.map((s) => (
          <span key={s.id} data-tick={s.numeral} />
        ))}
      </div>
      <div className="nl-rail-marker" id="nl-rail-marker" />
      <div className="nl-rail-readout mono" id="nl-rail-readout">
        {`${st.numeral} · ${st.name} / ${((room * ROOM_STRIDE_P * METERS_PER_ROOM) / ROOM_STRIDE_P).toFixed(1)} m`}
      </div>
    </aside>
  );
}

"use client";

import { useSyncExternalStore } from "react";
import { roomStore } from "@/lib/renderState";
import { STATIONS } from "@/lib/rooms";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="nl-logo">
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <rect x="1" y="1" width="22" height="22" rx="6" fill="var(--lumen)" opacity="0.08" />
        <path d="M12 4l7 15H5z" fill="none" stroke="var(--glow)" strokeWidth="1.6" strokeLinejoin="round" />
        <ellipse cx="12" cy="19" rx="4" ry="1.1" fill="var(--glow)" opacity="0.85" />
        <circle cx="12" cy="13.5" r="1" fill="var(--glow)" />
      </svg>
      {!compact && <span className="nl-logo-word">APEX INT.</span>}
    </span>
  );
}

export function TopBar() {
  const room = useSyncExternalStore(roomStore.subscribe, roomStore.getSnapshot, roomStore.getSnapshot);
  return (
    <header className="nl-topbar">
      <a href="#nl-foyer" className="nl-topbar-brand" aria-label="APEX INT. — بازگشت به ورودی">
        <Logo />
      </a>
      <nav className="nl-roomlinks" aria-label="اتاق‌ها">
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
        سفارش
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
        {`${st.numeral} · ${st.name} / ${((room * 2.6 * 7.2) / 2.6).toFixed(1)} m`}
      </div>
    </aside>
  );
}

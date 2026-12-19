"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import CorridorCanvas, { type CanvasHandle } from "./CorridorCanvas";
import { DepthRail, Logo, TopBar } from "./chrome";
import { ScoreDials, pushScoreStops } from "./ScoreDials";
import { VisitForm } from "./VisitForm";
import { EXIT_ROOM, FOYER, SCORE_ROOM, STATIONS, VISIT_ROOM } from "@/lib/rooms";
import { FIELD_NOTES } from "@/lib/rooms";
import {
  END_WALL_BEHIND_P,
  LABEL_AHEAD_P,
  LABEL_TURN_DEG,
  P_VH,
  ROOM_STRIDE_P,
  STATION_COUNT,
  TUNNEL_CEILING_VH,
  TUNNEL_FLOOR_VH,
  worldTransform,
} from "@/lib/geometry";
import {
  POINTER_PITCH_MAX,
  POINTER_YAW_MAX,
  cameraAt,
  easeToward,
  planeOpacity,
  stationScrollVh,
} from "@/lib/walk";
import { CORRIDOR_MQ, shouldStartRenderer } from "@/lib/startPolicy";
import { camera, roomStore, scoreState } from "@/lib/renderState";
import { oklchToLinear, scoreStops } from "@/lib/score";
import { stopsToLinear } from "@/lib/color";

function readMode(): "corridor" | "flow" {
  if (typeof document === "undefined") return "flow";
  return document.documentElement.dataset.nlMode === "corridor" ? "corridor" : "flow";
}

function hasWebGL2(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!c.getContext("webgl2");
  } catch {
    return false;
  }
}

function stationIndexFromHash(hash: string): number {
  const id = hash.replace(/^#/, "");
  return STATIONS.findIndex((s) => s.id === id);
}

function stationGradient(i: number): string {
  const [a, b, c, d] = STATIONS[i].light.stops;
  return (
    `radial-gradient(120% 90% at 50% 0%, ${c} 0%, transparent 60%),` +
    `linear-gradient(180deg, ${a} 0%, ${b} 45%, ${c} 78%, ${d} 100%)`
  );
}

/** All plane content in the world, in P units: z position and station. */
type PlaneSpec = { kind: "plaque" | "label" | "door" | "end"; station: number; offset: number };

const DOOR_LINTELS: Array<{ numeral: string; name: string }> = STATIONS.slice(1).map((s) => ({
  numeral: s.numeral,
  name: s.name,
}));

export default function NoctilucaClient() {
  const [mode, setMode] = useState<"corridor" | "flow">("flow");
  const [webgl2, setWebgl2] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [lightsOn, setLightsOn] = useState(false);
  const [started, setStarted] = useState(false);

  const worldRef = useRef<HTMLDivElement | null>(null);
  const posterRef = useRef<HTMLDivElement | null>(null);
  const markerRef = useRef<HTMLSpanElement | null>(null);
  const liveRef = useRef<HTMLParagraphElement | null>(null);
  const canvasRef = useRef<CanvasHandle | null>(null);
  const planesRef = useRef<Array<{ el: HTMLElement; zP: number }> | null>(null);
  const pointer = useRef({ x: 0, y: 0, tx: 0, ty: 0, speed: 0, lastX: 0, lastY: 0 });

  // mode + device detection
  useEffect(() => {
    setMode(readMode());
    setWebgl2(hasWebGL2());
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  // build the plane registry once the world is mounted
  useEffect(() => {
    const world = worldRef.current;
    if (!world) return;
    planesRef.current = Array.from(world.querySelectorAll<HTMLElement>("[data-z]")).map((el) => ({
      el,
      zP: Number(el.dataset.z),
    }));
  }, [mode]);

  // deep links + hashchange + #nl-* click interception
  useEffect(() => {
    const goToHash = (hash: string, smooth: boolean) => {
      const i = stationIndexFromHash(hash);
      if (i < 0) return;
      window.scrollTo({
        top: (stationScrollVh(i) / 100) * window.innerHeight,
        behavior: smooth && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "auto",
      });
    };
    if (window.location.hash) goToHash(window.location.hash, false);
    const onHash = () => goToHash(window.location.hash, true);
    window.addEventListener("hashchange", onHash);
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest?.('a[href^="#nl-"]') as HTMLAnchorElement | null;
      if (!a) return;
      const i = stationIndexFromHash(a.getAttribute("href") || "");
      if (i < 0) return;
      e.preventDefault();
      history.pushState(null, "", a.getAttribute("href")!);
      goToHash(a.getAttribute("href")!, true);
    };
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("hashchange", onHash);
      document.removeEventListener("click", onClick);
    };
  }, []);

  // focus walks the camera
  useEffect(() => {
    const onFocusIn = (e: FocusEvent) => {
      const el = e.target as HTMLElement;
      const sec = el.closest?.("[data-station]") as HTMLElement | null;
      if (!sec) return;
      const i = Number(sec.dataset.station);
      window.scrollTo({
        top: (stationScrollVh(i) / 100) * window.innerHeight,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      });
    };
    document.addEventListener("focusin", onFocusIn);
    return () => document.removeEventListener("focusin", onFocusIn);
  }, []);

  // live region + topbar highlight on room change
  useEffect(() => {
    return roomStore.subscribe(() => {
      const st = STATIONS[roomStore.getSnapshot()];
      if (liveRef.current) liveRef.current.textContent = `${st.numeral} · ${st.name}`;
    });
  }, []);

  // score stops: initial upload + keep shader fed
  const uploadScore = useCallback(() => {
    const rooms: number[][] = [];
    for (let i = 0; i < STATION_COUNT; i++) {
      const src = i === SCORE_ROOM && scoreState.stopsLinear ? scoreState.stopsLinear : STATIONS[i].light.stops.map((s) => s);
      rooms.push(stopsToLinear(src as string[]));
    }
    // splice the score room's live OKLCH stops in linear space
    if (scoreState.stopsLinear) {
      rooms[SCORE_ROOM] = scoreState.stopsLinear.flat();
    }
    canvasRef.current?.setStops(new Float32Array(rooms.flat()));
  }, []);

  useEffect(() => {
    pushScoreStops(scoreState.hue, scoreState.drift, scoreState.bloom);
    uploadScore();
  }, [uploadScore]);

  // start policy: desktop starts on requestIdleCallback; flow waits for the pill
  useEffect(() => {
    if (reduced) return;
    const decision = shouldStartRenderer({
      reducedMotion: reduced,
      webgl2,
      corridorMode: mode === "corridor",
      touch: window.matchMedia("(pointer: coarse)").matches,
      lightsOn,
      idleCallbackFired: true,
    });
    if (!decision.start) return;
    const begin = () => {
      if (canvasRef.current?.ensure()) {
        setStarted(true);
        uploadScore();
      }
    };
    if (mode === "corridor" && "requestIdleCallback" in window) {
      const id = window.requestIdleCallback(begin, { timeout: 1200 });
      return () => window.cancelIdleCallback(id);
    }
    begin();
  }, [mode, webgl2, reduced, lightsOn, uploadScore]);

  // the one rAF loop
  useEffect(() => {
    if (mode !== "corridor" || !started) return;
    const root = document.documentElement;
    const world = worldRef.current;
    if (!world) return;

    const fine = window.matchMedia("(pointer: fine)").matches;
    const onPointer = (e: PointerEvent) => {
      if (!fine) return;
      pointer.current.tx = (e.clientX / window.innerWidth - 0.5) * 2 * POINTER_YAW_MAX;
      pointer.current.ty = (0.5 - e.clientY / window.innerHeight) * 2 * POINTER_PITCH_MAX;
      const dx = e.clientX - pointer.current.lastX;
      const dy = e.clientY - pointer.current.lastY;
      pointer.current.lastX = e.clientX;
      pointer.current.lastY = e.clientY;
      pointer.current.speed = Math.min(1, pointer.current.speed + (Math.hypot(dx, dy) / 40) * 0.25);
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const vh = window.innerHeight;
      const scrollVh = (window.scrollY / vh) * 100;
      camera.targetP = cameraAt(scrollVh);
      camera.depthP = easeToward(camera.depthP, camera.targetP, dt);
      camera.yaw += (pointer.current.tx - camera.yaw) * (1 - Math.exp(-9 * dt));
      camera.pitch += (pointer.current.ty - camera.pitch) * (1 - Math.exp(-9 * dt));
      pointer.current.speed *= Math.exp(-3 * dt);

      world.style.transform = worldTransform(camera.depthP, camera.pitch, camera.yaw);
      root.style.setProperty("--nl-depth", camera.depthP.toFixed(4));
      roomStore.set(camera.depthP);

      if (markerRef.current) {
        markerRef.current.style.top = `${(camera.depthP / ((STATION_COUNT - 1) * ROOM_STRIDE_P)) * 100}%`;
      }
      const st = STATIONS[Math.min(STATION_COUNT - 1, Math.round(camera.depthP / ROOM_STRIDE_P))];
      const readout = document.getElementById("nl-rail-readout");
      if (readout) {
        readout.textContent = `${st.numeral} · ${st.name} / ${((camera.depthP / ROOM_STRIDE_P) * 7.2).toFixed(1)} m`;
      }

      const planes = planesRef.current;
      if (planes) {
        for (const { el, zP } of planes) {
          const dist = camera.depthP - zP + 1.0; // planes sit 1 P ahead at their station anchor
          const op = planeOpacity(dist);
          el.style.opacity = String(op);
          el.style.pointerEvents = op < 0.05 ? "none" : "";
          el.dataset.dist = dist.toFixed(3);
        }
      }

      canvasRef.current?.render({
        time: now / 1000,
        camZVh: camera.depthP * P_VH,
        yaw: camera.yaw,
        pitch: camera.pitch,
        halfWVh: Math.min(window.innerWidth * 0.36, window.innerHeight * 0.66),
        pointerX: pointer.current.tx / POINTER_YAW_MAX,
        pointerY: pointer.current.ty / POINTER_PITCH_MAX,
        spark: pointer.current.speed,
        flat: false,
      });

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const onResize = () => canvasRef.current?.resize();
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointer);
    };
  }, [mode, started]);

  // poster crossfade when there is no renderer
  useEffect(() => {
    if (started || !webgl2 || reduced) {
      if (started && posterRef.current) posterRef.current.style.opacity = "0";
      return;
    }
    return roomStore.subscribe(() => {
      const i = roomStore.getSnapshot();
      if (posterRef.current) posterRef.current.style.background = stationGradient(i);
    });
  }, [started, webgl2, reduced]);

  // flow mode: keep the store + live region honest with an IntersectionObserver
  useEffect(() => {
    if (mode !== "flow") return;
    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-station]"));
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (!en.isIntersecting) continue;
          const i = Number((en.target as HTMLElement).dataset.station);
          roomStore.set(i * ROOM_STRIDE_P);
        }
      },
      { threshold: 0.4 },
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [mode]);

  const zOf = (station: number, offset: number) => -((station * ROOM_STRIDE_P - offset) * P_VH).toFixed(2) + "vh";

  const plaqueZ = (i: number) => zOf(i, 1.0);
  const labelZ = (i: number) => zOf(i, LABEL_AHEAD_P);
  const doorZ = (i: number) => zOf(i, 1.7);
  const endZ = zOf(EXIT_ROOM, -END_WALL_BEHIND_P);

  const sideX = (side: "left" | "right") =>
    side === "left" ? "calc(-1 * (var(--nl-halfw) - 13vh))" : "calc(var(--nl-halfw) - 13vh)";
  const oppositeX = (side: "left" | "right") =>
    side === "left" ? "calc(var(--nl-halfw) - 11vh)" : "calc(-1 * (var(--nl-halfw) - 11vh))";

  return (
    <>
      <div ref={posterRef} className="nl-poster" style={{ background: stationGradient(0) }} aria-hidden="true" />
      <CorridorCanvas ref={canvasRef} />
      <div className="nl-grain" aria-hidden="true" />

      <div className="nl-track">
        <div className="nl-stage">
          <div ref={worldRef} className="nl-world">
            {/* doorways: 1.7 P in front of every station after the foyer */}
            {STATIONS.slice(1).map((s, k) => {
              const i = k + 1;
              const [a, , c] = s.light.stops;
              return (
                <div key={`door-${s.id}`} className="nl-door" data-z={i * ROOM_STRIDE_P - 1.7} style={{ transform: `translate(-50%, -50%) translate3d(0, 0, ${doorZ(i)})` }} aria-hidden="true">
                  <span className="nl-door-slab nl-door-left" />
                  <span className="nl-door-slab nl-door-right" />
                  <span className="nl-door-slab nl-door-top" />
                  <span className="nl-door-reveal nl-door-reveal-left" style={{ background: `linear-gradient(180deg, ${a}, ${c})` }} />
                  <span className="nl-door-reveal nl-door-reveal-right" style={{ background: `linear-gradient(180deg, ${a}, ${c})` }} />
                  <span className="nl-door-reveal nl-door-soffit" style={{ background: a }} />
                  <span className="nl-lintel mono">
                    {s.numeral} · {s.name}
                  </span>
                </div>
              );
            })}

            {/* end wall */}
            <div className="nl-endwall" data-z={EXIT_ROOM * ROOM_STRIDE_P + END_WALL_BEHIND_P} style={{ transform: `translate(-50%, -50%) translate3d(0, 0, ${endZ})` }} aria-hidden="true" />

            {/* stations */}
            {STATIONS.map((s, i) => (
              <section key={s.id} id={s.id} data-station={i} className="nl-room" aria-label={`${s.numeral} · ${s.name}`}>
                {/* plaque */}
                <div
                  className={`nl-plaque ${i === FOYER ? "nl-plaque-hero" : ""} ${i === EXIT_ROOM ? "nl-plaque-exit" : ""}`}
                  data-z={i * ROOM_STRIDE_P}
                  style={{
                    transform: `translate(-50%, -50%) translate3d(${
                      i === FOYER || i === EXIT_ROOM ? "0" : sideX(s.side)
                    }, 0, ${plaqueZ(i)})`,
                  }}
                >
                  {i === FOYER && (
                    <>
                      <p className="nl-kicker mono">Estação Elevatória nº 4 · Lisboa</p>
                      <h1 className="nl-h1">
                        A house made of <em className="nl-gradient-text">moving light.</em>
                      </h1>
                      <p className="nl-lead">
                        Six rooms in a 1912 pumping station on the Tagus, each tuned to a light the sky
                        only makes for minutes. Walk the corridor; the walls do the telling.
                      </p>
                      <div className="nl-cta-row">
                        <a className="nl-btn nl-btn-solid" href="#nl-visit">
                          Book a timed entry
                        </a>
                        <a className="nl-btn nl-btn-ghost" href="#nl-blue-hour">
                          Walk in →
                        </a>
                      </div>
                      <p className="nl-facts mono">6 rooms · 43 m of corridor · ≈ 40 min · Tue–Sun 10:00–20:00</p>
                      <p className="nl-scroll-hint mono" aria-hidden="true">
                        Scroll to walk in ↓
                      </p>
                    </>
                  )}

                  {i >= 1 && i <= 4 && (
                    <>
                      <p className="nl-kicker mono">
                        {s.numeral} · {s.name}
                      </p>
                      <h2 className="nl-h2">
                        {
                          [
                            "The twenty minutes after the sun.",
                            "Curtains that answer the solar wind.",
                            "The sea, lit from inside.",
                            "The mountain keeps the sun after you lose it.",
                          ][i - 1]
                        }
                      </h2>
                    </>
                  )}

                  {i === SCORE_ROOM && (
                    <>
                      <p className="nl-kicker mono">V · The Score Room</p>
                      <h2 className="nl-h2">Compose the next room.</h2>
                      <ScoreDials onChange={pushScoreStops} />
                    </>
                  )}

                  {i === VISIT_ROOM && (
                    <>
                      <p className="nl-kicker mono">VI · Visit</p>
                      <h2 className="nl-h2">Come in from the street.</h2>
                      <p className="nl-hours mono">
                        Tue–Thu &amp; Sat–Sun 10:00–20:00 (last entry 19:20) · Fri to 23:00 (last entry 22:20) · closed Mon
                      </p>
                      <VisitForm />
                    </>
                  )}

                  {i === EXIT_ROOM && (
                    <>
                      <Logo />
                      <p className="nl-lead">The light keeps moving after you leave.</p>
                      <nav className="nl-footnav" aria-label="Footer">
                        <a href="#nl-foyer">Foyer</a>
                        <a href="#nl-blue-hour">Blue Hour</a>
                        <a href="#nl-aurora">Aurora</a>
                        <a href="#nl-noctiluca">Noctiluca</a>
                        <a href="#nl-score">Score</a>
                        <a href="#nl-visit">Visit</a>
                      </nav>
                      <p className="nl-facts mono">
                        Rua do Almada 12, Lisboa · © 2025 Noctiluca
                      </p>
                    </>
                  )}
                </div>

                {/* wall labels, opposite wall, ±24°; wide rooms' labels wait for their plaque */}
                {i >= 1 && i <= 4 && (
                  <div
                    className="nl-walllabel"
                    data-z={i * ROOM_STRIDE_P - (LABEL_AHEAD_P - 1)}
                    style={{
                      transform: `translate(-50%, -50%) translate3d(${oppositeX(s.side)}, 0, ${labelZ(i)}) rotateY(${
                        s.side === "left" ? LABEL_TURN_DEG : -LABEL_TURN_DEG
                      }deg)`,
                    }}
                  >
                    <p className="mono nl-walllabel-title">
                      {
                        [
                          "Civil twilight · sun 0° to −6° · ≈ 460 nm · Lisbon June 21:05–21:38",
                          "Green line 557.7 nm · red line 630.0 nm · trace Tromsø 10 May 2024",
                          "Noctiluca scintillans · ≈ 474 nm · 0.1 s flashes",
                          "≈ 610 nm · ≈ 400 km of atmosphere",
                        ][i - 1]
                      }
                    </p>
                    <div
                      className="nl-photo"
                      role="img"
                      aria-label={FIELD_NOTES[i - 1].label}
                      style={{ background: stationGradient(i) }}
                    >
                      <span className="mono">{FIELD_NOTES[i - 1].id}</span>
                    </div>
                  </div>
                )}

                {i === VISIT_ROOM && (
                  <div
                    className="nl-walllabel"
                    data-z={i * ROOM_STRIDE_P - (LABEL_AHEAD_P - 1)}
                    style={{
                      transform: `translate(-50%, -50%) translate3d(${oppositeX(s.side)}, 0, ${labelZ(i)}) rotateY(${
                        -LABEL_TURN_DEG
                      }deg)`,
                    }}
                  >
                    <p className="mono nl-walllabel-title">Estação Elevatória nº 4 · 1912 · bombas Bigod &amp; Garnier</p>
                    <div
                      className="nl-photo"
                      role="img"
                      aria-label={FIELD_NOTES[4].label}
                      style={{ background: stationGradient(i) }}
                    >
                      <span className="mono">{FIELD_NOTES[4].id}</span>
                    </div>
                  </div>
                )}
              </section>
            ))}
          </div>

          <TopBar />
          {mode === "corridor" && <DepthRail />}
          <p className="visually-hidden" aria-live="polite" ref={liveRef} />

          {!started && webgl2 && !reduced && mode === "flow" && (
            <button
              type="button"
              className="nl-pill mono"
              aria-pressed={lightsOn}
              onClick={() => setLightsOn(true)}
            >
              Turn the lights on
            </button>
          )}
        </div>
      </div>
    </>
  );
}

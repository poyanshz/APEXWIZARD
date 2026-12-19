"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import CorridorCanvas, { type CanvasHandle } from "./CorridorCanvas";
import { DepthRail, Logo, TopBar } from "./chrome";
import { QuickOrder } from "./QuickOrder";
import {
  CONTACT,
  EXIT_ROOM,
  FIELD_NOTES,
  FOYER,
  STATIONS,
  VISIT_ROOM,
  WORKS,
  WORKS_ROOM,
} from "@/lib/rooms";
import {
  END_WALL_BEHIND_P,
  LABEL_AHEAD_P,
  LABEL_TURN_DEG,
  P_VH,
  ROOM_STRIDE_P,
  STATION_COUNT,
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
import { shouldStartRenderer } from "@/lib/startPolicy";
import { camera, roomStore } from "@/lib/renderState";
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

  useEffect(() => {
    setMode(readMode());
    setWebgl2(hasWebGL2());
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    const world = worldRef.current;
    if (!world) return;
    planesRef.current = Array.from(world.querySelectorAll<HTMLElement>("[data-z]")).map((el) => ({
      el,
      zP: Number(el.dataset.z),
    }));
  }, [mode]);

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

  useEffect(() => {
    return roomStore.subscribe(() => {
      const st = STATIONS[roomStore.getSnapshot()];
      if (liveRef.current) liveRef.current.textContent = `${st.numeral} · ${st.name}`;
    });
  }, []);

  const uploadStops = useCallback(() => {
    const rooms: number[][] = [];
    for (let i = 0; i < STATION_COUNT; i++) {
      rooms.push(stopsToLinear(STATIONS[i].light.stops));
    }
    canvasRef.current?.setStops(new Float32Array(rooms.flat()));
  }, []);

  useEffect(() => {
    uploadStops();
  }, [uploadStops]);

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
        uploadStops();
      }
    };
    if (mode === "corridor" && "requestIdleCallback" in window) {
      const id = window.requestIdleCallback(begin, { timeout: 1200 });
      return () => window.cancelIdleCallback(id);
    }
    begin();
  }, [mode, webgl2, reduced, lightsOn, uploadStops]);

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
          const dist = camera.depthP - zP + 1.0;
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

  const ROOM_HEADLINES = [
    "",
    "اطلاعات تماس و کاتالوگ کسب‌وکارت با یک لمس باز می‌شود.",
    "سایت اختصاصی با فروشگاه، لندینگ پیج و QR کد برای کسب‌وکار تو.",
    "جذب مشتری، قابل شمارش — نه حدسی.",
    "پرداخت‌های بین‌المللی، بی‌دردسر.",
  ];

  const ROOM_LABELS = [
    "",
    "ISO 14443 · سازگار با iOS و اندروید · بدون اپ اضافه · تحویل یک روزه · از ۸۹۰ هزار تومان",
    "طراحی اختصاصی · فروشگاه با سبد خرید · QR برای هر محصول · حدود یک هفته تا تحویل",
    "QR تخفیف اختصاصی · ربات سفارش تلگرام · گزارش بازدید · کمپین جشنواره‌ای",
    "پرداخت بین‌المللی · اشتراک‌های خارجی · خرید و شارژ سریع · پشتیبانی فارسی",
  ];

  return (
    <>
      <div ref={posterRef} className="nl-poster" style={{ background: stationGradient(0) }} aria-hidden="true" />
      <CorridorCanvas ref={canvasRef} />
      <div className="nl-grain" aria-hidden="true" />

      <div className="nl-track">
        <div className="nl-stage">
          <div ref={worldRef} className="nl-world">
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

            <div className="nl-endwall" data-z={EXIT_ROOM * ROOM_STRIDE_P + END_WALL_BEHIND_P} style={{ transform: `translate(-50%, -50%) translate3d(0, 0, ${endZ})` }} aria-hidden="true" />

            {STATIONS.map((s, i) => (
              <section
                key={s.id}
                id={s.id}
                data-station={i}
                className="nl-room"
                aria-label={`${s.numeral} · ${s.name}`}
                style={{ "--nl-room-poster": stationGradient(i) } as React.CSSProperties}
              >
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
                      <p className="nl-kicker mono">APEX INT. · شیراز · مجتمع خلیج فارس، برج تجاری ۲</p>
                      <h1 className="nl-h1">
                        برای ارتباط، <em className="nl-gradient-text">یک لمس</em> کافی است.
                      </h1>
                      <p className="nl-lead">
                        کارت ویزیت NFC، سایت و فروشگاه، ویزاکارت و ابزارهای هوش مصنوعی — راهروی نور را قدم
                        بزن تا ببینی هر خدمت چطور کار می‌کند.
                      </p>
                      <div className="nl-cta-row">
                        <a className="nl-btn nl-btn-solid" href={CONTACT.whatsapp} target="_blank" rel="noopener">
                          سفارش در واتساپ
                        </a>
                        <a className="nl-btn nl-btn-ghost" href="#nl-nfc">
                          ورود به راهرو →
                        </a>
                      </div>
                      <p className="nl-facts mono">کارت NFC · سایت و فروشگاه · ویزاکارت · کمپین تخفیف</p>
                      <p className="nl-scroll-hint mono" aria-hidden="true">
                        برای قدم زدن، اسکرول کن ↓
                      </p>
                    </>
                  )}

                  {i >= 1 && i <= 4 && (
                    <>
                      <p className="nl-kicker mono">
                        {s.numeral} · {s.name}
                      </p>
                      <h2 className="nl-h2">{ROOM_HEADLINES[i]}</h2>
                      <p className="nl-lead">
                        {
                          [
                            "",
                            "پروفایل دیجیتال روی کارت؛ بدون اپ اضافه، روی هر گوشی. سفارش امروز، فردا آماده تحویل است.",
                            "از فروشگاه پوشاک تا سایت آتلیه — سبک، سریع و مال خودت.",
                            "QR کد تخفیف و ربات تلگرام برای جذب و نگه‌داشتن مشتری.",
                            "برای اشتراک‌های خارجی و پرداخت‌های بین‌المللی، با پشتیبانی فارسی.",
                          ][i]
                        }
                      </p>
                    </>
                  )}

                  {i === WORKS_ROOM && (
                    <>
                      <p className="nl-kicker mono">V · نمونه‌کارها</p>
                      <h2 className="nl-h2">کارهایی که ساخته‌ایم</h2>
                      <div className="nl-workgrid">
                        {WORKS.map((w) => (
                          <a key={w.href} className="nl-workcard" href={w.href} target="_blank" rel="noopener">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={w.src} alt={w.title} loading="lazy" width="640" height="480" />
                            <span className="nl-workcard-body">
                              <strong>{w.title}</strong>
                              <span>{w.desc}</span>
                            </span>
                          </a>
                        ))}
                      </div>
                    </>
                  )}

                  {i === VISIT_ROOM && (
                    <>
                      <p className="nl-kicker mono">VI · سفارش و تماس</p>
                      <h2 className="nl-h2">بیا داخل، از خیابان.</h2>
                      <p className="nl-hours mono">
                        هر روز ۱۰ تا ۲۱ · {CONTACT.address} · <a href={CONTACT.maps} target="_blank" rel="noopener">روی نقشه</a>
                      </p>
                      <QuickOrder />
                    </>
                  )}

                  {i === EXIT_ROOM && (
                    <>
                      <Logo />
                      <p className="nl-lead">نور، بعد از تو هم حرکت می‌کند.</p>
                      <nav className="nl-footnav" aria-label="فوتر">
                        <a href="#nl-foyer">ورودی</a>
                        <a href="#nl-nfc">کارت NFC</a>
                        <a href="#nl-web">وب‌سایت</a>
                        <a href="#nl-works">نمونه‌کارها</a>
                        <a href="#nl-visit">سفارش</a>
                      </nav>
                      <p className="nl-facts mono">
                        {CONTACT.address} · © ۲۰۲۵ APEX INT.
                      </p>
                    </>
                  )}
                </div>

                {i >= 1 && i <= 4 && FIELD_NOTES[s.id] && (
                  <div
                    className="nl-walllabel"
                    data-z={i * ROOM_STRIDE_P - (LABEL_AHEAD_P - 1)}
                    style={{
                      transform: `translate(-50%, -50%) translate3d(${oppositeX(s.side)}, 0, ${labelZ(i)}) rotateY(${
                        s.side === "left" ? LABEL_TURN_DEG : -LABEL_TURN_DEG
                      }deg)`,
                    }}
                  >
                    <p className="mono nl-walllabel-title">{ROOM_LABELS[i]}</p>
                    <div
                      className="nl-photo"
                      role="img"
                      aria-label={FIELD_NOTES[s.id].label}
                      style={{ backgroundImage: `url(${FIELD_NOTES[s.id].src})` }}
                    >
                      <span className="mono">{FIELD_NOTES[s.id].id}</span>
                    </div>
                  </div>
                )}

                {i === VISIT_ROOM && (
                  <div
                    className="nl-walllabel"
                    data-z={i * ROOM_STRIDE_P - (LABEL_AHEAD_P - 1)}
                    style={{
                      transform: `translate(-50%, -50%) translate3d(${oppositeX(s.side)}, 0, ${labelZ(i)}) rotateY(${-LABEL_TURN_DEG}deg)`,
                    }}
                  >
                    <p className="mono nl-walllabel-title">هر روز ۱۰ تا ۲۱ · تحویل حضوری در شیراز و صدرا</p>
                    <div
                      className="nl-photo"
                      role="img"
                      aria-label={FIELD_NOTES[s.id].label}
                      style={{ backgroundImage: `url(${FIELD_NOTES[s.id].src})` }}
                    >
                      <span className="mono">{FIELD_NOTES[s.id].id}</span>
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
            <button type="button" className="nl-pill mono" aria-pressed={lightsOn} onClick={() => setLightsOn(true)}>
              چراغ‌ها را روشن کن
            </button>
          )}
        </div>
      </div>
    </>
  );
}

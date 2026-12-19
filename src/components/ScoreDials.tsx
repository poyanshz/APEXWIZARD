"use client";

import { useState } from "react";
import {
  BLOOM_RANGE,
  DRIFT_RANGE,
  HUE_RANGE,
  SCORE_PRESETS,
  oklchToLinear,
  scoreReadout,
  scoreStops,
  type ScorePreset,
} from "@/lib/score";
import { scoreState } from "@/lib/renderState";

export function ScoreDials({ onChange }: { onChange: (hue: number, drift: number, bloom: number) => void }) {
  const [preset, setPreset] = useState<ScorePreset>("Orchid");
  const [hue, setHue] = useState<number>(SCORE_PRESETS.Orchid);
  const [drift, setDrift] = useState(30);
  const [bloom, setBloom] = useState(46);

  const stops = scoreStops(hue);
  const readout = scoreReadout(hue, drift, bloom);

  const update = (h: number, d: number, b: number) => {
    setHue(h);
    setDrift(d);
    setBloom(b);
    onChange(h, d, b);
  };

  return (
    <div className="nl-mixer">
      <div className="nl-mixer-presets" role="group" aria-label="Presets">
        {(Object.keys(SCORE_PRESETS) as ScorePreset[]).map((p) => (
          <button
            key={p}
            type="button"
            className="nl-chip"
            aria-pressed={preset === p}
            onClick={() => {
              setPreset(p);
              update(SCORE_PRESETS[p], drift, bloom);
            }}
          >
            {p}
          </button>
        ))}
      </div>

      <label className="nl-dial">
        <span className="mono">Hue</span>
        <input
          type="range"
          min={HUE_RANGE[0]}
          max={HUE_RANGE[1]}
          value={hue}
          onChange={(e) => update(+e.target.value, drift, bloom)}
        />
        <output className="mono">{hue}</output>
      </label>
      <label className="nl-dial">
        <span className="mono">Drift</span>
        <input
          type="range"
          min={DRIFT_RANGE[0]}
          max={DRIFT_RANGE[1]}
          value={drift}
          onChange={(e) => update(hue, +e.target.value, bloom)}
        />
        <output className="mono">{drift}</output>
      </label>
      <label className="nl-dial">
        <span className="mono">Bloom</span>
        <input
          type="range"
          min={BLOOM_RANGE[0]}
          max={BLOOM_RANGE[1]}
          value={bloom}
          onChange={(e) => update(hue, drift, +e.target.value)}
        />
        <output className="mono">{bloom}</output>
      </label>

      <div className="nl-strip" aria-hidden="true">
        {stops.map((s, i) => (
          <span key={i} style={{ background: `oklch(${s.l} ${s.c.toFixed(3)} ${s.h.toFixed(1)})` }} />
        ))}
      </div>
      <p className="nl-readout mono" aria-live="off">
        {readout}
      </p>
    </div>
  );
}

/** Recompute the Score Room's four linear-light stops and flag the uniforms dirty. */
export function pushScoreStops(hue: number, drift: number, bloom: number) {
  scoreState.hue = hue;
  scoreState.drift = drift;
  scoreState.bloom = bloom;
  scoreState.stopsLinear = scoreStops(hue).map(oklchToLinear) as [number, number, number][];
  scoreState.dirty = true;
}

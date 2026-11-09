"use client";

import { useStill } from "@/lib/use-still";
import { usePitch } from "@/lib/mode";
import { useEffect, useRef, useState } from "react";
import { Btn, Pill } from "./AppWindow";
import { EegCanvas } from "./EegCanvas";

const MOTOR_MONTAGE = ["FC3", "FC4", "C3", "Cz", "C4", "CP3", "CPz", "CP4"];
const MUSE = ["TP9", "AF7", "AF8", "TP10"];

/**
 * A counter that only ticks while its element is on screen (and starts from 0 when first seen).
 * PITCH (printed) holds it at a settled value: devices paired, model trained.
 */
function useTick(ms: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [n, setN] = useState(0);
  const still = usePitch();
  useEffect(() => {
    const el = ref.current;
    if (!el || still) return;
    let id = 0;
    const io = new IntersectionObserver(([e]) => {
      window.clearInterval(id);
      if (e.isIntersecting) id = window.setInterval(() => setN((v) => v + 1), ms);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearInterval(id);
    };
  }, [ms, still]);
  return [still ? 8 : n, ref] as const;
}

function Header({ title, meta, action }: { title: string; meta?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-raised px-5 py-3.5">
      <div className="flex items-center gap-3">
        <p className="text-[14px] font-semibold text-bone">{title}</p>
        {meta}
      </div>
      {action}
    </div>
  );
}

/* 01 · CONNECT */
export function DevicesScreen() {
  const [tick, tickRef] = useTick(900);
  const crownReady = tick > 3;
  const rows = [
    { name: "Muse S", brand: "Interaxon", ch: "4", hz: "256 Hz", state: "on" },
    { name: "OpenBCI Cyton", brand: "OpenBCI", ch: "8", hz: "250 Hz", state: "on" },
    { name: "Crown", brand: "Neurosity", ch: "8", hz: "256 Hz", state: crownReady ? "on" : "pairing" },
    { name: "EPOC X", brand: "Emotiv", ch: "14", hz: "256 Hz", state: "off" },
  ];
  const quality = MUSE.map((_, i) => 0.72 + 0.2 * Math.abs(Math.sin(tick * 0.7 + i * 1.7)));
  const electrodes: [string, number, number][] = [
    ["AF7", 72, 52],
    ["AF8", 128, 52],
    ["TP9", 40, 118],
    ["TP10", 160, 118],
  ];
  return (
    <div ref={tickRef} className="flex h-full flex-col">
      <Header
        title="Devices"
        meta={<Pill tone="live">● {crownReady ? 3 : 2} connected</Pill>}
        action={<Btn>Add device</Btn>}
      />
      <div className="overflow-x-auto px-5 pt-2">
        <table className="w-full min-w-[440px] text-left text-[12.5px]">
          <thead>
            <tr className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted">
              <th className="py-2 font-normal">Device</th>
              <th className="py-2 font-normal">Channels</th>
              <th className="py-2 font-normal">Rate</th>
              <th className="py-2 font-normal">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.name} className={`border-t border-raised ${i === 0 ? "bg-raised/40" : ""}`}>
                <td className="py-2.5 pr-3">
                  <span className="text-bone">{r.name}</span> <span className="text-muted">· {r.brand}</span>
                </td>
                <td className="py-2.5 font-mono text-[11.5px]">{r.ch}</td>
                <td className="py-2.5 font-mono text-[11.5px]">{r.hz}</td>
                <td className="py-2.5 font-mono text-[11px]">
                  {r.state === "on" && <span className="text-pulse">● Connected</span>}
                  {r.state === "pairing" && <span className="text-muted">○ Pairing…</span>}
                  {r.state === "off" && <span className="text-muted">— Offline</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-auto grid grid-cols-1 gap-5 border-t border-raised p-5 sm:grid-cols-[200px_1fr]">
        <svg viewBox="0 0 200 170" className="hidden h-[150px] w-full sm:block" aria-hidden="true">
          <ellipse cx="100" cy="92" rx="70" ry="74" fill="none" stroke="var(--color-divider)" />
          <path d="M90 20 L100 8 L110 20" fill="none" stroke="var(--color-divider)" />
          <path d="M30 80 Q22 92 30 104 M170 80 Q178 92 170 104" fill="none" stroke="var(--color-divider)" />
          {electrodes.map(([l, x, y], i) => (
            <g key={l}>
              <circle cx={x} cy={y} r="8" fill={quality[i] > 0.78 ? "var(--color-neural)" : "var(--color-dim)"} opacity="0.9" />
              <text x={x} y={y + 22} textAnchor="middle" className="font-mono" fontSize="9" fill="var(--color-muted)">
                {l}
              </text>
            </g>
          ))}
        </svg>
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] text-bone">Muse S · signal quality</span>
            <Btn>Run signal check</Btn>
          </div>
          {MUSE.map((ch, i) => (
            <div key={ch} className="grid grid-cols-[42px_1fr_40px] items-center gap-3 font-mono text-[11px]">
              <span className="text-muted">{ch}</span>
              <span className="h-1.5 overflow-hidden rounded-full bg-raised">
                <span className="block h-full rounded-full bg-neural transition-[width] duration-700" style={{ width: `${quality[i] * 100}%` }} />
              </span>
              <span className="text-right text-soft">{Math.round(quality[i] * 100)}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* 02 · PREPARE */
export function StreamScreen() {
  const [tick, tickRef] = useTick(1000);
  const secs = 134 + tick;
  const time = `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
  return (
    <div ref={tickRef} className="flex h-full flex-col">
      <Header
        title="Live stream"
        meta={<Pill tone="live">● REC {time}</Pill>}
        action={
          <div className="hidden flex-wrap gap-1.5 md:flex">
            <Pill tone="blue">Bandpass 1–40 Hz ✓</Pill>
            <Pill tone="blue">Notch 50 Hz ✓</Pill>
            <Pill tone="blue">Artifact rejection ✓</Pill>
          </div>
        }
      />
      <div className="flex min-h-0 flex-1">
        <div className="min-w-0 flex-1 p-3">
          <EegCanvas labels={MOTOR_MONTAGE} markers />
        </div>
        <div className="hidden w-44 shrink-0 flex-col gap-1 border-l border-raised p-3 lg:flex">
          <span className="mb-1 font-mono text-[11px] uppercase tracking-[0.1em] text-muted">Sessions</span>
          {[
            ["session-012", "05:00"],
            ["session-013", "05:00"],
          ].map(([s, d]) => (
            <span key={s} className="flex justify-between rounded-md px-2 py-1.5 font-mono text-[11px] text-muted">
              {s} <span>{d}</span>
            </span>
          ))}
          <span className="flex justify-between rounded-md bg-raised px-2 py-1.5 font-mono text-[11px] text-bone">
            session-014 <span className="text-pulse">●</span>
          </span>
        </div>
      </div>
    </div>
  );
}

/* 03 · TRAIN */
export function TrainScreen() {
  const [tick, tickRef] = useTick(700);
  const ready = tick > 5;
  let curve = "M0 150";
  for (let i = 1; i <= 40; i++) {
    const x = i * 10;
    const y = 150 - 118 * (1 - Math.exp(-i / 9)) + Math.sin(i * 1.7) * 3;
    curve += ` L${x} ${y.toFixed(1)}`;
  }
  const cm = [
    [40, 10],
    [9, 41],
  ];
  return (
    <div ref={tickRef} className="flex h-full flex-col">
      <Header
        title="decoder · motor-imagery · v3"
        meta={<Pill tone={ready ? "blue" : "live"}>{ready ? "✓ ready" : "● training"}</Pill>}
        action={
          <div className="flex items-center gap-1.5 font-mono text-[11px]">
            <Pill>Bandpass</Pill>
            <span className="text-dim">→</span>
            <Pill>CSP</Pill>
            <span className="text-dim">→</span>
            <Pill>LDA</Pill>
          </div>
        }
      />
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-5 p-5 md:grid-cols-[1fr_200px]">
        <div className="flex min-h-0 flex-col gap-2">
          <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted">Accuracy · 5-fold cross-validation</span>
          <svg viewBox="0 0 400 170" className="min-h-0 w-full flex-1" preserveAspectRatio="none" aria-hidden="true">
            {[30, 70, 110, 150].map((y) => (
              <line key={y} x1="0" x2="400" y1={y} y2={y} stroke="var(--color-raised)" />
            ))}
            <path d={`${curve} L400 170 L0 170 Z`} fill="rgb(37 99 235 / 0.12)" />
            <path
              d={curve}
              fill="none"
              stroke="var(--color-pulse)"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
              pathLength={1}
              strokeDasharray="1"
              strokeDashoffset={ready ? 0 : 1 - Math.min(tick / 6, 1)}
              style={{ transition: "stroke-dashoffset 0.7s linear" }}
            />
          </svg>
          <div className="flex flex-wrap gap-1.5">
            {[0.79, 0.83, 0.8, 0.82, 0.81].map((f, i) => (
              <span key={i} className={`rounded-md border px-2 py-1 font-mono text-[11px] ${tick > i ? "border-neural/50 text-pulse" : "border-raised text-muted"}`}>
                <span className="hidden sm:inline">fold </span>
                {i + 1} · {tick > i ? f.toFixed(2) : "…"}
              </span>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted">Confusion matrix</span>
          <div className="grid grid-cols-[44px_1fr_1fr] gap-1 font-mono text-[11px]">
            <span />
            <span className="text-center text-muted">LEFT</span>
            <span className="text-center text-muted">RIGHT</span>
            {cm.map((row, r) => (
              <div key={r} className="contents">
                <span className="self-center text-muted">{r === 0 ? "LEFT" : "RIGHT"}</span>
                {row.map((v, c) => (
                  <span
                    key={c}
                    className="flex h-10 items-center justify-center rounded-md text-bone md:aspect-square md:h-auto"
                    style={{ background: `rgb(37 99 235 / ${r === c ? 0.15 + (ready ? 0.45 : 0.1) : 0.08})` }}
                  >
                    {ready ? v : "–"}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-raised px-5 py-3">
        <span className="font-mono text-[11.5px] text-muted">
          Cross-validated accuracy <span className="text-bone">{ready ? "0.81" : "…"}</span> · simulated
        </span>
        <Btn primary>Deploy to Amplifier →</Btn>
      </div>
    </div>
  );
}

/* 04 · AMPLIFY */
export function AmplifyScreen() {
  const edges = [
    { d: "M190 150 C 280 150, 300 58, 390 58", label: "LEFT / RIGHT", y: 82 },
    { d: "M190 150 L 390 150", label: "LEFT / RIGHT", y: 142 },
    { d: "M190 150 C 280 150, 300 242, 390 242", label: "LEFT / RIGHT", y: 226 },
  ];
  const still = useStill();
  return (
    <div className="flex h-full flex-col">
      <Header title="Routing" meta={<Pill tone="live">● streaming</Pill>} action={<Btn>Add Amplifier</Btn>} />
      <div className="min-h-0 flex-1 overflow-x-auto p-4">
        <svg viewBox="20 24 600 254" className="h-full w-full min-w-[520px]" aria-hidden="true">
          {edges.map((e, i) => (
            <g key={i}>
              <path id={`edge-${i}`} d={e.d} fill="none" stroke="var(--color-divider)" strokeWidth="1.5" />
              <text x="262" y={e.y} className="font-mono" fontSize="12" fill="var(--color-muted)">
                {e.label}
              </text>
              {!still &&
                [0, 1, 2].map((k) => (
                <circle key={k} r="3" fill="var(--color-glow)">
                  <animateMotion dur="1.6s" begin={`${k * 0.53 + i * 0.27}s`} repeatCount="indefinite">
                    <mpath href={`#edge-${i}`} />
                  </animateMotion>
                </circle>
              ))}
            </g>
          ))}
          <g>
            <rect x="30" y="118" width="160" height="64" rx="8" fill="var(--color-raised)" stroke="var(--color-neural)" />
            <text x="46" y="145" fontSize="16" fill="var(--color-bone)" fontWeight="600">
              decoder v3
            </text>
            <text x="46" y="166" className="font-mono" fontSize="11.5" fill="var(--color-muted)">
              motor-imagery · 2 classes
            </text>
          </g>
          {[
            { y: 30, uri: "app://speller/next", tag: "SOFTWARE" },
            { y: 122, uri: "ros2://robot-arm/gripper", tag: "PHYSICAL WORLD" },
            { y: 214, uri: "xr://quest/hand.grip", tag: "DIGITAL WORLD" },
          ].map((n) => (
            <g key={n.uri}>
              <rect x="390" y={n.y} width="226" height="56" rx="8" fill="var(--color-surface)" stroke="var(--color-divider)" />
              <text x="404" y={n.y + 22} className="font-mono" fontSize="11" letterSpacing="1.2" fill="var(--color-pulse)">
                {n.tag}
              </text>
              <text x="404" y={n.y + 42} className="font-mono" fontSize="13.5" fill="var(--color-bone)">
                {n.uri}
              </text>
            </g>
          ))}
        </svg>
      </div>
      <div className="grid grid-cols-1 gap-2 border-t border-raised px-5 py-3 font-mono text-[11px] sm:grid-cols-3">
        <span className="text-muted">
          Confidence gate <span className="text-bone">&gt; 0.70 ✓</span>
        </span>
        <span className="text-muted">
          Rate limit <span className="text-bone">4 cmd/s ✓</span>
        </span>
        <span className="text-muted">
          Human override <span className="text-pulse">ARMED</span>
        </span>
      </div>
    </div>
  );
}

/* 05 · TEST & ITERATE */
export function RunsScreen() {
  const runs = [
    { id: "run-013", trials: 12, hits: 9, rate: 75, lat: 182 },
    { id: "run-014", trials: 12, hits: 11, rate: 92, lat: 164 },
  ];
  return (
    <div className="flex h-full flex-col">
      <Header title="Runs" meta={<Pill>2 of 14</Pill>} action={<Btn primary>Retrain with run-014 →</Btn>} />
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-5 p-5 md:grid-cols-2">
        <div className="flex flex-col gap-1.5 rounded-md border border-raised bg-void/40 p-3 font-mono text-[11px] leading-[18px]">
          <span className="text-muted">$ silvia runs --compare 13 14</span>
          {runs.map((r) => (
            <span key={r.id} className="text-soft">
              <span className="text-pulse">✓</span> {r.id} · {r.trials} trials · {r.hits} hits · {r.lat} ms
            </span>
          ))}
          <span className="text-muted">→ run-014 improves hit rate by 17 pts</span>
          <span className="text-muted">→ latency −18 ms after notch + CSP retune</span>
          <span className="animate-blink text-bone">▍</span>
        </div>
        <div className="flex flex-col gap-4">
          {[
            { label: "Hit rate", unit: "%", key: "rate" as const, max: 100 },
            { label: "Mean latency", unit: " ms", key: "lat" as const, max: 220 },
          ].map((m) => (
            <div key={m.label} className="flex flex-col gap-2">
              <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted">{m.label}</span>
              {runs.map((r, i) => (
                <div key={r.id} className="grid grid-cols-[56px_1fr_52px] items-center gap-3 font-mono text-[11px]">
                  <span className="text-muted">{r.id.slice(4)}</span>
                  <span className="h-2 overflow-hidden rounded-sm bg-raised">
                    <span
                      className={`block h-full ${i === 1 ? "bg-neural" : "bg-divider"}`}
                      style={{ width: `${(r[m.key] / m.max) * 100}%` }}
                    />
                  </span>
                  <span className="text-right text-bone">
                    {r[m.key]}
                    {m.unit}
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export const SCREENS = [
  { crumb: "devices", el: DevicesScreen },
  { crumb: "session-014", el: StreamScreen },
  { crumb: "decoder-v3", el: TrainScreen },
  { crumb: "routing", el: AmplifyScreen },
  { crumb: "runs", el: RunsScreen },
];

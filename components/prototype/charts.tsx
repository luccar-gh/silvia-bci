"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

/**
 * Iteration 5: small SVG charts for the Technical details views. Each one measures its box and draws
 * at that size in pixels, so its labels stay at 12–13 px whatever the width. Colours are the app's
 * tokens, so they follow the light and dark themes. LEFT is blue, RIGHT violet; amber still means
 * "didn't go through", red "wrong", pink the safety minimum.
 */

export const C = {
  left: "var(--color-pulse)",
  right: "var(--color-violet)",
  blue: "var(--color-pulse)",
  violet: "var(--color-violet)",
  warn: "var(--color-warn)",
  bad: "var(--color-bad)",
  safety: "var(--color-safety)",
  muted: "var(--color-muted)",
  dim: "var(--color-dim)",
  grid: "var(--color-raised)",
  axis: "var(--color-divider)",
  text: "var(--color-muted)",
  bone: "var(--color-bone)",
};

const FONT = { fontSize: 12, fontFamily: "var(--font-mono, ui-monospace, monospace)" };

/** the chart's box, kept up to date */
function useBox() {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const set = () => setBox((b) => (b.w === el.clientWidth && b.h === el.clientHeight ? b : { w: el.clientWidth, h: el.clientHeight }));
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, box.w, box.h] as const;
}

/**
 * The box a chart draws into, at its given height. `grow` (iteration 5, the tries on Record data's Technical details):
 * at least that tall, and as tall as its card gives it; the drawing sits on top of the box, so its own size never makes
 * the screen taller.
 */
function Box({ min, refBox, grow = false, children }: { min: number; refBox: React.RefObject<HTMLDivElement | null>; grow?: boolean; children: ReactNode }) {
  return grow ? (
    <div ref={refBox} className="relative w-full flex-1" style={{ minHeight: min }}>
      <div className="absolute inset-0">{children}</div>
    </div>
  ) : (
    <div ref={refBox} className="w-full" style={{ height: min }}>
      {children}
    </div>
  );
}

type Axis = { min: number; max: number; ticks?: number[]; fmt?: (v: number) => string; label?: string };

function scale(a: Axis, from: number, to: number) {
  return (v: number) => from + ((v - a.min) / (a.max - a.min || 1)) * (to - from);
}

/** the plot area, its grid and axes; children draw inside with the two scales */
function Frame({
  height,
  x,
  y,
  label,
  children,
  pad = { l: 44, r: 12, t: 10, b: 30 },
}: {
  height: number;
  x: Axis;
  y: Axis;
  label: string;
  pad?: { l: number; r: number; t: number; b: number };
  children: (sx: (v: number) => number, sy: (v: number) => number, w: number) => ReactNode;
}) {
  const [ref, w, boxH] = useBox();
  const H = Math.max(height, boxH);
  const sx = scale(x, pad.l, Math.max(pad.l + 10, w - pad.r));
  const sy = scale(y, H - pad.b, pad.t);
  const fx = x.fmt ?? ((v: number) => String(v));
  const fy = y.fmt ?? ((v: number) => String(v));
  return (
    <Box min={height} refBox={ref}>
      {w > 0 && (
        <svg width={w} height={H} role="img" aria-label={label} className="block overflow-visible">
          {(y.ticks ?? []).map((t) => (
            <g key={`y${t}`}>
              <line x1={pad.l} x2={w - pad.r} y1={sy(t)} y2={sy(t)} stroke={C.grid} strokeWidth={1} />
              <text x={pad.l - 6} y={sy(t)} dy="0.32em" textAnchor="end" fill={C.text} style={FONT}>
                {fy(t)}
              </text>
            </g>
          ))}
          {(x.ticks ?? []).map((t) => (
            <text key={`x${t}`} x={sx(t)} y={H - pad.b + 16} textAnchor="middle" fill={C.text} style={FONT}>
              {fx(t)}
            </text>
          ))}
          <line x1={pad.l} x2={w - pad.r} y1={H - pad.b} y2={H - pad.b} stroke={C.axis} />
          {x.label && (
            <text x={w - pad.r} y={H - 2} textAnchor="end" fill={C.dim} style={FONT}>
              {x.label}
            </text>
          )}
          {y.label && (
            <text x={4} y={pad.t - 2} fill={C.dim} style={FONT}>
              {y.label}
            </text>
          )}
          {children(sx, sy, w)}
        </svg>
      )}
    </Box>
  );
}

export type Series = {
  label: string;
  color: string;
  points: [number, number][];
  dash?: string;
  width?: number;
  /** a shaded range around the line: [x, low, high] */
  band?: [number, number, number][];
  /** draw a dot on every point */
  dots?: boolean;
};

const path = (pts: [number, number][], sx: (v: number) => number, sy: (v: number) => number) =>
  pts.map(([a, b], i) => `${i ? "L" : "M"}${sx(a).toFixed(1)} ${sy(b).toFixed(1)}`).join("");

/** lines (with optional ranges), reference lines and shaded spans */
export function LineChart({
  series,
  x,
  y,
  height = 180,
  label,
  hlines = [],
  vlines = [],
  spans = [],
  pad,
}: {
  series: Series[];
  x: Axis;
  y: Axis;
  height?: number;
  label: string;
  hlines?: { y: number; label?: string; color: string; dash?: string }[];
  vlines?: { x: number; label?: string; color: string; dash?: string }[];
  spans?: { from: number; to: number; label?: string }[];
  pad?: { l: number; r: number; t: number; b: number };
}) {
  return (
    <Frame height={height} x={x} y={y} label={label} pad={pad}>
      {(sx, sy) => (
        <>
          {spans.map((s) => (
            <g key={`s${s.from}`}>
              <rect x={sx(s.from)} y={sy(y.max)} width={Math.max(0, sx(s.to) - sx(s.from))} height={Math.max(0, sy(y.min) - sy(y.max))} fill="var(--color-neural)" opacity={0.08} />
              {s.label && (
                <text x={sx(s.from) + 4} y={sy(y.max) + 12} fill={C.dim} style={FONT}>
                  {s.label}
                </text>
              )}
            </g>
          ))}
          {hlines.map((h) => (
            <g key={`h${h.y}${h.label}`}>
              <line x1={sx(x.min)} x2={sx(x.max)} y1={sy(h.y)} y2={sy(h.y)} stroke={h.color} strokeDasharray={h.dash ?? "4 4"} strokeWidth={1.2} />
              {h.label && (
                <text x={sx(x.max) - 4} y={sy(h.y) - 5} textAnchor="end" fill={h.color} style={FONT}>
                  {h.label}
                </text>
              )}
            </g>
          ))}
          {vlines.map((v) => (
            <g key={`v${v.x}${v.label}`}>
              <line x1={sx(v.x)} x2={sx(v.x)} y1={sy(y.min)} y2={sy(y.max)} stroke={v.color} strokeDasharray={v.dash ?? "4 4"} strokeWidth={1.2} />
              {v.label && (
                <text x={sx(v.x) + 4} y={sy(y.max) + 12} fill={v.color} style={FONT}>
                  {v.label}
                </text>
              )}
            </g>
          ))}
          {series.map((s) =>
            s.band ? (
              <path
                key={`b${s.label}`}
                d={`${path(
                  s.band.map(([a, , hi]) => [a, hi]),
                  sx,
                  sy,
                )}${s.band
                  .slice()
                  .reverse()
                  .map(([a, lo]) => `L${sx(a).toFixed(1)} ${sy(lo).toFixed(1)}`)
                  .join("")}Z`}
                fill={s.color}
                opacity={0.14}
              />
            ) : null,
          )}
          {series.map((s) => (
            <g key={s.label}>
              <path d={path(s.points, sx, sy)} fill="none" stroke={s.color} strokeWidth={s.width ?? 1.8} strokeDasharray={s.dash} strokeLinejoin="round" />
              {s.dots && s.points.map(([a, b]) => <circle key={`${a}`} cx={sx(a)} cy={sy(b)} r={2.6} fill={s.color} />)}
            </g>
          ))}
        </>
      )}
    </Frame>
  );
}

/** a row of small keys under a chart */
export function Legend({ items, className = "" }: { items: { label: ReactNode; color: string; dash?: boolean; box?: boolean; ring?: boolean }[]; className?: string }) {
  return (
    <div className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted ${className}`}>
      {items.map((it, i) => (
        <span key={i} className="flex items-center gap-1.5">
          {it.box ? (
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-sm" style={{ background: it.color, opacity: 0.7 }} />
          ) : it.ring ? (
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full border-2" style={{ borderColor: it.color }} />
          ) : (
            <svg width="18" height="6" aria-hidden="true">
              <line x1="0" x2="18" y1="3" y2="3" stroke={it.color} strokeWidth="2" strokeDasharray={it.dash ? "4 3" : undefined} />
            </svg>
          )}
          {it.label}
        </span>
      ))}
    </div>
  );
}

/**
 * Stacked traces, one row per sensor, with a µV scale bar and a time axis. `marks`: vertical lines
 * at times (the cue); `spans`: a shaded time span (the imagery window).
 */
export function Traces({
  rows,
  rate = 256,
  seconds,
  start = 0,
  height = 220,
  uv = 50,
  label,
  marks = [],
  spans = [],
  highlight,
  grow = false,
}: {
  rows: { code: string; name?: string; data: Float32Array; color?: string }[];
  rate?: number;
  seconds: number;
  /** the time of the first sample (s), e.g. −1 for a try that starts 1 s before its cue */
  start?: number;
  height?: number;
  /** how many µV one row's height holds, half up and half down */
  uv?: number;
  label: string;
  marks?: { t: number; label: string }[];
  spans?: { from: number; to: number; label?: string }[];
  /** the sensor drawn brighter */
  highlight?: string;
  /** as tall as its card gives it (the given height is the minimum) */
  grow?: boolean;
}) {
  const [ref, w, boxH] = useBox();
  const H = grow ? Math.max(height, boxH) : height;
  const padL = 70;
  const padB = 22;
  const rowH = (H - padB) / Math.max(1, rows.length);
  const sx = (t: number) => padL + ((t - start) / seconds) * (w - padL - 8);
  const ticks = Array.from({ length: Math.floor(seconds) + 1 }, (_, i) => Math.ceil(start) + i).filter((t) => t <= start + seconds);
  return (
    <Box min={height} refBox={ref} grow={grow}>
      {w > 0 && (
        <svg width={w} height={H} role="img" aria-label={label} className="block">
          {spans.map((s) => (
            <g key={s.from}>
              <rect x={sx(s.from)} y={0} width={sx(s.to) - sx(s.from)} height={H - padB} fill="var(--color-neural)" opacity={0.08} />
              {s.label && (
                <text x={sx(s.from) + 4} y={11} fill={C.dim} style={FONT}>
                  {s.label}
                </text>
              )}
            </g>
          ))}
          {rows.map((r, i) => {
            const mid = rowH * i + rowH / 2;
            const step = Math.max(1, Math.floor(r.data.length / Math.max(60, w - padL)));
            let d = "";
            for (let k = 0; k < r.data.length; k += step) {
              const t = start + k / rate;
              const v = Math.max(-uv, Math.min(uv, r.data[k]));
              d += `${k ? "L" : "M"}${sx(t).toFixed(1)} ${(mid - (v / uv) * (rowH / 2) * 0.95).toFixed(1)}`;
            }
            const on = !highlight || highlight === r.code;
            return (
              <g key={r.code}>
                <line x1={padL} x2={w - 8} y1={mid} y2={mid} stroke={C.grid} />
                <text x={0} y={mid} dy="0.32em" fill={on ? C.bone : C.dim} style={FONT}>
                  {r.name ?? r.code}
                </text>
                <path d={d} fill="none" stroke={r.color ?? (on ? C.blue : C.dim)} strokeWidth={on ? 1.2 : 1} opacity={on ? 1 : 0.7} />
              </g>
            );
          })}
          {marks.map((m) => (
            <g key={m.t}>
              <line x1={sx(m.t)} x2={sx(m.t)} y1={0} y2={H - padB} stroke={C.safety} strokeDasharray="3 3" />
              <text x={sx(m.t) + 4} y={H - padB - 4} fill={C.safety} style={FONT}>
                {m.label}
              </text>
            </g>
          ))}
          {ticks.map((t) => (
            <text key={t} x={sx(t)} y={H - 6} textAnchor={t === ticks[ticks.length - 1] ? "end" : "middle"} fill={C.text} style={FONT}>
              {t} s
            </text>
          ))}
        </svg>
      )}
    </Box>
  );
}

/** vertical bars, each with an optional 95% range (whiskers); `stack`: a second value on top */
export function Bars({
  items,
  y,
  height = 180,
  label,
  hlines = [],
}: {
  items: { label: string; value: number; lo?: number; hi?: number; color: string; stack?: { value: number; color: string }; strong?: boolean }[];
  y: Axis;
  height?: number;
  label: string;
  hlines?: { y: number; label?: string; color: string }[];
}) {
  const [ref, w, boxH] = useBox();
  const H = Math.max(height, boxH);
  const pad = { l: 44, r: 10, t: 10, b: 30 };
  const sy = scale(y, H - pad.b, pad.t);
  const inner = Math.max(10, w - pad.l - pad.r);
  const slot = inner / Math.max(1, items.length);
  const bw = Math.min(46, slot * 0.56);
  const fy = y.fmt ?? ((v: number) => String(v));
  return (
    <Box min={height} refBox={ref}>
      {w > 0 && (
        <svg width={w} height={H} role="img" aria-label={label} className="block overflow-visible">
          {(y.ticks ?? []).map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={w - pad.r} y1={sy(t)} y2={sy(t)} stroke={C.grid} />
              <text x={pad.l - 6} y={sy(t)} dy="0.32em" textAnchor="end" fill={C.text} style={FONT}>
                {fy(t)}
              </text>
            </g>
          ))}
          <line x1={pad.l} x2={w - pad.r} y1={H - pad.b} y2={H - pad.b} stroke={C.axis} />
          {items.map((it, i) => {
            const cx = pad.l + slot * i + slot / 2;
            const top = sy(it.value);
            const base = sy(y.min);
            return (
              <g key={i}>
                <rect x={cx - bw / 2} y={top} width={bw} height={Math.max(0, base - top)} fill={it.color} opacity={it.strong === false ? 0.45 : 0.85} rx={2} />
                {it.stack && it.stack.value > 0 && (
                  <rect x={cx - bw / 2} y={sy(it.value + it.stack.value)} width={bw} height={Math.max(0, top - sy(it.value + it.stack.value))} fill={it.stack.color} opacity={0.85} rx={2} />
                )}
                {it.lo !== undefined && it.hi !== undefined && (
                  <g stroke={C.bone} strokeWidth={1.3}>
                    <line x1={cx} x2={cx} y1={sy(it.lo)} y2={sy(it.hi)} />
                    <line x1={cx - 6} x2={cx + 6} y1={sy(it.lo)} y2={sy(it.lo)} />
                    <line x1={cx - 6} x2={cx + 6} y1={sy(it.hi)} y2={sy(it.hi)} />
                  </g>
                )}
                <text x={cx} y={H - pad.b + 16} textAnchor="middle" fill={C.text} style={FONT}>
                  {it.label}
                </text>
              </g>
            );
          })}
          {hlines.map((h) => (
            <g key={h.y}>
              <line x1={pad.l} x2={w - pad.r} y1={sy(h.y)} y2={sy(h.y)} stroke={h.color} strokeDasharray="4 4" strokeWidth={1.2} />
              {h.label && (
                <text x={w - pad.r} y={sy(h.y) - 5} textAnchor="end" fill={h.color} style={FONT}>
                  {h.label}
                </text>
              )}
            </g>
          ))}
        </svg>
      )}
    </Box>
  );
}

/** points in a plane, with an optional line (the decision boundary) */
export function Scatter({
  points,
  height = 200,
  label,
  line,
  x,
  y,
}: {
  points: { x: number; y: number; color: string; ring?: boolean; title?: string }[];
  height?: number;
  label: string;
  line?: [[number, number], [number, number]];
  x: Axis;
  y: Axis;
}) {
  return (
    <Frame height={height} x={x} y={y} label={label}>
      {(sx, sy) => (
        <>
          {line && <line x1={sx(line[0][0])} y1={sy(line[0][1])} x2={sx(line[1][0])} y2={sy(line[1][1])} stroke={C.muted} strokeDasharray="5 4" strokeWidth={1.3} />}
          {points.map((p, i) => (
            <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r={p.ring ? 5.5 : 4} fill={p.ring ? "none" : p.color} stroke={p.ring ? C.bad : "none"} strokeWidth={p.ring ? 2 : 0} opacity={0.9}>
              {p.title && <title>{p.title}</title>}
            </circle>
          ))}
          {points
            .filter((p) => p.ring)
            .map((p, i) => (
              <circle key={`in${i}`} cx={sx(p.x)} cy={sy(p.y)} r={2.6} fill={p.color} />
            ))}
        </>
      )}
    </Frame>
  );
}

/** a head from above (nose up) with each sensor's weight as a soft spot: brighter counts more */
export function Topo({ sensors, pos, weights, color, size = 128, label }: { sensors: string[]; pos: Record<string, [number, number]>; weights: number[]; color: string; size?: number; label: string }) {
  const r = size / 2 - 8;
  const c = size / 2;
  const id = `topo-${label.replace(/\W+/g, "-")}`;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} className="block shrink-0">
      <defs>
        <clipPath id={id}>
          <circle cx={c} cy={c + 2} r={r} />
        </clipPath>
        <radialGradient id={`${id}-g`}>
          <stop offset="0%" stopColor={color} stopOpacity="0.95" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d={`M${c - 7} ${c + 2 - r + 1} L${c} ${c + 2 - r - 7} L${c + 7} ${c + 2 - r + 1}`} fill="none" stroke={C.axis} strokeWidth={1.5} />
      <g clipPath={`url(#${id})`}>
        {sensors.map((s, i) => {
          const [x, y] = pos[s] ?? [0, 0];
          const rad = r * (0.35 + 0.45 * weights[i]);
          return <circle key={s} cx={c + x * r} cy={c + 2 + y * r} r={rad} fill={`url(#${id}-g)`} opacity={0.25 + 0.75 * weights[i]} />;
        })}
      </g>
      <circle cx={c} cy={c + 2} r={r} fill="none" stroke={C.axis} strokeWidth={1.5} />
      {sensors.map((s) => {
        const [x, y] = pos[s] ?? [0, 0];
        return (
          <g key={s}>
            <circle cx={c + x * r} cy={c + 2 + y * r} r={2.4} fill={C.bone} />
            <text x={c + x * r} y={c + 2 + y * r + 12} textAnchor="middle" fill={C.text} style={{ ...FONT, fontSize: 10 }}>
              {s}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** a small line of recent values, e.g. a sensor's contact over the last minute */
export function Spark({ values, color, min = 0, max = 1, width = 120, height = 22 }: { values: number[]; color: string; min?: number; max?: number; width?: number; height?: number }) {
  const d = values.map((v, i) => `${i ? "L" : "M"}${((i / Math.max(1, values.length - 1)) * width).toFixed(1)} ${(height - 2 - ((v - min) / (max - min)) * (height - 4)).toFixed(1)}`).join("");
  return (
    <svg width={width} height={height} aria-hidden="true" className="block">
      <path d={d} fill="none" stroke={color} strokeWidth={1.5} />
    </svg>
  );
}

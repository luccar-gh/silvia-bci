"use client";

import { useEffect, useRef } from "react";
import { buildShape, type ShapeKey } from "@/lib/cortex/shapes";
import { rng } from "@/lib/cortex/noise";

/**
 * A still frame of a Cortex shape drawn on Canvas2D, so it prints (WebGL does not).
 * Mirrors components/cortex/shaders.ts: the same per-point brightness, colour ramp,
 * soft round dots and additive blending, with the animated kinds frozen at `time`.
 */

const cache = new Map<string, Float32Array>();
function shape(key: ShapeKey, count: number) {
  const id = `${key}:${count}`;
  let d = cache.get(id);
  if (!d) {
    d = buildShape(key, count, key === "signal" ? shape("brain", count) : undefined);
    cache.set(id, d);
  }
  return d;
}

const RAMP: [number, number, number][] = [
  [0.043, 0.165, 0.502],
  [0.145, 0.388, 0.922],
  [0.376, 0.647, 0.98],
  [0.541, 0.894, 0.984],
  [0.918, 0.965, 1.0],
];
const mix3 = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
function ramp(b: number) {
  if (b < 0.3) return mix3(RAMP[0], RAMP[1], b / 0.3);
  if (b < 0.62) return mix3(RAMP[1], RAMP[2], (b - 0.3) / 0.32);
  if (b < 0.95) return mix3(RAMP[2], RAMP[3], (b - 0.62) / 0.33);
  return mix3(RAMP[3], RAMP[4], Math.min(Math.max((b - 0.95) / 0.45, 0), 1));
}

/** Ink on paper (light theme): bright points become the darkest, densest blue. */
const INK: [number, number, number][] = [
  [0.58, 0.77, 0.99],
  [0.23, 0.51, 0.96],
  [0.15, 0.39, 0.92],
  [0.12, 0.25, 0.69],
  [0.04, 0.16, 0.5],
];
function inkRamp(b: number) {
  if (b < 0.3) return mix3(INK[0], INK[1], b / 0.3);
  if (b < 0.62) return mix3(INK[1], INK[2], (b - 0.3) / 0.32);
  if (b < 0.95) return mix3(INK[2], INK[3], (b - 0.62) / 0.33);
  return mix3(INK[3], INK[4], Math.min(Math.max((b - 0.95) / 0.45, 0), 1));
}

export type Tone = "dark" | "light";

const BUCKETS = 32;
const MAX_B = 1.6;
const sprites: Partial<Record<Tone, HTMLCanvasElement[]>> = {};
/**
 * One soft dot per brightness bucket: (1 − smoothstep(0, .5, r))².
 * dark: light colours added onto black (the site). light: blue ink laid onto white.
 */
function dotSprites(tone: Tone) {
  const cached = sprites[tone];
  if (cached) return cached;
  const S = 32;
  const light = tone === "light";
  const made = Array.from({ length: BUCKETS }, (_, k) => {
    const b = ((k + 0.5) / BUCKETS) * MAX_B;
    const c = document.createElement("canvas");
    c.width = c.height = S;
    const ctx = c.getContext("2d")!;
    const img = ctx.createImageData(S, S);
    const [r, g, bl] = light ? inkRamp(b) : ramp(b);
    const gain = light ? 0.32 + b * 0.52 : 0.45 + b * 0.6;
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const d = Math.hypot((x + 0.5) / S - 0.5, (y + 0.5) / S - 0.5);
        const t = Math.min(d / 0.5, 1);
        const a = Math.pow(1 - t * t * (3 - 2 * t), 2) * Math.min(gain, 1);
        const o = (y * S + x) * 4;
        img.data[o] = r * 255;
        img.data[o + 1] = g * 255;
        img.data[o + 2] = bl * 255;
        img.data[o + 3] = a * 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return c;
  });
  sprites[tone] = made;
  return made;
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};
const rotZ = (x: number, y: number, a: number) => [Math.cos(a) * x - Math.sin(a) * y, Math.sin(a) * x + Math.cos(a) * y];

/** The shader's per-kind motion (targetWorld), frozen at time `t`. */
function pose(x: number, y: number, z: number, kind: number, param: number, t: number): [number, number, number] {
  if (kind >= 1 && kind <= 4) {
    const P1 = [-0.3, -0.55];
    const P2 = [-0.18, 0.28];
    const P3 = [0.42, 0.5];
    const a1 = Math.sin(t * 0.7) * 0.1;
    const a2 = Math.sin(t * 0.9 + 1.3) * 0.16;
    const a3 = Math.sin(t * 1.4 + 0.4) * 0.28;
    let p = [x, y];
    if (kind > 3.5) p = rotZ(p[0] - P3[0], p[1] - P3[1], a3).map((v, i) => v + P3[i]);
    if (kind > 2.5) p = rotZ(p[0] - P2[0], p[1] - P2[1], a2).map((v, i) => v + P2[i]);
    if (kind > 1.5) p = rotZ(p[0] - P1[0], p[1] - P1[1], a1).map((v, i) => v + P1[i]);
    return [p[0], p[1], z];
  }
  if (kind === 5) return [x, y + Math.sin(x * 4.2 - t * 1.7 + param * 6.2831) * 0.12 + Math.sin(x * 9 + t * 1.1 + param * 3) * 0.03, z];
  if (kind === 6) {
    const ch = Math.floor(param * 8 + 0.01);
    const burst = smooth(0.6, 1, Math.sin(t * 0.7 + ch * 1.3));
    const w =
      Math.sin(x * 7 + t * 2 + ch * 1.7) * 0.5 +
      Math.sin(x * 17 - t * 3.3 + ch * 2.9) * (0.3 + burst * 0.4) +
      Math.sin(x * 41 + t * 5.7 + ch * 0.7) * 0.14;
    return [x, y + w * 0.085, z];
  }
  if (kind === 9) {
    const a = t * 0.5;
    return [Math.cos(a) * x + Math.sin(a) * z, y, -Math.sin(a) * x + Math.cos(a) * z];
  }
  return [x, y, z];
}

export type StillProps = {
  shape: ShapeKey;
  /** amplifiers: 0 = robot arm, 1 = VR headset */
  group?: 0 | 1;
  count?: number;
  width: number;
  height: number;
  /** rotation in radians: around the vertical axis, then the horizontal one */
  yaw?: number;
  tilt?: number;
  /** fraction of the box the shape fills */
  fit?: number;
  /** dot diameter in CSS px at the shape's centre depth */
  dot?: number;
  intensity?: number;
  /** frozen animation time for moving kinds (arm pose, waves) */
  time?: number;
  /** dark: glowing dust on black (the site); light: blue ink on white (the poster) */
  tone?: Tone;
  className?: string;
};

/** Points drawn into a `width` × `height` box; resolution ×3 so paper stays sharp. */
export function ParticleStill({
  shape: key,
  group,
  count = 36864,
  width,
  height,
  yaw = 0,
  tilt = 0,
  fit = 0.9,
  dot = 2.4,
  intensity = 1,
  time = 1.2,
  tone = "dark",
  className = "",
}: StillProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const SCALE = 3;
    el.width = Math.round(width * SCALE);
    el.height = Math.round(height * SCALE);
    const ctx = el.getContext("2d");
    if (!ctx) return;

    const data = shape(key, count);
    const r = rng(91);
    const pts: { x: number; y: number; z: number; seed: number; param: number }[] = [];
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(tilt), sx = Math.sin(tilt);
    for (let i = 0; i < count; i++) {
      const w = data[i * 4 + 3];
      const g = w >= 99.5 ? 1 : 0;
      const seed = r();
      if (group !== undefined && g !== group) continue;
      const rem = w - g * 100;
      const kind = Math.floor(rem + 0.0001);
      const param = rem - kind;
      let [x, y, z] = pose(data[i * 4], data[i * 4 + 1], data[i * 4 + 2], kind, param, time);
      // yaw, then tilt (shader order: rotY then rotX)
      [x, z] = [cy * x + sy * z, -sy * x + cy * z];
      [y, z] = [cx * y - sx * z, sx * y + cx * z];
      pts.push({ x, y, z, seed, param: rem < 1 ? rem : 0 });
    }
    if (!pts.length) return;

    // perspective as the Cortex camera (z = 6), then fit the projected box
    const proj = pts.map((p) => {
      const k = 6 / (6 - p.z * 1.2);
      return [p.x * k, p.y * k, k] as const;
    });
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const [x, y] of proj) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const s = Math.min(el.width / (maxX - minX || 1), el.height / (maxY - minY || 1)) * fit;
    const ox = el.width / 2 - ((minX + maxX) / 2) * s;
    const oy = el.height / 2 + ((minY + maxY) / 2) * s;

    const dots = dotSprites(tone);
    ctx.clearRect(0, 0, el.width, el.height);
    ctx.globalCompositeOperation = tone === "light" ? "source-over" : "lighter";
    ctx.globalAlpha = Math.min(intensity, 1);
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const [px, py, k] = proj[i];
      const near = Math.min(Math.max(p.z * 1.2 * 0.32 + 0.5, 0), 1);
      const b = Math.min(0.06 + p.seed * 0.2 + near * 0.2 + p.param * 0.62, MAX_B);
      const d = dot * SCALE * (0.7 + 0.8 * p.seed) * k;
      const sprite = dots[Math.min(BUCKETS - 1, Math.floor((b / MAX_B) * BUCKETS))];
      ctx.drawImage(sprite, ox + px * s - d / 2, oy - py * s - d / 2, d, d);
    }
    el.dataset.drawn = "1";
  }, [key, group, count, width, height, yaw, tilt, fit, dot, intensity, time, tone]);

  return <canvas ref={ref} aria-hidden="true" data-still="" className={className} style={{ width, height }} />;
}

/** A sparse field of dim dust for a sheet's background (the page's "dust" chapter, frozen). */
export function DustField({
  width,
  height,
  count = 2600,
  seed = 5,
  tone = "dark",
}: {
  width: number;
  height: number;
  count?: number;
  seed?: number;
  tone?: Tone;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const SCALE = 2;
    el.width = width * SCALE;
    el.height = height * SCALE;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    const r = rng(seed);
    const light = tone === "light";
    const dots = dotSprites(tone);
    ctx.globalCompositeOperation = light ? "source-over" : "lighter";
    for (let i = 0; i < count; i++) {
      const b = 0.05 + r() * 0.35 + (r() < 0.04 ? 0.5 : 0);
      const d = (1.6 + r() * 2.2) * SCALE;
      ctx.globalAlpha = light ? 0.18 + r() * 0.3 : 0.35 + r() * 0.4;
      ctx.drawImage(dots[Math.floor((b / MAX_B) * BUCKETS)], r() * el.width, r() * el.height, d, d);
    }
    el.dataset.drawn = "1";
  }, [width, height, count, seed, tone]);
  return <canvas ref={ref} aria-hidden="true" data-still="" className="pointer-events-none absolute inset-0" style={{ width, height }} />;
}

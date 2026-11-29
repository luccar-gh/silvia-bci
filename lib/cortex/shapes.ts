import { noise3D, rng } from "./noise";

/**
 * Procedural point clouds for the Cortex (SILVIA_LANDING.md §8.2).
 * Every shape returns `count` points as RGBA floats: xyz + w, where
 *   w = group * 100 + kind + param   (group 0/1, kind 0–9, param 0–0.99)
 * kinds: 0 static · 1–4 robot-arm segment · 5 travelling wave · 6 EEG channel line
 *        7 slow drift · 8 jitter · 9 orbit
 * Shapes are generated in code (no 3D model files, no licenses to track).
 */
export type ShapeKey =
  | "brain"
  | "signal"
  | "headset"
  | "chaos"
  | "flatline"
  | "bus"
  | "wavefield"
  | "amplifiers"
  | "dust"
  | "neuron";

type V3 = [number, number, number];

class Cloud {
  data: Float32Array;
  i = 0;
  constructor(public count: number) {
    this.data = new Float32Array(count * 4);
  }
  get full() {
    return this.i >= this.count;
  }
  push(x: number, y: number, z: number, w = 0) {
    if (this.i >= this.count) return;
    const o = this.i * 4;
    this.data[o] = x;
    this.data[o + 1] = y;
    this.data[o + 2] = z;
    this.data[o + 3] = w;
    this.i++;
  }
}

const TAU = Math.PI * 2;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const len = (v: V3) => Math.hypot(v[0], v[1], v[2]);
const normalize = (v: V3): V3 => {
  const l = len(v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const randDir = (r: () => number): V3 => {
  const u = r() * 2 - 1;
  const th = r() * TAU;
  const s = Math.sqrt(1 - u * u);
  return [s * Math.cos(th), s * Math.sin(th), u];
};
const gauss = (r: () => number) => {
  const u = Math.max(r(), 1e-6);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r());
};
function basis(d: V3): [V3, V3] {
  const up: V3 = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = normalize(cross(d, up));
  return [u, cross(d, u)];
}

/** Center a cloud on the origin and fit it inside a sphere of `radius`. */
function fit(c: Cloud, radius = 1) {
  const d = c.data;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < c.count; i++) {
    for (let k = 0; k < 3; k++) {
      const v = d[i * 4 + k];
      if (v < min[k]) min[k] = v;
      if (v > max[k]) max[k] = v;
    }
  }
  const center = [0, 1, 2].map((k) => (min[k] + max[k]) / 2);
  const half = Math.max(...[0, 1, 2].map((k) => (max[k] - min[k]) / 2));
  const s = radius / half;
  for (let i = 0; i < c.count; i++) for (let k = 0; k < 3; k++) d[i * 4 + k] = (d[i * 4 + k] - center[k]) * s;
}

function shuffle(c: Cloud, r: () => number) {
  const d = c.data;
  for (let i = c.count - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    for (let k = 0; k < 4; k++) {
      const t = d[i * 4 + k];
      d[i * 4 + k] = d[j * 4 + k];
      d[j * 4 + k] = t;
    }
  }
}

/* ───────────────────────────── BRAIN ───────────────────────────── */

function brain(count: number, seed = 7): Float32Array {
  const r = rng(seed);
  const n = noise3D(r);
  const c = new Cloud(count);

  type Ell = { c: V3; r: V3; body: 0 | 1 };
  const ells: Ell[] = [];
  for (const h of [-1, 1]) {
    ells.push({ c: [h * 0.36, 0.08, 0.0], r: [0.34, 0.5, 0.8], body: 0 }); // cerebrum core
    ells.push({ c: [h * 0.33, 0.06, 0.42], r: [0.31, 0.45, 0.42], body: 0 }); // frontal
    ells.push({ c: [h * 0.3, 0.0, -0.55], r: [0.28, 0.38, 0.35], body: 0 }); // occipital
    ells.push({ c: [h * 0.42, -0.26, 0.14], r: [0.24, 0.21, 0.48], body: 0 }); // temporal
    ells.push({ c: [h * 0.19, -0.42, -0.5], r: [0.24, 0.17, 0.25], body: 1 }); // cerebellum
  }
  const inside = (x: number, y: number, z: number, e: Ell, k = 0.985) => {
    const dx = (x - e.c[0]) / e.r[0];
    const dy = (y - e.c[1]) / e.r[1];
    const dz = (z - e.c[2]) / e.r[2];
    return dx * dx + dy * dy + dz * dz < k;
  };
  const area = (e: Ell) => {
    const [a, b, cc] = e.r;
    const p = 1.6;
    return 4 * Math.PI * Math.pow((Math.pow(a * b, p) + Math.pow(a * cc, p) + Math.pow(b * cc, p)) / 3, 1 / p);
  };
  const weights = ells.map(area);
  const total = weights.reduce((s, w) => s + w, 0);
  const pick = (only?: 0 | 1) => {
    for (;;) {
      let t = r() * total;
      for (let i = 0; i < ells.length; i++) {
        t -= weights[i];
        if (t <= 0) {
          if (only === undefined || ells[i].body === only) return ells[i];
          break;
        }
      }
    }
  };
  const ridgeAt = (x: number, y: number, z: number) => {
    const f = 3.6;
    const v = n(x * f, y * f, z * f) + 0.5 * n(x * f * 2.2 + 7.1, y * f * 2.2 - 3.3, z * f * 2.2 + 1.7);
    return 1 - Math.min(Math.abs(v), 1);
  };

  const nStem = Math.floor(count * 0.045);
  const nInterior = Math.floor(count * 0.11);
  const nSurface = count - nStem - nInterior;

  let guard = 0;
  while (c.i < nSurface && guard++ < count * 80) {
    const e = pick();
    const [dx, dy, dz] = randDir(r);
    let x = e.c[0] + e.r[0] * dx;
    let y = e.c[1] + e.r[1] * dy;
    let z = e.c[2] + e.r[2] * dz;
    let hidden = false;
    for (const o of ells) {
      if (o !== e && inside(x, y, z, o)) {
        hidden = true;
        break;
      }
    }
    if (hidden) continue;
    const nrm = normalize([dx / e.r[0], dy / e.r[1], dz / e.r[2]]);
    if (e.body === 0) {
      const ridge = ridgeAt(x, y, z);
      if (r() > 0.035 + 0.965 * Math.pow(ridge, 8)) continue;
      const depth = 0.032 * Math.pow(ridge, 3);
      x -= nrm[0] * depth;
      y -= nrm[1] * depth;
      z -= nrm[2] * depth;
      c.push(x, y, z, Math.pow(ridge, 4) * 0.95);
      continue;
    } else {
      // cerebellum folia: fine concentric bands
      const d = Math.hypot(x, y + 0.25, z + 0.3);
      const s = Math.abs(Math.sin(d * 110 + n(x * 6, y * 6, z * 6) * 1.6));
      if (r() > 0.12 + 0.88 * Math.pow(s, 10)) continue;
    }
    c.push(x, y, z, 0.5);
  }

  guard = 0;
  while (c.i < nSurface + nInterior && guard++ < count * 200) {
    const e = pick(0);
    const [dx, dy, dz] = randDir(r);
    const k = 0.3 + 0.62 * r();
    const x = e.c[0] + e.r[0] * dx * k;
    const y = e.c[1] + e.r[1] * dy * k;
    const z = e.c[2] + e.r[2] * dz * k;
    if (r() > 0.04 + 0.96 * Math.pow(ridgeAt(x * 1.3, y * 1.3, z * 1.3), 9)) continue;
    c.push(x, y, z, 0);
  }

  // brainstem
  const A: V3 = [0, -0.3, -0.22];
  const B: V3 = [0, -0.98, -0.1];
  while (!c.full) {
    const t = r();
    const rad = lerp(0.09, 0.065, t);
    const a = r() * TAU;
    if (r() > 0.3 + 0.7 * Math.pow(Math.abs(Math.sin(a * 6 + t * 3)), 4)) continue;
    c.push(lerp(A[0], B[0], t) + Math.cos(a) * rad, lerp(A[1], B[1], t), lerp(A[2], B[2], t) + Math.sin(a) * rad, 0);
  }

  fit(c, 1);
  shuffle(c, r);
  return c.data;
}

/* ───────────────────────────── NEURON ───────────────────────────── */

function neuron(count: number, seed = 21): Float32Array {
  const r = rng(seed);
  const c = new Cloud(count);
  type Seg = { a: V3; b: V3; ra: number; rb: number };
  const segs: Seg[] = [];

  const grow = (start: V3, dir: V3, length: number, radius: number, depth: number, wiggle = 0.38) => {
    const steps = 7;
    let p = start;
    let d = dir;
    for (let s = 0; s < steps; s++) {
      const w = randDir(r);
      d = normalize([d[0] + w[0] * wiggle, d[1] + w[1] * wiggle, d[2] + w[2] * wiggle]);
      const q: V3 = [p[0] + (d[0] * length) / steps, p[1] + (d[1] * length) / steps, p[2] + (d[2] * length) / steps];
      const r0 = radius * (1 - (s / steps) * 0.45);
      const r1 = radius * (1 - ((s + 1) / steps) * 0.45);
      segs.push({ a: p, b: q, ra: r0, rb: r1 });
      p = q;
    }
    if (depth > 0) {
      const [u, v] = basis(d);
      for (let b = 0; b < 2; b++) {
        const ang = r() * TAU;
        const spread = 0.55 + r() * 0.4;
        const nd = normalize([
          d[0] + (u[0] * Math.cos(ang) + v[0] * Math.sin(ang)) * spread,
          d[1] + (u[1] * Math.cos(ang) + v[1] * Math.sin(ang)) * spread,
          d[2] + (u[2] * Math.cos(ang) + v[2] * Math.sin(ang)) * spread,
        ]);
        grow(p, nd, length * (0.62 + r() * 0.15), radius * 0.62, depth - 1, wiggle);
      }
    }
  };

  const axonDir = normalize([-0.95, -0.3, 0.15]);
  for (let k = 0; k < 7; k++) {
    let d = randDir(r);
    if (d[0] * axonDir[0] + d[1] * axonDir[1] + d[2] * axonDir[2] > 0.3) d = [-d[0], -d[1], -d[2]];
    grow([d[0] * 0.11, d[1] * 0.11, d[2] * 0.11], d, 0.42 + r() * 0.18, 0.04, 3);
  }
  grow([axonDir[0] * 0.12, axonDir[1] * 0.12, axonDir[2] * 0.12], axonDir, 1.45, 0.028, 1, 0.16);

  // soma: noisy sphere, ~16%
  const nSoma = Math.floor(count * 0.16);
  const nz = noise3D(r);
  while (c.i < nSoma) {
    const d = randDir(r);
    const rad = 0.13 * (1 + 0.18 * nz(d[0] * 2, d[1] * 2, d[2] * 2)) * (r() < 0.85 ? 1 : 0.5 + r() * 0.5);
    c.push(d[0] * rad, d[1] * rad, d[2] * rad, 0);
  }

  const w = segs.map((s) => Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1], s.b[2] - s.a[2]) * (s.ra + 0.006));
  const total = w.reduce((a, b) => a + b, 0);
  const cumulative: number[] = [];
  w.reduce((acc, v, i) => (cumulative[i] = acc + v), 0);
  while (!c.full) {
    const t = r() * total;
    let lo = 0;
    let hi = cumulative.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cumulative[mid] < t) lo = mid + 1;
      else hi = mid;
    }
    const s = segs[lo];
    const u = r();
    const axis = normalize([s.b[0] - s.a[0], s.b[1] - s.a[1], s.b[2] - s.a[2]]);
    const [bu, bv] = basis(axis);
    const rad = lerp(s.ra, s.rb, u) * (0.75 + 0.25 * r());
    const ang = r() * TAU;
    c.push(
      lerp(s.a[0], s.b[0], u) + (bu[0] * Math.cos(ang) + bv[0] * Math.sin(ang)) * rad,
      lerp(s.a[1], s.b[1], u) + (bu[1] * Math.cos(ang) + bv[1] * Math.sin(ang)) * rad,
      lerp(s.a[2], s.b[2], u) + (bu[2] * Math.cos(ang) + bv[2] * Math.sin(ang)) * rad,
      0,
    );
  }
  fit(c, 1);
  shuffle(c, r);
  return c.data;
}

/* ──────────────────── AMPLIFIERS: robot arm + VR headset ──────────────────── */

/** Pivots used by the articulation shader; keep in sync with shaders.ts. */
export const ARM = {
  base: [-0.3, -0.92, 0] as V3,
  P1: [-0.3, -0.55, 0] as V3,
  P2: [-0.18, 0.28, 0] as V3,
  P3: [0.42, 0.5, 0] as V3,
};

function cylinder(c: Cloud, r: () => number, a: V3, b: V3, rad: number, n: number, w: number, rim = 0.25) {
  const axis = normalize([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  const [u, v] = basis(axis);
  for (let i = 0; i < n; i++) {
    let t = r();
    if (r() < rim) t = r() < 0.5 ? r() * 0.02 : 1 - r() * 0.02;
    const ang = r() * TAU;
    const rr = rad * (r() < 0.12 ? r() : 1);
    c.push(
      lerp(a[0], b[0], t) + (u[0] * Math.cos(ang) + v[0] * Math.sin(ang)) * rr,
      lerp(a[1], b[1], t) + (u[1] * Math.cos(ang) + v[1] * Math.sin(ang)) * rr,
      lerp(a[2], b[2], t) + (u[2] * Math.cos(ang) + v[2] * Math.sin(ang)) * rr,
      w,
    );
  }
}

function sphere(c: Cloud, r: () => number, center: V3, rad: number, n: number, w: number) {
  for (let i = 0; i < n; i++) {
    const d = randDir(r);
    // equator ring reads as a mechanical joint
    const k = r() < 0.2 ? 1.04 : 1;
    const y = r() < 0.2 ? d[1] * 0.05 : d[1];
    c.push(center[0] + d[0] * rad * k, center[1] + y * rad, center[2] + d[2] * rad * k, w);
  }
}

function box(c: Cloud, r: () => number, center: V3, half: V3, n: number, w: number) {
  const [hx, hy, hz] = half;
  const areas = [hy * hz, hy * hz, hx * hz, hx * hz, hx * hy, hx * hy];
  const total = areas.reduce((a, b) => a + b, 0);
  for (let i = 0; i < n; i++) {
    let t = r() * total;
    let f = 0;
    while (t > areas[f]) t -= areas[f++];
    const s1 = r() * 2 - 1;
    const s2 = r() * 2 - 1;
    const p: V3 =
      f < 2
        ? [f === 0 ? hx : -hx, s1 * hy, s2 * hz]
        : f < 4
          ? [s1 * hx, f === 2 ? hy : -hy, s2 * hz]
          : [s1 * hx, s2 * hy, f === 4 ? hz : -hz];
    c.push(center[0] + p[0], center[1] + p[1], center[2] + p[2], w);
  }
}

function robotArm(c: Cloud, n: number, r: () => number) {
  const { base, P1, P2, P3 } = ARM;
  const q = (f: number) => Math.floor(n * f);
  cylinder(c, r, [base[0], -0.96, 0], [base[0], -0.88, 0], 0.38, q(0.11), 0, 0.5);
  cylinder(c, r, [base[0], -0.88, 0], [base[0], -0.64, 0], 0.22, q(0.1), 1, 0.35);
  sphere(c, r, P1, 0.17, q(0.1), 1);
  cylinder(c, r, P1, P2, 0.105, q(0.2), 2, 0.15);
  sphere(c, r, P2, 0.13, q(0.07), 2);
  cylinder(c, r, P2, P3, 0.082, q(0.16), 3, 0.15);
  sphere(c, r, P3, 0.09, q(0.05), 3);
  box(c, r, [0.52, 0.5, 0], [0.08, 0.06, 0.07], q(0.07), 4);
  box(c, r, [0.68, 0.575, 0], [0.09, 0.012, 0.035], q(0.06), 4);
  box(c, r, [0.68, 0.425, 0], [0.09, 0.012, 0.035], q(0.06), 4);
}

function vrHeadset(c: Cloud, n: number, r: () => number) {
  const G = 100;
  const q = (f: number) => Math.floor(n * f);
  const spow = (v: number, e: number) => Math.sign(v) * Math.pow(Math.abs(v), e);
  // visor: superellipsoid, boxy
  for (let i = 0; i < q(0.44); i++) {
    const u = (r() - 0.5) * Math.PI;
    const v = (r() * 2 - 1) * Math.PI;
    const e = 0.32;
    c.push(
      0.6 * spow(Math.cos(u), e) * spow(Math.cos(v), e),
      0.05 + 0.33 * spow(Math.sin(u), e),
      0.2 + 0.24 * spow(Math.cos(u), e) * spow(Math.sin(v), e),
      G,
    );
  }
  // face cushion ring
  for (let i = 0; i < q(0.1); i++) {
    const a = r() * TAU;
    const t = r() * TAU;
    c.push((0.52 + 0.04 * Math.cos(t)) * Math.cos(a), 0.05 + (0.26 + 0.04 * Math.cos(t)) * Math.sin(a), -0.06 + 0.04 * Math.sin(t), G);
  }
  // side strap (horizontal band around the head)
  for (let i = 0; i < q(0.17); i++) {
    const a = Math.PI * (0.06 + r() * 0.88);
    const h = (r() - 0.5) * 0.09;
    c.push(0.6 * Math.cos(a), 0.05 + h, -0.06 - 0.62 * Math.sin(a), G);
  }
  // top strap
  for (let i = 0; i < q(0.07); i++) {
    const a = Math.PI * (0.08 + r() * 0.84);
    const w = (r() - 0.5) * 0.08;
    c.push(w, 0.05 + 0.52 * Math.sin(a), -0.06 - 0.32 * (1 - Math.cos(a)), G);
  }
  // orbiting "world" ring + a small planet: kind 9 rotates in the shader
  for (let i = 0; i < q(0.15); i++) {
    const a = r() * TAU;
    const rad = 1.02 + gauss(r) * 0.012;
    c.push(Math.cos(a) * rad, 0.05 + Math.sin(a) * 0.18, Math.sin(a) * rad, G + 9);
  }
  while (c.i < c.count) {
    const d = randDir(r);
    const rad = 0.075 * Math.cbrt(r());
    c.push(1.02 + d[0] * rad, 0.05 + d[1] * rad, d[2] * rad, G + 9);
  }
}

function amplifiers(count: number, seed = 33): Float32Array {
  const r = rng(seed);
  const c = new Cloud(count);
  const half = Math.floor(count / 2);
  robotArm(c, half, r);
  while (c.i < half) c.push(ARM.base[0] + (r() - 0.5) * 0.7, -0.92, (r() - 0.5) * 0.7, 0);
  vrHeadset(c, count - half, r);
  return c.data;
}

/* ───────────────────────────── HEADSET ───────────────────────────── */

/**
 * "How a brain headset works" (iteration 4): an open-frame EEG headset in the style of OpenBCI's
 * Ultracortex Mark IV (no name or logo), on its own, without a head. A 3D-printed lattice: curved
 * struts join 35 nodes; each node is an octagonal ring holding an electrode in a round holder that
 * stands out of the frame; the amplifier board sits on a mount at the back.
 *
 * It turns slowly in the section (the engine's "signal" chapter), so it looks right from every side:
 * an open frame, evenly bright; the renderer's depth shading tells near from far.
 *
 * Built around an unseen head: the front is +z, the wearer's left is +x. Directions are θ (degrees
 * from the top of the head) and φ (degrees round from the front, toward the left).
 */
/** how far the camera looks down on it, so the top of the frame shows (the engine's `pitch`) */
export const HEADSET_PITCH = 0.34;

const HEAD: V3 = [0.5, 0.56, 0.62]; // the half-sizes of the unseen head
const D2R = Math.PI / 180;
const dir = (th: number, ph: number): V3 => [Math.sin(th * D2R) * Math.sin(ph * D2R), Math.cos(th * D2R), Math.sin(th * D2R) * Math.cos(ph * D2R)];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** a point at `k` × the head's surface, in the direction `u` */
const onHead = (u: V3, k: number): V3 => {
  const d = normalize(u);
  return [HEAD[0] * d[0] * k, HEAD[1] * d[1] * k, HEAD[2] * d[2] * k];
};
/** the outward normal of the head's surface at `p` */
const normalAt = (p: V3): V3 => normalize([p[0] / HEAD[0] ** 2, p[1] / HEAD[1] ** 2, p[2] / HEAD[2] ** 2]);
const FRAME = 1.1; // the frame stands a little off the head
const slerp = (a: V3, b: V3, t: number): V3 => normalize([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);

/**
 * The 35 nodes, in rings round the top (each ring turned half a step from the one above). The lowest
 * ring follows the head down: at the brow in front, lower over the temples and lower still behind;
 * four more sit low at the back, over the occipital area.
 */
const RINGS: number[][] = [];
const NODES: V3[] = (() => {
  const out: V3[] = [dir(0, 0)];
  RINGS.push([0]);
  const rings: [number, number, number][] = [
    [27, 6, 0],
    [55, 11, 16],
    [84, 13, 0],
  ];
  rings.forEach(([th, n, off], k) => {
    const idx: number[] = [];
    for (let i = 0; i < n; i++) {
      const ph = off + (360 / n) * i;
      const low = k === 2 ? 6 * Math.sin(ph * D2R) ** 2 + 9 * (1 - Math.cos(ph * D2R)) : 0;
      idx.push(out.length);
      out.push(dir(th + low, ph));
    }
    RINGS.push(idx);
  });
  const back: number[] = [];
  for (const ph of [140, 165, -165, -140]) {
    back.push(out.length);
    out.push(dir(118, ph));
  }
  RINGS.push(back);
  return out;
})();
const angle = (a: V3, b: V3) => Math.acos(Math.max(-1, Math.min(1, dot(a, b))));
/**
 * The struts, laid out like a spider's web so none cross: each ring is a closed loop (the back row
 * an open one), and every node is joined to the nearest node of the ring above it.
 */
const STRUTS: [number, number][] = (() => {
  const out: [number, number][] = [];
  for (let k = 1; k <= 3; k++) {
    const ring = RINGS[k];
    ring.forEach((a, i) => out.push([a, ring[(i + 1) % ring.length]]));
  }
  const back = RINGS[4];
  for (let i = 0; i < back.length - 1; i++) out.push([back[i], back[i + 1]]);
  for (let k = 1; k <= 4; k++) {
    const above = RINGS[k === 4 ? 3 : k - 1];
    for (const a of RINGS[k]) {
      const near = above.slice().sort((x, y) => angle(NODES[a], NODES[x]) - angle(NODES[a], NODES[y]));
      out.push([a, near[0]]);
      if (k === 4) out.push([a, near[1]]); // the back row hangs from two nodes each
    }
  }
  return out;
})();
const BOARD = { th: 78, ph: -136 }; // the board's mount, at the back, turned toward the side the viewer sees

function headset(count: number, seed = 23): Float32Array {
  const r = rng(seed);
  const c = new Cloud(count);
  const add = (p: V3, w: number, j = 0.002) => c.push(p[0] + gauss(r) * j, p[1] + gauss(r) * j, p[2] + gauss(r) * j, w);
  /** a point of the frame (the normal is kept for the call sites' clarity; the frame is evenly lit) */
  const put = (p: V3, _n: V3, w: number, j = 0.0015) => add(p, w, j);
  /** axes on the head at direction `u`: `a` round the head (level), `b` up toward the top */
  const axes = (u: V3, k: number) => {
    const p = onHead(u, k);
    const n = normalAt(p);
    const a0 = cross([0, 1, 0], n);
    const a = Math.hypot(...a0) < 1e-3 ? ([1, 0, 0] as V3) : normalize(a0);
    return { p, n, a, b: cross(n, a) };
  };
  const at = (f: { p: V3; n: V3; a: V3; b: V3 }, x: number, y: number, h = 0): V3 => [
    f.p[0] + f.a[0] * x + f.b[0] * y + f.n[0] * h,
    f.p[1] + f.a[1] * x + f.b[1] * y + f.n[1] * h,
    f.p[2] + f.a[2] * x + f.b[2] * y + f.n[2] * h,
  ];

  const nStruts = Math.floor(count * 0.42);
  const nNodes = Math.floor(count * 0.14);
  const nHolders = Math.floor(count * 0.28);
  const NR = 0.056; // a node's ring (octagon) radius
  const SW = 0.024; // a strut's half width
  const lens = STRUTS.map(([i, j]) => Math.acos(Math.max(-1, Math.min(1, dot(NODES[i], NODES[j])))));
  const totalLen = lens.reduce((a, b) => a + b, 0);

  // 1 · the struts: curved ribbons over the head, two bright edges and a faint face, ending at the rings
  let end = c.i + nStruts;
  while (c.i < end) {
    let t0 = r() * totalLen;
    let k = 0;
    while (k < lens.length - 1 && t0 > lens[k]) t0 -= lens[k++];
    const [i, j] = STRUTS[k];
    const span = lens[k];
    const cut = Math.min(0.45, (NR * 1.6) / span); // stop at the node rings
    const t = cut + r() * (1 - 2 * cut);
    const u = slerp(NODES[i], NODES[j], t);
    const p = onHead(u, FRAME);
    const n = normalAt(p);
    const along = normalize(cross(n, cross(slerp(NODES[i], NODES[j], Math.min(1, t + 0.01)), u)));
    const side = normalize(cross(n, along));
    const edge = r() < 0.7;
    const o = edge ? (r() < 0.5 ? -SW : SW) : (r() * 2 - 1) * SW;
    put([p[0] + side[0] * o, p[1] + side[1] * o, p[2] + side[2] * o], n, edge ? 0.62 : 0.24);
  }

  // 2 · the nodes: an octagonal ring on the frame
  end = c.i + nNodes;
  while (c.i < end) {
    const f = axes(NODES[Math.floor(r() * NODES.length)], FRAME);
    const k8 = Math.floor(r() * 8);
    const a0 = (k8 * 45 + 22.5) * D2R;
    const a1 = ((k8 + 1) * 45 + 22.5) * D2R;
    const t = r();
    const rr = NR * (r() < 0.75 ? 1 : 0.62); // outer and inner edge of the ring
    put(at(f, rr * (Math.cos(a0) + (Math.cos(a1) - Math.cos(a0)) * t), rr * (Math.sin(a0) + (Math.sin(a1) - Math.sin(a0)) * t), 0.004), f.n, 0.66);
  }

  // 3 · the electrode holders: a round body standing out of each ring, a ridged cap and the electrode's end
  end = c.i + nHolders;
  while (c.i < end) {
    const f = axes(NODES[Math.floor(r() * NODES.length)], FRAME);
    const pick = r();
    const ang = r() * TAU;
    const HR = 0.036;
    const HH = 0.072;
    let p: V3;
    let w: number;
    if (pick < 0.32) [p, w] = [at(f, Math.cos(ang) * HR, Math.sin(ang) * HR, HH), 0.8]; // the cap's rim
    else if (pick < 0.46) {
      const ridge = Math.round(ang / (TAU / 10)) * (TAU / 10); // the cap's ridges, for grip
      const rr = HR * (0.45 + r() * 0.55);
      [p, w] = [at(f, Math.cos(ridge) * rr, Math.sin(ridge) * rr, HH), 0.6];
    } else if (pick < 0.58) [p, w] = [at(f, Math.cos(ang) * HR * 0.3 * Math.sqrt(r()), Math.sin(ang) * HR * 0.3 * Math.sqrt(r()), HH + 0.002), 0.97];
    else if (pick < 0.88) [p, w] = [at(f, Math.cos(ang) * HR, Math.sin(ang) * HR, r() * HH), 0.4]; // the body
    else [p, w] = [at(f, Math.cos(ang) * HR * 0.5, Math.sin(ang) * HR * 0.5, -r() * 0.05), 0.3]; // the electrode, down to the scalp
    put(p, f.n, w, 0.0008);
  }

  // 4 · the board on its mount at the back: the board's edge, its chips, a row of pins, a light, the mount's arms
  const bf = axes(dir(BOARD.th, BOARD.ph), FRAME + 0.06);
  while (!c.full) {
    const pick = r();
    const [bx, by] = [0.15, 0.11];
    let q: V3;
    let w: number;
    if (pick < 0.38) {
      const t = r() * 2 - 1;
      const s4 = Math.floor(r() * 4);
      const e: [number, number] = s4 === 0 ? [t * bx, by] : s4 === 1 ? [t * bx, -by] : s4 === 2 ? [bx, t * by] : [-bx, t * by];
      [q, w] = [at(bf, e[0], e[1], 0), 0.7];
    } else if (pick < 0.62) {
      const chips: [number, number, number, number][] = [
        [-0.07, 0.03, 0.04, 0.035],
        [0.04, 0.02, 0.05, 0.05],
        [0.06, -0.06, 0.025, 0.02],
      ];
      const [cx, cy, hx, hy] = chips[Math.floor(r() * chips.length)];
      const t = r() * 2 - 1;
      const s4 = Math.floor(r() * 4);
      const e: [number, number] = s4 === 0 ? [t * hx, hy] : s4 === 1 ? [t * hx, -hy] : s4 === 2 ? [hx, t * hy] : [-hx, t * hy];
      [q, w] = [at(bf, cx + e[0], cy + e[1], 0.006), 0.55];
    } else if (pick < 0.78) {
      const k16 = Math.floor(r() * 16); // a row of header pins along the bottom edge
      [q, w] = [at(bf, -0.12 + k16 * 0.016, -0.085, 0.008), 0.75];
    } else if (pick < 0.82) {
      [q, w] = [at(bf, -0.11, 0.08, 0.01), 0.99]; // the light
    } else if (pick < 0.9) {
      [q, w] = [at(bf, (r() * 2 - 1) * bx * 0.95, (r() * 2 - 1) * by * 0.95, 0), 0.14]; // the board's face
    } else {
      const s4 = Math.floor(r() * 4); // the mount: four short legs down to the frame
      const [lx, ly] = [s4 % 2 ? bx * 0.8 : -bx * 0.8, s4 < 2 ? by * 0.8 : -by * 0.8];
      [q, w] = [at(bf, lx, ly, -r() * 0.06), 0.45];
    }
    add(q, w, 0.0012);
  }

  fit(c, 1);
  shuffle(c, r);
  return c.data;
}

/* ───────────────────────────── LINES & FIELDS ───────────────────────────── */

function signal(count: number, brainData: Float32Array, seed = 5): Float32Array {
  const r = rng(seed);
  const c = new Cloud(count);
  const nBrain = Math.floor(count * 0.62);
  for (let i = 0; i < nBrain; i++) c.push(brainData[i * 4], brainData[i * 4 + 1], brainData[i * 4 + 2], 0);
  while (!c.full) {
    const s = Math.floor(r() * 5);
    c.push(r() * 2 - 1, (s - 2) * 0.04 + gauss(r) * 0.008, gauss(r) * 0.05, 100 + 5 + s * 0.19);
  }
  return c.data;
}

function chaos(count: number, seed = 9): Float32Array {
  const r = rng(seed);
  const c = new Cloud(count);
  const curves: V3[][] = Array.from({ length: 25 }, () => [
    [-1, r() * 2 - 1, (r() - 0.5) * 0.4],
    [-0.8 + r(), (r() * 2 - 1) * 1.5, (r() - 0.5) * 0.8],
    [-0.2 + r(), (r() * 2 - 1) * 1.5, (r() - 0.5) * 0.8],
    [1, r() * 2 - 1, (r() - 0.5) * 0.4],
  ]);
  const nCurves = Math.floor(count * 0.86);
  while (c.i < nCurves) {
    const [p0, p1, p2, p3] = curves[Math.floor(r() * curves.length)];
    const t = r();
    const m = 1 - t;
    const b = [m * m * m, 3 * m * m * t, 3 * m * t * t, t * t * t];
    c.push(
      b[0] * p0[0] + b[1] * p1[0] + b[2] * p2[0] + b[3] * p3[0] + gauss(r) * 0.01,
      b[0] * p0[1] + b[1] * p1[1] + b[2] * p2[1] + b[3] * p3[1] + gauss(r) * 0.01,
      b[0] * p0[2] + b[1] * p1[2] + b[2] * p2[2] + b[3] * p3[2] + gauss(r) * 0.02,
      8,
    );
  }
  while (!c.full) c.push(r() * 2 - 1, r() * 2 - 1, (r() - 0.5) * 0.6, 8);
  return c.data;
}

function flatline(count: number, seed = 11): Float32Array {
  const r = rng(seed);
  const c = new Cloud(count);
  while (!c.full) c.push(r() * 2 - 1, gauss(r) * 0.0035, gauss(r) * 0.03, 0);
  return c.data;
}

function bus(count: number, seed = 13): Float32Array {
  const r = rng(seed);
  const c = new Cloud(count);
  while (!c.full) {
    const s = Math.floor(r() * 3);
    c.push(r() * 2 - 1, (s - 1) * 0.012 + gauss(r) * 0.004, gauss(r) * 0.02, 5 + s * 0.01);
  }
  return c.data;
}

function wavefield(count: number, seed = 17): Float32Array {
  const r = rng(seed);
  const c = new Cloud(count);
  while (!c.full) {
    const ch = Math.floor(r() * 8);
    c.push(r() * 2 - 1, (ch - 3.5) / 3.5 + gauss(r) * 0.006, gauss(r) * 0.04, 6 + ch / 8 + 0.001);
  }
  return c.data;
}

function dust(count: number, seed = 19): Float32Array {
  const r = rng(seed);
  const c = new Cloud(count);
  const nFree = Math.floor(count * 0.62);
  while (c.i < nFree) c.push(r() * 2 - 1, r() * 2 - 1, (r() - 0.5) * 1.2, 7);
  // "+" crosshair markers on a 7×5 grid: a nod to the page's hairline grid
  while (!c.full) {
    const gx = Math.floor(r() * 7) / 3 - 1;
    const gy = Math.floor(r() * 5) / 2 - 1;
    const t = (r() - 0.5) * 0.05;
    const j = gauss(r) * 0.0015;
    if (r() < 0.5) c.push(gx + t, gy + j, 0, 0);
    else c.push(gx + j, gy + t * 1.6, 0, 0);
  }
  return c.data;
}

export function buildShape(key: ShapeKey, count: number, brainData?: Float32Array): Float32Array {
  switch (key) {
    case "brain":
      return brain(count);
    case "signal":
      return signal(count, brainData ?? brain(count));
    case "headset":
      return headset(count);
    case "chaos":
      return chaos(count);
    case "flatline":
      return flatline(count);
    case "bus":
      return bus(count);
    case "wavefield":
      return wavefield(count);
    case "amplifiers":
      return amplifiers(count);
    case "dust":
      return dust(count);
    case "neuron":
      return neuron(count);
  }
}

/** Random sphere used before the brain assembles. */
export function scatter(count: number, radius: number, seed = 3): Float32Array {
  const r = rng(seed);
  const out = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const d = randDir(r);
    const rad = radius * Math.cbrt(r());
    out[i * 4] = d[0] * rad;
    out[i * 4 + 1] = d[1] * rad;
    out[i * 4 + 2] = d[2] * rad * 0.4;
    out[i * 4 + 3] = 0;
  }
  return out;
}

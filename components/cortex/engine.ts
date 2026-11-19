import * as THREE from "three";
import { GPUComputationRenderer, type Variable } from "three/examples/jsm/misc/GPUComputationRenderer.js";
import { scatter, type ShapeKey } from "@/lib/cortex/shapes";
import { pointer } from "@/lib/pointer";
import { pulses, store, type Chapter } from "@/lib/store";
import { pointsFragment, pointsVertex, positionShader, velocityShader } from "./shaders";

type Vec = [number, number, number];
/**
 * A group's placement. With `anchor`, the shape is centered on that element's
 * box and scaled to it every frame, so it scrolls and reflows with the layout
 * (`fit` × half the box's short side, or the long side with `cover`).
 */
type Xf = { s: Vec; o: Vec; spin: number; anchor?: string; fit?: number; cover?: boolean };
type Cfg = { shape: ShapeKey; a: Xf; b: Xf; intensity: number; pulses: boolean };

const still: Xf = { s: [1, 1, 1], o: [0, 0, 0], spin: 0 };

/** Where and how the particles live in each chapter (SILVIA_LANDING.md §8.5). */
/**
 * On phones (and in the calm `quiet` setting) the text fills the screen, so shapes only
 * appear where the layout gives them a stage of their own (hero, Amplifiers,
 * the neurons, the signup terminal). Elsewhere they dissolve into faint dust.
 */
const QUIET_DUST: Partial<Record<Chapter, number>> = {
  manifesto: 0.1,
  signal: 0.12,
  problem: 0.1,
  protocol: 0.08,
  compat: 0.1,
  developers: 0.1,
  usecases: 0.1,
  principles: 0.1,
  faq: 0.1,
  footer: 0.08,
};

/** The calm setting on larger screens: the brain and the signal stay; the rest is faint dust (the problem too: its wave behind the untangling was too much). */
const CALM_DUST: Partial<Record<Chapter, number>> = {
  problem: 0.06,
  protocol: 0.06,
  developers: 0.08,
  usecases: 0.08,
  principles: 0.08,
  faq: 0.08,
  footer: 0.06,
};

function chapterConfig(ch: Chapter, vw: number, vh: number, mobile: boolean, phase: number, quiet = false): Cfg {
  const brainSize = mobile ? Math.min(vw * 0.4, vh * 0.28) : Math.min(vh * 0.44, vw * 0.27);
  const uni = (k: number): Vec => [k, k, k];
  const dust = mobile ? QUIET_DUST[ch] : quiet ? CALM_DUST[ch] : undefined;
  if (dust !== undefined)
    return { shape: "dust", a: { s: [vw * 0.62, vh * 0.6, 1.2], o: [0, 0, 0], spin: 0 }, b: still, intensity: dust, pulses: false };
  switch (ch) {
    case "hero":
      return {
        shape: "brain",
        a: mobile
          ? { s: uni(brainSize), o: [0, 0, 0], spin: 0.08, anchor: '[data-anchor="hero-stage"]', fit: 1.05 }
          : { s: uni(brainSize), o: [vw * 0.13, -vh * 0.02, 0], spin: 0.08 },
        b: still,
        intensity: 1,
        pulses: true,
      };
    case "manifesto":
      return {
        shape: "brain",
        a: { s: uni(brainSize * 0.72), o: mobile ? [0, vh * 0.32, 0] : [vw * 0.33, vh * 0.04, 0], spin: 0.05 },
        b: still,
        intensity: mobile ? 0.16 : 0.55,
        pulses: true,
      };
    case "signal":
      return {
        shape: "signal",
        a: { s: uni(brainSize * 0.55), o: mobile ? [0, vh * 0.3, 0] : [-vw * 0.3, vh * 0.16, 0], spin: 0.06 },
        b: { s: [vw * 0.56, vh * 0.55, 1], o: [0, -vh * 0.12, 0], spin: 0 },
        intensity: mobile ? 0.38 : 0.7,
        pulses: false,
      };
    case "problem":
      if (phase === 0)
        return { shape: "chaos", a: { s: [vw * 0.4, vh * 0.3, 0.8], o: [0, 0, 0], spin: 0 }, b: still, intensity: 0.4, pulses: false };
      if (phase === 1)
        return { shape: "flatline", a: { s: [vw * 0.46, 1, 1], o: [0, 0, 0], spin: 0 }, b: still, intensity: 0.8, pulses: false };
      return { shape: "bus", a: { s: [vw * 0.46, vh * 0.16, 0.4], o: [0, 0, 0], spin: 0 }, b: still, intensity: 0.6, pulses: false };
    case "protocol":
      return { shape: "wavefield", a: { s: [vw * 0.56, vh * 0.36, 0.4], o: [0, 0, 0], spin: 0 }, b: still, intensity: 0.32, pulses: false };
    case "amplifiers":
      return {
        shape: "amplifiers",
        a: { s: uni(1), o: [0, 0, 0], spin: 0, anchor: '[data-anchor="physical"]', fit: 0.9 },
        b: { s: uni(1), o: [0, 0, 0], spin: -0.5, anchor: '[data-anchor="digital"]', fit: 0.82 },
        intensity: 0.9,
        pulses: false,
      };
    case "compat":
    case "developers":
    case "faq":
    case "footer":
      return {
        shape: "dust",
        a: { s: [vw * 0.55, vh * 0.55, 1.2], o: [0, 0, 0], spin: 0 },
        b: still,
        intensity: ch === "footer" ? 0.14 : 0.24,
        pulses: false,
      };
    case "usecases":
      return {
        shape: "neuron",
        a: { s: uni(1), o: [0, 0, 0], spin: 0.06, anchor: '[data-anchor="neuron-usecases"]', fit: 0.95 },
        b: still,
        intensity: 0.8,
        pulses: true,
      };
    case "principles":
      return {
        shape: "neuron",
        a: { s: uni(1), o: [0, 0, 0], spin: 0.04, anchor: '[data-anchor="neuron-principles"]', fit: 1.3 },
        b: still,
        intensity: 0.45,
        pulses: true,
      };
    case "cta":
      return {
        shape: "brain",
        a: { s: uni(brainSize), o: [0, 0, 0], spin: 0.08, anchor: '[data-anchor="terminal"]', fit: 1.05, cover: true },
        b: still,
        intensity: 1,
        pulses: true,
      };
  }
}

/** Shapes baked after the brain, in the order the page needs them. */
export const BAKE_ORDER: ShapeKey[] = ["signal", "chaos", "flatline", "bus", "wavefield", "amplifiers", "dust", "neuron"];

type Uniforms = Record<string, THREE.IUniform>;

/**
 * The Cortex simulation: GPGPU springs toward a target point cloud, a cursor
 * that dissolves particles, chapter morphs and neural pulses. Plain class so
 * React only owns its lifecycle.
 */
export class CortexEngine {
  readonly points: THREE.Points;
  private readonly count: number;
  private readonly gpu: GPUComputationRenderer;
  private readonly posVar: Variable;
  private readonly shared: Uniforms;
  private readonly vu: Uniforms;
  private readonly pu: Uniforms;
  private readonly material: THREE.ShaderMaterial;
  private readonly shapes: Partial<Record<ShapeKey, { data: Float32Array; tex: THREE.DataTexture }>> = {};
  private readonly anchors = new Map<string, { el: Element; x: number; y: number; w: number; h: number; at: number }>();

  private time = 0;
  private spinA = 1.2;
  private spinB = 0;
  private tiltX = 0;
  private tiltY = 0;
  private intensity = 0;
  private breathBoost = 0;
  private shape: ShapeKey = "brain";
  private nextPulse = 2;
  private pulseSlot = 0;
  private reach = 0;
  private first = true;
  private readonly mouse = new THREE.Vector3(999, 999, 0);
  private readonly scaleA = new THREE.Vector3(1, 1, 1);
  private readonly scaleB = new THREE.Vector3(1, 1, 1);
  private readonly offA = new THREE.Vector3();
  private readonly offB = new THREE.Vector3();
  private readonly tmp = new THREE.Vector3();

  constructor(
    gl: THREE.WebGLRenderer,
    private readonly size: number,
    private readonly reduced: boolean,
    brain: Float32Array,
  ) {
    const count = (this.count = size * size);
    this.shapes.brain = { data: brain, tex: this.texture(brain) };

    this.gpu = new GPUComputationRenderer(size, size, gl);
    if (!gl.extensions.has("EXT_color_buffer_float")) this.gpu.setDataType(THREE.HalfFloatType);

    const pos0 = this.gpu.createTexture();
    const vel0 = this.gpu.createTexture();
    const start = reduced ? brain : scatter(count, 5);
    const p = pos0.image.data as Float32Array;
    const v = vel0.image.data as Float32Array;
    for (let i = 0; i < count; i++) {
      p[i * 4] = start[i * 4];
      p[i * 4 + 1] = start[i * 4 + 1];
      p[i * 4 + 2] = start[i * 4 + 2];
      v[i * 4 + 3] = Math.random();
    }

    this.posVar = this.gpu.addVariable("texturePosition", positionShader, pos0);
    const velVar = this.gpu.addVariable("textureVelocity", velocityShader, vel0);
    this.gpu.setVariableDependencies(this.posVar, [this.posVar, velVar]);
    this.gpu.setVariableDependencies(velVar, [this.posVar, velVar]);

    this.shared = {
      uTarget: { value: this.shapes.brain.tex },
      uTime: { value: 0 },
      uScaleA: { value: new THREE.Vector3(1, 1, 1) },
      uScaleB: { value: new THREE.Vector3(1, 1, 1) },
      uOffsetA: { value: new THREE.Vector3() },
      uOffsetB: { value: new THREE.Vector3() },
      uSpinA: { value: 0 },
      uSpinB: { value: 0 },
      uTiltX: { value: 0 },
      uTiltY: { value: 0 },
      uReach: { value: 0 },
      uDt: { value: 1 },
      uMouse: { value: new THREE.Vector3(999, 999, 0) },
      uMouseRadius: { value: 0.5 },
    };
    this.vu = velVar.material.uniforms;
    this.pu = this.posVar.material.uniforms;
    Object.assign(this.vu, this.shared, {
      uStiffness: { value: 0 },
      uDamping: { value: 0.9 },
      uBreath: { value: 0.03 },
      uMouseForce: { value: 0 },
    });
    Object.assign(this.pu, this.shared, {
      uSnap: { value: reduced ? 1 : 0 },
      uHeatGain: { value: 0 },
    });
    const error = this.gpu.init();
    if (error) console.error("[cortex]", error);

    const geo = new THREE.BufferGeometry();
    const ref = new Float32Array(count * 2);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      ref[i * 2] = ((i % size) + 0.5) / size;
      ref[i * 2 + 1] = (Math.floor(i / size) + 0.5) / size;
      seeds[i] = Math.random();
    }
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    geo.setAttribute("reference", new THREE.BufferAttribute(ref, 2));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));

    this.material = new THREE.ShaderMaterial({
      vertexShader: pointsVertex,
      fragmentShader: pointsFragment,
      uniforms: {
        uPositions: { value: null },
        uTarget: this.shared.uTarget,
        uTime: { value: 0 },
        // phones (128²): small, crisp dots at up to 2× so shapes read as fine dust, not grain
        uSize: { value: size >= 256 ? 2.1 : size >= 192 ? 2.5 : 1.75 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, size <= 128 ? 2 : 1.5) },
        uIntensity: { value: 0 },
        uPulses: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, -10)) },
      },
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    });
    this.points = new THREE.Points(geo, this.material);
    this.points.frustumCulled = false;
  }

  private texture(data: Float32Array) {
    const tex = new THREE.DataTexture(data, this.size, this.size, THREE.RGBAFormat, THREE.FloatType);
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.needsUpdate = true;
    return tex;
  }

  /** Register a shape baked elsewhere (a Web Worker, or the main-thread fallback). */
  addShape(key: ShapeKey, data: Float32Array) {
    if (this.shapes[key] || data.length !== this.count * 4) return;
    this.shapes[key] = { data, tex: this.texture(data) };
  }

  /** Resolve an anchored placement against the element's current box. */
  private place(xf: Xf, vw: number, vh: number): Xf {
    if (!xf.anchor) return xf;
    // Layout is read at most every 250 ms (in document coordinates); between
    // reads only scrollY changes, which needs no layout.
    const now = performance.now();
    let a = this.anchors.get(xf.anchor);
    if (!a || !a.el.isConnected || now - a.at > 250) {
      const el = a?.el.isConnected ? a.el : document.querySelector(xf.anchor);
      if (!el) return xf;
      const r = el.getBoundingClientRect();
      a = { el, x: r.left + window.scrollX, y: r.top + window.scrollY, w: r.width, h: r.height, at: now };
      this.anchors.set(xf.anchor, a);
    }
    if (!a.w || !a.h) return xf;
    const cx = ((a.x - window.scrollX + a.w / 2) / window.innerWidth) * 2 - 1;
    const cy = ((a.y - window.scrollY + a.h / 2) / window.innerHeight) * 2 - 1;
    const sw = (a.w / window.innerWidth) * vw;
    const sh = (a.h / window.innerHeight) * vh;
    const k = ((xf.cover ? Math.max(sw, sh) : Math.min(sw, sh)) / 2) * (xf.fit ?? 0.85);
    return { ...xf, s: [k, k, k], o: [(cx * vw) / 2, (-cy * vh) / 2, 0] };
  }

  update(delta: number, vw: number, vh: number) {
    const s = store.get();
    const reduced = this.reduced;
    const dt = Math.min(Math.max(delta * 60, 0.25), 3);
    const mobile = vw / vh < 0.85;
    const raw = chapterConfig(s.chapter, vw, vh, mobile, s.problemPhase, s.quiet);
    const cfg = { ...raw, a: this.place(raw.a, vw, vh), b: this.place(raw.b, vw, vh) };

    if (!reduced) this.time += delta;

    const shape = this.shapes[cfg.shape] ? cfg.shape : this.shape;
    if (shape !== this.shape) {
      this.shape = shape;
      this.shared.uTarget.value = this.shapes[shape]!.tex;
      this.breathBoost = reduced ? 0 : 1;
    }
    this.breathBoost = Math.max(0, this.breathBoost - delta * 1.4);

    // anchored groups track the layout tightly (they scroll with the page);
    // free groups glide between chapter layouts
    const glide = reduced || this.first ? 1 : 1 - Math.pow(0.94, dt);
    const track = reduced || this.first ? 1 : 1 - Math.pow(0.7, dt);
    const ka = cfg.a.anchor ? track : glide;
    const kb = cfg.b.anchor ? track : glide;
    this.scaleA.lerp(this.tmp.set(...cfg.a.s), ka);
    this.scaleB.lerp(this.tmp.set(...cfg.b.s), kb);
    this.offA.lerp(this.tmp.set(...cfg.a.o), ka);
    this.offB.lerp(this.tmp.set(...cfg.b.o), kb);
    this.first = false;
    if (!reduced) {
      this.spinA += cfg.a.spin * delta;
      this.spinB += cfg.b.spin * delta;
    }
    const wantTiltX = reduced ? 0 : -pointer.ndcY * 0.1;
    const wantTiltY = reduced ? 0 : pointer.ndcX * 0.16;
    this.tiltX += (wantTiltX - this.tiltX) * 0.04 * dt;
    this.tiltY += (wantTiltY - this.tiltY) * 0.04 * dt;
    this.intensity += ((s.assembled || reduced ? cfg.intensity : 0.25) - this.intensity) * (1 - Math.pow(0.95, dt));
    this.reach += ((s.chapter === "amplifiers" && s.splitFocus < 0 ? 1 : 0) - this.reach) * 0.03 * dt;

    // pointer → world on the z = 0 plane
    const active = pointer.active && !reduced && s.assembled;
    if (active) this.mouse.set((pointer.ndcX * vw) / 2, (pointer.ndcY * vh) / 2, 0);
    else this.mouse.set(999, 999, 0);
    const speedWorld = active ? (pointer.speed * vw) / window.innerWidth : 0;
    const tapBoost = pointer.isTouch && performance.now() - pointer.tapAt < 300 ? 0.03 : 0;
    const force = active ? 0.008 + Math.min(speedWorld * 0.3, 0.05) + tapBoost : 0;

    if (active && !s.disturbed && s.chapter === "hero" && speedWorld > 0.02 && this.mouse.distanceTo(this.offA) < cfg.a.s[0]) {
      store.set({ disturbed: true });
    }

    const u = this.shared;
    u.uTime.value = this.time;
    (u.uScaleA.value as THREE.Vector3).copy(this.scaleA);
    (u.uScaleB.value as THREE.Vector3).copy(this.scaleB);
    (u.uOffsetA.value as THREE.Vector3).copy(this.offA);
    (u.uOffsetB.value as THREE.Vector3).copy(this.offB);
    u.uSpinA.value = this.spinA;
    u.uSpinB.value = this.spinB;
    u.uTiltX.value = this.tiltX;
    u.uTiltY.value = this.tiltY;
    u.uReach.value = this.reach;
    u.uDt.value = dt;
    (u.uMouse.value as THREE.Vector3).copy(this.mouse);
    u.uMouseRadius.value = mobile ? 0.45 : 0.58;
    this.vu.uStiffness.value = s.assembled || reduced ? 0.03 : 0;
    this.vu.uBreath.value = reduced ? 0 : 0.012 + this.breathBoost * 0.22;
    this.vu.uMouseForce.value = force;
    this.pu.uHeatGain.value = active ? Math.min(Math.max(speedWorld * 18, 0.3), 1) : 0;

    this.gpu.compute();

    const mu = this.material.uniforms;
    mu.uPositions.value = this.gpu.getCurrentRenderTarget(this.posVar).texture;
    mu.uTime.value = this.time;
    mu.uIntensity.value = this.intensity;

    if (!reduced) this.firePulses(cfg, s.assembled);
  }

  private firePulses(cfg: Cfg, assembled: boolean) {
    let fire = 0;
    if (cfg.pulses && assembled && this.time > this.nextPulse) {
      fire = 1;
      this.nextPulse = this.time + 1.8 + Math.random() * 1.4;
    }
    if (pulses.queue > 0) {
      fire += 1;
      pulses.queue--;
    }
    const data = this.shapes[this.shape]?.data;
    for (let f = 0; f < fire && data; f++) {
      const i = Math.floor(Math.random() * this.count);
      const isB = data[i * 4 + 3] >= 99.5;
      const sc = isB ? this.scaleB : this.scaleA;
      const off = isB ? this.offB : this.offA;
      const spin = (isB ? this.spinB : this.spinA) + this.tiltY;
      const x = data[i * 4];
      const z = data[i * 4 + 2];
      const rx = Math.cos(spin) * x + Math.sin(spin) * z;
      const rz = -Math.sin(spin) * x + Math.cos(spin) * z;
      const slot = (this.material.uniforms.uPulses.value as THREE.Vector4[])[this.pulseSlot];
      slot.set(rx * sc.x + off.x, data[i * 4 + 1] * sc.y + off.y, rz * sc.z + off.z, this.time);
      this.pulseSlot = (this.pulseSlot + 1) % 4;
    }
  }

  dispose() {
    this.gpu.dispose();
    this.points.geometry.dispose();
    this.material.dispose();
    Object.values(this.shapes).forEach((s) => s?.tex.dispose());
  }
}

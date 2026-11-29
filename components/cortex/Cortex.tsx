"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { buildShape, type ShapeKey } from "@/lib/cortex/shapes";
import { store } from "@/lib/store";
import { BAKE_ORDER, CortexEngine } from "./engine";

const FOV = 35;
const CAMERA_Z = 6;

/** LP-08 (iteration 4): fewer particles than before (256² / 192² / 128²), so scrolling stays smooth */
function particleTier() {
  const small = window.matchMedia("(max-width: 767px), (pointer: coarse)").matches;
  if (small) return 104;
  return (navigator.hardwareConcurrency ?? 4) >= 8 ? 176 : 144;
}

/**
 * The Cortex canvas (SILVIA_LANDING.md §8): a bare three.js renderer driving
 * the CortexEngine from one rAF loop. Point clouds are baked in a Web Worker
 * (main-thread fallback). Client-only, loaded after first paint.
 */
export default function Cortex({ reduced }: { reduced: boolean }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: false,
      premultipliedAlpha: true,
      powerPreference: "high-performance",
    });
    const size = particleTier();
    renderer.setClearColor(0x000000, 0);
    // phones draw fewer, finer points: a sharper buffer keeps them from turning into blobs
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, size <= 128 ? 2 : 1.5));
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 50);
    camera.position.set(0, 0, CAMERA_Z);

    const count = size * size;
    let engine: CortexEngine | null = null;
    let disposed = false;
    let fallbackTimer = 0;
    let brainData: Float32Array | null = null;
    const received = new Set<ShapeKey>();
    let dirty = true;

    const receive = (key: ShapeKey, data: Float32Array) => {
      if (disposed) return;
      received.add(key);
      dirty = true;
      if (key === "brain") brainData = data;
      if (key === "brain" && !engine) {
        engine = new CortexEngine(renderer, size, reduced, data);
        scene.add(engine.points);
        if (process.env.NODE_ENV !== "production") (window as unknown as { __cortex: CortexEngine }).__cortex = engine;
      } else engine?.addShape(key, data);
    };

    // Main-thread fallback: whatever the worker didn't deliver, one shape per timeout slot.
    const bakeHere = () => {
      if (!received.has("brain")) receive("brain", buildShape("brain", count));
      const queue = BAKE_ORDER.filter((k) => !received.has(k));
      const step = () => {
        const key = queue.shift();
        if (!key || disposed) return;
        receive(key, buildShape(key, count, brainData ?? undefined));
        fallbackTimer = window.setTimeout(step, 60);
      };
      fallbackTimer = window.setTimeout(step, 400);
    };

    let worker: Worker | null = null;
    try {
      worker = new Worker(new URL("../../lib/cortex/shapes.worker.ts", import.meta.url), { type: "module" });
      worker.onmessage = (e: MessageEvent<{ key: ShapeKey; data: Float32Array }>) => receive(e.data.key, e.data.data);
      worker.onerror = () => {
        worker?.terminate();
        worker = null;
        bakeHere();
      };
      worker.postMessage({ count, keys: ["brain", ...BAKE_ORDER] });
    } catch {
      bakeHere();
    }

    let vw = 1;
    let vh = 1;
    const resize = () => {
      const w = el.clientWidth || window.innerWidth;
      const h = el.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      dirty = true;
      vh = 2 * CAMERA_Z * Math.tan((FOV * Math.PI) / 360);
      vw = vh * camera.aspect;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    window.addEventListener("resize", resize);

    // With reduced motion the scene is static: render only when something changed.
    let lastKey = "";
    let wasIdle = false;
    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const delta = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (!engine) return;
      // LP-08: off the hero there's nothing to draw: render one last (empty) frame, then rest
      if (engine.idle) {
        if (wasIdle) return;
        wasIdle = true;
      } else wasIdle = false;
      if (reduced) {
        const s = store.get();
        const key = `${s.chapter}|${s.problemPhase}|${s.splitFocus}|${s.assembled}|${Math.round(window.scrollY)}`;
        if (!dirty && key === lastKey) return;
        lastKey = key;
        dirty = false;
      }
      engine.update(delta, vw, vh);
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(fallbackTimer);
      worker?.terminate();
      ro.disconnect();
      window.removeEventListener("resize", resize);
      engine?.dispose();
      renderer.dispose();
      // free the WebGL context now: toggling "Reduce motion" rebuilds the canvas
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [reduced]);

  return <div ref={host} className="h-full w-full" />;
}

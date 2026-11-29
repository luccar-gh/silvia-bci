"use client";

import { isReduced } from "@/lib/motion";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useTheme, type Theme } from "@/lib/theme";

/**
 * The 3D hand in "Example: hand rehab": a wireframe hand, drawn the same way as the 3D
 * head (thin glowing tubes and dots), that the robotic glove closes into a fist.
 * The outputs elsewhere (Send, the landing, the poster) are brand marks and line icons
 * (components/ui/Mark.tsx): the user preferred those to 3D models of them.
 */

/** the same colours as the 3D head, per theme */
const LOOK: Record<Theme, { blending: THREE.Blending; line: number; node: number; faint: number; faintOpacity: number; fog: number }> = {
  dark: { blending: THREE.AdditiveBlending, line: 0x7db7ff, node: 0x8ae4fb, faint: 0x2563eb, faintOpacity: 0.45, fog: 0x05070d },
  light: { blending: THREE.NormalBlending, line: 0x1d4ed8, node: 0x0e7490, faint: 0x2563eb, faintOpacity: 0.4, fog: 0xffffff },
};

/** tubes: bold lines · nodes: dots · wire: the main wireframe · faint: background detail */
export type Model = { tubes: THREE.Vector3[][]; nodes: THREE.Vector3[]; faint: THREE.Vector3[][]; wire?: THREE.Vector3[][] };

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const line = (n: number, f: (t: number) => THREE.Vector3) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const box = (cx: number, cy: number, cz: number, w: number, h: number, d: number) => {
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  return [
    [V(x0, y0, z0), V(x1, y0, z0), V(x1, y1, z0), V(x0, y1, z0), V(x0, y0, z0)],
    [V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1), V(x0, y0, z1)],
    [V(x0, y0, z0), V(x0, y0, z1)], [V(x1, y0, z0), V(x1, y0, z1)], [V(x1, y1, z0), V(x1, y1, z1)], [V(x0, y1, z0), V(x0, y1, z1)],
  ];
};

/** builds a model into a scene; returns what to dispose */
function build(scene: THREE.Object3D, model: Model, theme: Theme, opts: { tube?: number; node?: number; muted?: boolean } = {}) {
  const look = LOOK[theme];
  const color = opts.muted ? look.faint : look.line;
  const lineMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: opts.muted ? 0.55 : 0.95, blending: look.blending, depthWrite: false });
  const nodeMat = new THREE.MeshBasicMaterial({ color: opts.muted ? look.faint : look.node, transparent: true, opacity: opts.muted ? 0.6 : 0.95 });
  const faintMat = new THREE.LineBasicMaterial({ color: look.faint, transparent: true, opacity: look.faintOpacity, blending: look.blending, depthWrite: false });
  const out: { dispose: () => void }[] = [lineMat, nodeMat, faintMat];
  for (const pts of model.tubes) {
    const curve = pts.length > 2 ? new THREE.CatmullRomCurve3(pts) : new THREE.LineCurve3(pts[0], pts[1]);
    const geo = new THREE.TubeGeometry(curve, Math.max(8, pts.length * 4), opts.tube ?? 0.022, 6, false);
    scene.add(new THREE.Mesh(geo, lineMat));
    out.push(geo);
  }
  const dot = new THREE.SphereGeometry(opts.node ?? 0.065, 14, 10);
  out.push(dot);
  for (const n of model.nodes) {
    const m = new THREE.Mesh(dot, nodeMat);
    m.position.copy(n);
    scene.add(m);
  }
  if (model.wire?.length) {
    const pts: number[] = [];
    for (const l of model.wire) for (let i = 0; i < l.length - 1; i++) pts.push(...l[i].toArray(), ...l[i + 1].toArray());
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    const wireMat = new THREE.LineBasicMaterial({ color: LOOK[theme].faint, transparent: true, opacity: theme === "dark" ? 0.85 : 0.7, blending: LOOK[theme].blending, depthWrite: false });
    scene.add(new THREE.LineSegments(g, wireMat));
    out.push(g, wireMat);
  }
  if (model.faint.length) {
    const pts: number[] = [];
    for (const l of model.faint) for (let i = 0; i < l.length - 1; i++) pts.push(...l[i].toArray(), ...l[i + 1].toArray());
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    scene.add(new THREE.LineSegments(g, faintMat));
    out.push(g);
  }
  return out;
}

/* ── products that react to commands: live 3D ── */

/**
 * A live product model. `model(t, state)` returns the model for this moment (fingers closing,
 * a gripper turning); it's rebuilt only when `state` changes, and eased in between.
 */
export function Product3D<S>({
  model,
  state,
  className = "",
  label,
  view = { rx: 0.25, ry: 0.5, dist: 5, y: 0 },
  sizes,
}: {
  model: (amount: number, state: S) => Model;
  state: S;
  className?: string;
  label: string;
  /** rotation, camera distance and height; `fit` frames the model at rest instead of `dist` and `y` */
  view?: { rx: number; ry: number; dist: number; y: number; fit?: boolean };
  /** tube and dot sizes, for small or detailed models */
  sizes?: { tube?: number; node?: number };
}) {
  const host = useRef<HTMLDivElement>(null);
  const theme = useTheme();
  const [failed, setFailed] = useState(false);
  const live = useRef(state);
  useEffect(() => {
    live.current = state;
  });

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- no WebGL: show a flat fallback
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.display = "block";
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(LOOK[theme].fog, view.dist - 1, view.dist + 3);
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 40);
    camera.position.set(0, 0.4, view.dist);
    camera.lookAt(0, view.y, 0);
    const group = new THREE.Group();
    group.rotation.set(view.rx, view.ry, 0);
    scene.add(group);

    const resize = () => {
      const w = el.clientWidth || 1;
      const h = el.clientHeight || 1;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    // G-08: holds still with reduced motion (the system setting or the page's switch), read live
    let still = isReduced();
    const motionWatch = new MutationObserver(() => (still = isReduced()));
    motionWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });

    let amount = 0;
    let framed = false;
    let trash: { dispose: () => void }[] = [];
    let lastKey = "";
    let raf = 0;
    const t0 = performance.now();
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const t = (now - t0) / 1000;
      // ease towards the target: 0 = rest, 1 = fully acted (closed, turned)
      const target = (live.current as { target?: number })?.target ?? 0;
      amount = still ? target : amount + (target - amount) * 0.12;
      const key = `${amount.toFixed(3)}|${JSON.stringify(live.current)}`;
      if (key !== lastKey) {
        lastKey = key;
        trash.forEach((d) => d.dispose());
        group.clear();
        trash = build(group, model(amount, live.current), theme, sizes);
        if (view.fit && !framed) {
          // frame the model as it is now (at rest), with a margin, once
          framed = true;
          group.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(group);
          const c = box.getCenter(new THREE.Vector3());
          const sz = box.getSize(new THREE.Vector3());
          const d = Math.max(sz.y, sz.x / camera.aspect) / 2 / Math.tan((camera.fov * Math.PI) / 360);
          camera.position.set(c.x, c.y + 0.2, c.z + d * 0.86 + sz.z / 2);
          camera.lookAt(c);
          scene.fog = new THREE.Fog(LOOK[theme].fog, camera.position.z - c.z + 1, camera.position.z - c.z + 5);
        }
      }
      group.rotation.y = view.ry + (still ? 0 : Math.sin(t * 0.3) * 0.12);
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      motionWatch.disconnect();
      trash.forEach((d) => d.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the model and view are fixed per mount
  }, [theme]);

  if (failed) return <div className={`flex items-center justify-center text-[14px] text-muted ${className}`}>{label}</div>;
  return <div ref={host} className={`relative ${className}`} role="img" aria-label={label} />;
}

/* ── the products ── */

/* the hand: a palm and fingers drawn as wire volumes (rings and side lines), like the 3D head */

/** two unit vectors at right angles to an axis */
function basis(axis: THREE.Vector3) {
  const a = axis.clone().normalize();
  const ref = Math.abs(a.z) < 0.9 ? V(0, 0, 1) : V(1, 0, 0);
  const u = new THREE.Vector3().crossVectors(a, ref).normalize();
  const v = new THREE.Vector3().crossVectors(a, u).normalize();
  return { u, v };
}
const ringAt = (c: THREE.Vector3, axis: THREE.Vector3, r: number, n = 14) => {
  const { u, v } = basis(axis);
  return line(n, (t) => c.clone().add(u.clone().multiplyScalar(Math.cos(t * Math.PI * 2) * r)).add(v.clone().multiplyScalar(Math.sin(t * Math.PI * 2) * r)));
};
/** a wire capsule from a to b: a ring at each end and four lines along it */
function capsule(a: THREE.Vector3, b: THREE.Vector3, r: number, out: THREE.Vector3[][], cap = false) {
  const axis = b.clone().sub(a);
  const { u, v } = basis(axis);
  out.push(ringAt(a, axis, r), ringAt(b, axis, r * 0.94));
  for (const k of [0, 1, 2, 3]) {
    const d = (k % 2 ? v : u).clone().multiplyScalar((k < 2 ? 1 : -1) * r);
    out.push([a.clone().add(d), b.clone().add(d.multiplyScalar(0.94))]);
  }
  if (cap) {
    const tip = b.clone().add(axis.clone().normalize().multiplyScalar(r));
    for (const d of [u, v]) out.push(line(8, (t) => b.clone().add(d.clone().multiplyScalar(Math.cos(t * Math.PI) * r * 0.94)).add(axis.clone().normalize().multiplyScalar(Math.sin(t * Math.PI) * r))));
    return tip;
  }
  return b;
}

/**
 * The rehab glove (the use case): a hand seen from the back, a cuff round the wrist with its
 * motor, and a cable along the back of each finger. `amount` 0 = open, 1 = closed: the glove
 * pulls the fingers in.
 */
export function gloveModel(amount: number, state: { side: "LEFT" | "RIGHT" }): Model {
  const wire: THREE.Vector3[][] = [];
  const tubes: THREE.Vector3[][] = [];
  const faint: THREE.Vector3[][] = [];
  const nodes: THREE.Vector3[] = [];
  // a left hand seen from the back has its thumb on the right
  const m = state.side === "LEFT" ? 1 : -1;
  const X = (x: number) => x * m;
  const back = 0.15; // the back of the hand faces the viewer (+z)

  // the palm: an outline on the back and on the front, and slices across it
  const palm = (z: number) => [V(X(-0.5), -0.55, z), V(X(-0.52), 0.42, z), V(X(-0.36), 0.56, z), V(X(0.36), 0.56, z), V(X(0.5), 0.42, z), V(X(0.46), -0.55, z), V(X(-0.5), -0.55, z)];
  wire.push(palm(back), palm(-back));
  for (const y of [-0.3, 0.05, 0.4]) wire.push(line(16, (t) => V(X(-0.5 + t * 1.0), y, back * Math.cos((t - 0.5) * Math.PI * 0.9))));
  // the wrist and a little of the forearm
  wire.push(ringAt(V(0, -0.72, 0), V(0, 1, 0), 0.36, 20), ringAt(V(0, -1.15, 0), V(0, 1, 0), 0.34, 20));
  for (const k of [0, 1, 2, 3]) wire.push([V(Math.cos((k * Math.PI) / 2) * 0.36, -0.72, Math.sin((k * Math.PI) / 2) * 0.36), V(Math.cos((k * Math.PI) / 2) * 0.34, -1.15, Math.sin((k * Math.PI) / 2) * 0.34)]);

  // the fingers: three bones each, bending at every joint towards the palm (-z)
  const fingers = [
    { x: -0.36, r: 0.085, len: [0.42, 0.27, 0.2] },
    { x: -0.12, r: 0.09, len: [0.47, 0.3, 0.22] },
    { x: 0.12, r: 0.086, len: [0.44, 0.28, 0.2] },
    { x: 0.35, r: 0.072, len: [0.34, 0.22, 0.17] },
  ];
  const bend = [1.05, 1.35, 0.95].map((b) => b * amount);
  const motor = V(0, -0.68, 0.42);
  for (const f of fingers) {
    let p = V(X(f.x), 0.56, 0);
    let phi = 0;
    const cable = [motor, V(X(f.x * 0.7), -0.25, back + 0.04), V(X(f.x), 0.5, back + 0.04)];
    f.len.forEach((L, k) => {
      phi += bend[k];
      const dir = V(0, Math.cos(phi), -Math.sin(phi));
      const q = p.clone().add(dir.clone().multiplyScalar(L));
      const end = capsule(p, q, f.r, wire, k === 2);
      nodes.push(p.clone());
      // the cable runs along the back of the finger
      const up = V(0, Math.sin(phi), Math.cos(phi)).multiplyScalar(f.r + 0.03);
      cable.push(q.clone().add(up));
      p = k === 2 ? end : q;
    });
    // the cable as a thin line, drawn twice so it reads brighter than the hand
    wire.push(cable, cable.map((c) => c.clone().add(V(0.004, 0, 0.004))));
  }
  // the thumb: from the side of the palm, closing across it
  const t0 = V(X(-0.38), -0.32, 0.02);
  const thumbDir = V(X(-0.62 + amount * 0.75), 0.78 - amount * 0.1, -0.1 - amount * 0.55).normalize();
  const t1 = t0.clone().add(thumbDir.clone().multiplyScalar(0.4));
  const thumbDir2 = thumbDir.clone().add(V(X(amount * 0.5), 0, -amount * 0.4)).normalize();
  const t2 = t1.clone().add(thumbDir2.multiplyScalar(0.32));
  capsule(t0, t1, 0.1, wire);
  capsule(t1, t2, 0.092, wire, true);
  nodes.push(t0, t1);

  // the glove: a cuff round the wrist and the motor box on top of it
  tubes.push(ringAt(V(0, -0.66, 0), V(0, 1, 0), 0.4, 28), ringAt(V(0, -0.84, 0), V(0, 1, 0), 0.39, 28));
  faint.push(...box(0, -0.68, 0.46, 0.42, 0.26, 0.12));
  return { tubes, nodes, faint, wire };
}

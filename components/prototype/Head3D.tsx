"use client";

import { isReduced } from "@/lib/motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { useTheme, type Theme } from "@/lib/theme";

/**
 * The headset on a head, drawn in fine deep-blue lines in 3D (Connect headset).
 * It does a job, not only decoration: the head turns to show the sensor that needs
 * adjusting, and every sensor glows by its contact. Before connecting, it shows
 * which headset you're about to connect.
 * Calm by design: slow motion, still for people who prefer reduced motion, and the
 * flat head map as a fallback when 3D isn't available.
 */

export type Contact = "good" | "fair" | "poor" | "checking";

/** 10–20 positions as [azimuth, elevation] in radians: azimuth 0 = the nose, positive = the person's right */
const POS: Record<string, [number, number]> = {
  AF3: [-0.32, 0.6], AF4: [0.32, 0.6], AF7: [-0.62, 0.34], AF8: [0.62, 0.34],
  F3: [-0.55, 0.85], F4: [0.55, 0.85], F7: [-0.98, 0.28], F8: [0.98, 0.28],
  FC3: [-0.85, 1.0], FC4: [0.85, 1.0], FC5: [-1.18, 0.58], FC6: [1.18, 0.58],
  T7: [-1.57, 0.14], T8: [1.57, 0.14], C3: [-1.57, 0.88], C4: [1.57, 0.88], Cz: [0, 1.52],
  CP3: [-2.25, 0.92], CP4: [2.25, 0.92], CPz: [3.14, 1.22],
  P7: [-2.3, 0.24], P8: [2.3, 0.24], TP9: [-2.05, -0.1], TP10: [2.05, -0.1], O1: [-2.85, 0.24], O2: [2.85, 0.24],
};

const RX = 0.86, RY = 1.12, RZ = 1.04;
/**
 * A point on (or just above, s > 1) the head. Below the ears the head narrows into a jaw
 * and a chin, more at the sides and back than at the face, so it reads as a head, not a globe.
 */
const at = (az: number, el: number, s = 1) => {
  let rx = RX;
  let rz = RZ;
  if (el < 0) {
    const k = Math.min(-el, 0.8);
    const front = Math.max(Math.cos(az), 0);
    rx *= 1 - k * 0.5;
    rz *= 1 - k * (0.55 - front * 0.4);
  }
  return new THREE.Vector3(-Math.sin(az) * Math.cos(el) * rx * s, Math.sin(el) * RY * s, Math.cos(az) * Math.cos(el) * rz * s);
};

/**
 * Dark: glowing lines that add up (additive), fading into the dark.
 * Light: the same drawing in deep-blue ink, fading into white (a glow vanishes on white).
 */
const LOOK: Record<
  Theme,
  { blending: THREE.Blending; fog: number; head: number; headOpacity: number; profile: number; dust: number; set: number; contact: Record<Contact | "idle", number> }
> = {
  dark: {
    blending: THREE.AdditiveBlending,
    fog: 0x05070d,
    head: 0x2563eb,
    headOpacity: 0.3,
    profile: 0x3b82f6,
    dust: 0x8ae4fb,
    set: 0x7db7ff,
    contact: { good: 0x60a5fa, fair: 0xfbbf24, poor: 0xf87171, checking: 0x475569, idle: 0x8ae4fb },
  },
  light: {
    blending: THREE.NormalBlending,
    fog: 0xffffff,
    head: 0x2563eb,
    headOpacity: 0.26,
    profile: 0x1d4ed8,
    dust: 0x0e7490,
    set: 0x1d4ed8,
    contact: { good: 0x2563eb, fair: 0xd97706, poor: 0xdc2626, checking: 0x94a3b8, idle: 0x0e7490 },
  },
};

function segments(points: THREE.Vector3[][]) {
  const out: number[] = [];
  for (const line of points) for (let i = 0; i < line.length - 1; i++) out.push(...line[i].toArray(), ...line[i + 1].toArray());
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(out, 3));
  return g;
}

/** the head, as a faint ghost: a few rings and meridians, ears and a neck */
function headGeometry() {
  const lines: THREE.Vector3[][] = [];
  const ring = (el: number) => Array.from({ length: 73 }, (_, i) => at((i / 72) * Math.PI * 2, el));
  for (const el of [-0.42, -0.06, 0.32, 0.72, 1.12]) lines.push(ring(el));
  for (let k = 0; k < 10; k++) {
    const az = (k / 10) * Math.PI * 2 + 0.31;
    const low = Math.cos(az) > 0.2 ? -0.66 : -0.48;
    lines.push(Array.from({ length: 41 }, (_, i) => at(az, low + (i / 40) * (Math.PI / 2 - low))));
  }
  for (const side of [-1, 1]) {
    const c = at(side * 1.57, -0.06, 1.0);
    lines.push(
      Array.from({ length: 17 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        return new THREE.Vector3(c.x + side * 0.04, c.y + Math.sin(a) * 0.2, c.z - 0.04 + Math.cos(a) * 0.11);
      }),
    );
  }
  for (const az of [-1.1, -0.45, 0.45, 1.1, -2.4, 2.4, Math.PI]) {
    const top = at(az, -0.5);
    lines.push([top, new THREE.Vector3(top.x * 0.8, top.y - 0.85, top.z * 0.8)]);
  }
  return segments(lines);
}

/** what makes it read as a head: the profile over the top, the jaw, the nose, eyes and mouth */
function profileGeometry() {
  const lines: THREE.Vector3[][] = [];
  lines.push(Array.from({ length: 61 }, (_, i) => at(0, -0.74 + (i / 60) * (Math.PI / 2 + 0.74))));
  lines.push(Array.from({ length: 41 }, (_, i) => at(Math.PI, Math.PI / 2 - (i / 40) * (Math.PI / 2 + 0.5))));
  lines.push(Array.from({ length: 49 }, (_, i) => at(-1.5 + (i / 48) * 3, -0.62)));
  lines.push([at(0, 0.22, 1.0), at(0, -0.12, 1.22), at(-0.13, -0.25, 1.06), at(0, -0.27, 1.04), at(0.13, -0.25, 1.06), at(0, -0.12, 1.22)]);
  for (const side of [-1, 1]) lines.push(Array.from({ length: 7 }, (_, i) => at(side * (0.26 + i * 0.045), 0.05 + Math.sin((i / 6) * Math.PI) * 0.035, 1.02)));
  lines.push(Array.from({ length: 9 }, (_, i) => at(-0.2 + i * 0.05, -0.47 - Math.sin((i / 8) * Math.PI) * 0.02, 1.02)));
  return segments(lines);
}

/** the headset itself, one shape per device, as paths for glowing tubes */
function headsetPaths(id: string, sensors: string[]): THREE.Vector3[][] {
  const paths: THREE.Vector3[][] = [];
  if (id === "sim") {
    // a simple cap: a band round the head, an arc ear to ear over the top, and a strut to each sensor
    paths.push(Array.from({ length: 37 }, (_, i) => at((i / 36) * Math.PI * 2, 0.32, 1.1)));
    paths.push(Array.from({ length: 19 }, (_, i) => at(-Math.PI / 2, 0.32 + (i / 18) * (Math.PI - 0.64), 1.1)));
    for (const s of sensors) {
      const [az, el] = POS[s] ?? [0, 1];
      paths.push([at(az, el, 1.01), at(az, el, 1.1)]);
    }
  } else if (id === "muse") {
    // a band across the forehead, down to pods behind the ears
    paths.push([at(-2.05, -0.1, 1.05), at(-1.3, 0.3, 1.05), at(-0.62, 0.34, 1.05), at(0, 0.4, 1.05), at(0.62, 0.34, 1.05), at(1.3, 0.3, 1.05), at(2.05, -0.1, 1.05)]);
    for (const s of ["TP9", "TP10"]) {
      const [az, el] = POS[s];
      paths.push(Array.from({ length: 13 }, (_, i) => at(az + Math.cos((i / 12) * Math.PI * 2) * 0.13, el + Math.sin((i / 12) * Math.PI * 2) * 0.13, 1.07)));
    }
  } else if (id === "openbci") {
    // the Ultracortex: a printed shell of arcs over the head, with a strut to every sensor
    for (const az of [-1.25, -0.62, 0, 0.62, 1.25, Math.PI]) paths.push(Array.from({ length: 12 }, (_, i) => at(az, 0.15 + (i / 11) * (Math.PI / 2 - 0.15), 1.14)));
    for (const el of [0.55, 1.05]) paths.push(Array.from({ length: 37 }, (_, i) => at((i / 36) * Math.PI * 2, el, 1.14)));
    for (const s of sensors) {
      const [az, el] = POS[s] ?? [0, 1];
      paths.push([at(az, el, 1.01), at(az, el, 1.14)]);
    }
  } else {
    // arms from a hub above each ear out to the sensors on that side
    for (const side of [-1, 1]) {
      const hub = at(side * 1.57, 0.02, 1.12);
      for (const s of sensors) {
        const [az, el] = POS[s] ?? [0, 1];
        if (Math.sign(az) !== side) continue;
        const end = at(az, el, 1.04);
        paths.push([hub, hub.clone().lerp(end, 0.5).multiplyScalar(1.08), end]);
      }
    }
  }
  return paths;
}

export function Head3D({
  device,
  contact,
  focus = null,
  fallback,
  className = "",
  label,
}: {
  device: { id: string; sensors: string[] };
  /** contact per sensor; leave out to show the headset only (before connecting) */
  contact?: Contact[];
  /** the sensor to turn towards (the one that needs adjusting) */
  focus?: number | null;
  fallback?: ReactNode;
  className?: string;
  label: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const theme = useTheme();
  const live = useRef({ contact, focus });
  useEffect(() => {
    live.current = { contact, focus };
  });

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- no WebGL: show the flat head map instead
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.display = "block";
    el.appendChild(renderer.domElement);

    const look = LOOK[theme];
    const COLOR = look.contact;
    const scene = new THREE.Scene();
    // back lines fade into the background, which gives the wireframe its depth
    scene.fog = new THREE.Fog(look.fog, 4.6, 7.2);
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 40);
    camera.position.set(0, 0.55, 5.5);
    camera.lookAt(0, -0.02, 0);

    const group = new THREE.Group();
    group.rotation.x = 0.12;
    scene.add(group);
    const disposables: { dispose: () => void }[] = [];
    const add = <T extends THREE.Object3D>(o: T) => (group.add(o), o);

    const headGeo = headGeometry();
    const headMat = new THREE.LineBasicMaterial({ color: look.head, transparent: true, opacity: look.headOpacity, blending: look.blending, depthWrite: false });
    add(new THREE.LineSegments(headGeo, headMat));
    const profileGeo = profileGeometry();
    const profileMat = new THREE.LineBasicMaterial({ color: look.profile, transparent: true, opacity: 0.75, blending: look.blending, depthWrite: false });
    add(new THREE.LineSegments(profileGeo, profileMat));

    // a fine dust on the skin, like the landing's particle brain
    const dust: number[] = [];
    for (let i = 0; i < 520; i++) {
      const p = at(Math.random() * Math.PI * 2, -0.6 + Math.random() * 2.15, 1.0 + Math.random() * 0.02);
      dust.push(p.x, p.y, p.z);
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.Float32BufferAttribute(dust, 3));
    const dustMat = new THREE.PointsMaterial({ color: look.dust, size: 0.016, transparent: true, opacity: 0.4, blending: look.blending, depthWrite: false });
    add(new THREE.Points(dustGeo, dustMat));

    // the headset as thin tubes (glowing in the dark), so it's the clear subject on the head
    const setMat = new THREE.MeshBasicMaterial({ color: look.set, transparent: true, opacity: 0.95, blending: look.blending, depthWrite: false });
    const setGeos = headsetPaths(device.id, device.sensors).map((pts) => {
      const curve = pts.length > 2 ? new THREE.CatmullRomCurve3(pts) : new THREE.LineCurve3(pts[0], pts[1]);
      const geo = new THREE.TubeGeometry(curve, Math.max(8, pts.length * 6), 0.016, 6, false);
      add(new THREE.Mesh(geo, setMat));
      return geo;
    });

    const dotGeo = new THREE.SphereGeometry(0.058, 14, 10);
    const haloGeo = new THREE.SphereGeometry(0.13, 14, 10);
    const sensors = device.sensors.map((s) => {
      const [az, el] = POS[s] ?? [0, 1];
      const mat = new THREE.MeshBasicMaterial({ color: COLOR.idle, transparent: true, opacity: 0.95 });
      const dot = add(new THREE.Mesh(dotGeo, mat));
      dot.position.copy(at(az, el, 1.05));
      const haloMat = new THREE.MeshBasicMaterial({ color: COLOR.poor, transparent: true, opacity: 0, blending: look.blending, depthWrite: false });
      const halo = add(new THREE.Mesh(haloGeo, haloMat));
      halo.position.copy(dot.position);
      disposables.push(mat, haloMat);
      return { az, mat, halo, haloMat };
    });
    disposables.push(headGeo, headMat, profileGeo, profileMat, dustGeo, dustMat, ...setGeos, setMat, dotGeo, haloGeo, renderer);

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
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);

    let yaw = 0.55;
    let raf = 0;
    const t0 = performance.now();
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!visible) return;
      const t = (now - t0) / 1000;
      const { contact: c, focus: f } = live.current;
      // turn to the sensor that needs attention, otherwise sway gently to show both sides
      const target = f !== null && f !== undefined && sensors[f] ? sensors[f].az * 0.82 : 0.5 + Math.sin(t * 0.35) * 0.55;
      yaw = still ? target : yaw + (target - yaw) * 0.04;
      group.rotation.y = yaw;
      group.position.y = still ? 0 : Math.sin(t * 0.8) * 0.025;
      sensors.forEach((s, i) => {
        const level = c?.[i] ?? "idle";
        s.mat.color.setHex(COLOR[level]);
        const pulse = level === "poor" && !still ? 0.5 + 0.5 * Math.sin(t * 4.2) : level === "poor" ? 0.6 : 0;
        s.haloMat.opacity = level === "poor" ? 0.18 + pulse * 0.3 : 0;
        s.halo.scale.setScalar(1 + pulse * 0.45);
      });
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      motionWatch.disconnect();
      io.disconnect();
      disposables.forEach((d) => d.dispose());
      renderer.domElement.remove();
    };
  }, [device.id, device.sensors, theme]);

  if (failed) return <>{fallback}</>;
  return <div ref={host} className={`relative ${className}`} role="img" aria-label={label} />;
}

/** small line drawings of each headset, for the list (recognition over recall) */
export function HeadsetThumb({ id, className = "h-6 w-6" }: { id: string; className?: string }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.3, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      {/* the head, seen from the front */}
      <path d="M16 4c6 0 10 4.6 10 10.4c0 4-1.7 7-4.3 8.6V28H10.3v-5C7.7 21.4 6 18.4 6 14.4C6 8.6 10 4 16 4z" {...common} strokeOpacity={0.45} />
      {id === "sim" && <path d="M6.4 12.6C9 10.6 12.4 9.6 16 9.6s7 1 9.6 3" {...common} strokeDasharray="2 2" />}
      {id === "muse" && (
        <>
          <path d="M6.4 12.6C9 10.6 12.4 9.6 16 9.6s7 1 9.6 3" {...common} />
          <circle cx="6.6" cy="16.5" r="1.6" {...common} />
          <circle cx="25.4" cy="16.5" r="1.6" {...common} />
        </>
      )}
      {id === "openbci" && (
        <>
          <path d="M5 14.4C5 7.8 10 2.8 16 2.8s11 5 11 11.6" {...common} />
          <path d="M16 2.8v6.8M10 4.6l2.4 6M22 4.6l-2.4 6M5.6 10.6l4.8 2.4M26.4 10.6l-4.8 2.4" {...common} />
        </>
      )}
      {id === "muse2" && (
        <>
          <path d="M6.6 13.4C9 11 12.4 10 16 10s7 1 9.4 3.4" {...common} />
          <path d="M6.6 13.4l-.6 4.6M25.4 13.4l.6 4.6" {...common} />
        </>
      )}
      {id === "insight" && (
        <>
          <path d="M6.4 13.6C9 11.4 12.4 10.4 16 10.4s7 1 9.6 3.2" {...common} />
          <path d="M8 12.2C10 7.6 13 5.6 16 5.4M24 12.2C22 7.6 19 5.6 16 5.4" {...common} strokeOpacity={0.7} />
          <circle cx="16" cy="5.4" r="1" fill="currentColor" />
        </>
      )}
      {id === "unicorn" && (
        <>
          <path d="M6 14.4C6 8.6 10 4 16 4s10 4.6 10 10.4" {...common} />
          {[[11, 7], [16, 5.6], [21, 7], [9, 11], [16, 9.4], [23, 11]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="1" fill="currentColor" />
          ))}
        </>
      )}
      {id === "ganglion" && (
        <>
          <path d="M12.5 9h7l5 5v6l-5 5h-7l-5-5v-6z" {...common} strokeOpacity={1} />
          <path d="M13 13h6v6h-6z" {...common} />
        </>
      )}
      {id === "emotiv" && (
        <>
          <path d="M6.6 16.5c0-4 3-7.5 6.4-8.8M25.4 16.5c0-4-3-7.5-6.4-8.8M6.6 16.5c2-3.5 4.6-5 7-5.4M25.4 16.5c-2-3.5-4.6-5-7-5.4" {...common} />
          <circle cx="13" cy="7.7" r="1" fill="currentColor" />
          <circle cx="19" cy="7.7" r="1" fill="currentColor" />
        </>
      )}
    </svg>
  );
}

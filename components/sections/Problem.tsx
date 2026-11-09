"use client";

import { useMotionValueEvent, useScroll } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { headsetLogos, outputLogos } from "@/content/brands";
import { problem } from "@/content/copy";
import { rng } from "@/lib/cortex/noise";
import { store } from "@/lib/store";
import { Frame, Section } from "@/components/ui/Section";
import { Title } from "@/components/ui/Title";
import { BrandMark, SectionCode } from "@/components/ui/primitives";
import { Swap } from "@/components/ui/Swap";
import { resolve, useMode } from "@/lib/mode";
import { scramble } from "@/lib/scramble";

const W = 1200;
const H = 640;
const LX = 170;
const RX = 1030;
const ys = [0, 1, 2, 3, 4].map((i) => H * (0.12 + 0.19 * i));
const HUB_L: [number, number] = [430, H / 2];
const HUB_R: [number, number] = [770, H / 2];

type Pts = [number, number][];

/** Ten control points per cable: P0 c c M1 c c M2 c c P3 (three cubic segments). */
function buildStates() {
  const r = rng(42);
  const cables: { tangled: Pts; flat: Pts; resolved: Pts }[] = [];
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 5; j++) {
      const p0: [number, number] = [LX, ys[i]];
      const p3: [number, number] = [RX, ys[j]];
      const rp = (): [number, number] => [220 + r() * 760, 20 + r() * (H - 40)];
      const tangled: Pts = [p0, rp(), rp(), rp(), rp(), rp(), rp(), rp(), rp(), p3];
      const flat: Pts = Array.from({ length: 10 }, (_, k) => [LX + ((RX - LX) * k) / 9, H / 2] as [number, number]);
      const resolved: Pts = [
        p0,
        [p0[0] + 130, p0[1]],
        [HUB_L[0] - 130, HUB_L[1]],
        HUB_L,
        [HUB_L[0] + 110, HUB_L[1]],
        [HUB_R[0] - 110, HUB_R[1]],
        HUB_R,
        [HUB_R[0] + 130, HUB_R[1]],
        [p3[0] - 130, p3[1]],
        p3,
      ];
      cables.push({ tangled, flat, resolved });
    }
  }
  return cables;
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

function toPath(p: Pts) {
  const f = (v: [number, number]) => `${v[0].toFixed(1)} ${v[1].toFixed(1)}`;
  return `M${f(p[0])} C${f(p[1])} ${f(p[2])} ${f(p[3])} C${f(p[4])} ${f(p[5])} ${f(p[6])} C${f(p[7])} ${f(p[8])} ${f(p[9])}`;
}

function phaseOf(p: number): 0 | 1 | 2 {
  return p < 0.47 ? 0 : p < 0.6 ? 1 : 2;
}

/** Pure description of the Untangle at scroll progress `p` (and `time` for the live wobble). */
function untangleFrame(cables: ReturnType<typeof buildStates>, p: number, time: number, live: boolean) {
  const toFlat = smooth(0.45, 0.52, p);
  const toResolved = smooth(0.6, 0.76, p);
  const wobble = live ? 1 - toFlat : 0;
  const phase = phaseOf(p);
  const d = cables.map((c, k) => {
    const pts: Pts = c.tangled.map((t, n) => {
      const wx = n > 0 && n < 9 ? Math.sin(time * 1.3 + k * 0.7 + n) * 8 * wobble : 0;
      const wy = n > 0 && n < 9 ? Math.cos(time * 1.1 + k * 1.3 + n * 0.5) * 10 * wobble : 0;
      const ax = t[0] + wx + (c.flat[n][0] - t[0]) * toFlat;
      const ay = t[1] + wy + (c.flat[n][1] - t[1]) * toFlat;
      return [ax + (c.resolved[n][0] - ax) * toResolved, ay + (c.resolved[n][1] - ay) * toResolved];
    });
    return toPath(pts);
  });
  return {
    d,
    phase,
    moving: wobble > 0,
    stroke: {
      stroke: phase === 2 ? "var(--color-neural)" : phase === 1 ? "var(--color-bone)" : "var(--color-muted)",
      strokeOpacity: phase === 2 ? "0.9" : phase === 1 ? "0.5" : "0.45",
      strokeWidth: phase === 2 ? "1.6" : "1",
    },
    labels: 1 - smooth(0.36, 0.46, p),
    hub: smooth(0.68, 0.8, p),
  };
}

/** The Untangle: 25 ridiculous custom bridges → flatline → one Silvia bus. */
export function Untangle({ progress, fixed }: { progress?: () => number; fixed?: number }) {
  const cables = useMemo(() => buildStates(), []);
  const paths = useRef<(SVGPathElement | null)[]>([]);
  const labels = useRef<SVGTextElement | null>(null);
  const hub = useRef<SVGGElement | null>(null);
  const glow = useRef<SVGGElement | null>(null);
  const box = useRef<HTMLDivElement | null>(null);
  const idPrefix = useMemo(() => `cable-${fixed ?? "live"}`, [fixed]);

  // First paint (server included): the fixed frame, or the still tangle for the live one.
  const initial = useMemo(() => untangleFrame(cables, fixed ?? 0, 0, false), [cables, fixed]);

  useEffect(() => {
    if (fixed !== undefined) return;
    let raf = 0;
    let visible = true;
    let lastP = -1;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    if (box.current) io.observe(box.current);
    const t0 = performance.now();
    const draw = () => {
      raf = requestAnimationFrame(draw);
      if (!visible) return;
      const p = progress?.() ?? 0;
      const f = untangleFrame(cables, p, (performance.now() - t0) / 1000, true);
      // nothing moves once the cables are still and the scroll position hasn't changed
      if (!f.moving && Math.abs(p - lastP) < 1e-4) return;
      lastP = p;
      glow.current?.setAttribute("filter", f.phase === 2 ? `url(#${idPrefix}-glow)` : "");
      f.d.forEach((d, k) => {
        const el = paths.current[k];
        if (!el) return;
        el.setAttribute("d", d);
        Object.assign(el.style, f.stroke);
      });
      if (labels.current) labels.current.style.opacity = String(f.labels);
      if (hub.current) hub.current.style.opacity = String(f.hub);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [cables, progress, fixed, idPrefix]);

  return (
    <div ref={box} className="relative w-full" style={{ aspectRatio: `${W} / ${H}` }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
        <defs>
          <filter id={`${idPrefix}-glow`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <g ref={glow} filter={initial.phase === 2 ? `url(#${idPrefix}-glow)` : undefined}>
          {cables.map((_, k) => (
            <path
              key={k}
              id={`${idPrefix}-${k}`}
              ref={(el) => {
                paths.current[k] = el;
              }}
              d={initial.d[k]}
              style={initial.stroke}
              fill="none"
              strokeDasharray={k % 4 === 0 ? "4 3" : undefined}
            />
          ))}
        </g>
        <text
          ref={labels}
          className="font-mono"
          fontSize="10"
          letterSpacing="0.06em"
          fill="var(--color-muted)"
          style={{ opacity: initial.labels }}
        >
          {problem.cables.map((name, k) => (
            <textPath key={k} href={`#${idPrefix}-${k}`} startOffset={`${18 + ((k * 37) % 60)}%`}>
              {name}
            </textPath>
          ))}
        </text>
        {/* a fixed "before" frame has no hub at all (so no-JS CSS can't reveal it) */}
        {(fixed === undefined || initial.hub > 0) && (
          <g ref={hub} style={{ opacity: initial.hub }}>
            <rect x={W / 2 - 92} y={H / 2 - 26} width="184" height="52" fill="var(--color-void)" stroke="var(--color-neural)" />
            <text
              x={W / 2}
              y={H / 2 + 11}
              textAnchor="middle"
              fill="var(--color-bone)"
              style={{ font: "900 32px var(--font-heavy)", letterSpacing: "-0.04em" }}
            >
              SILVIA
            </text>
          </g>
        )}
      </svg>

      {/* logo columns aligned to the cable endpoints */}
      {headsetLogos.map((b, i) => (
        <div
          key={b.name}
          className="absolute -translate-y-1/2 text-bone/80"
          style={{ top: `${(ys[i] / H) * 100}%`, right: `${100 - (LX / W) * 100 + 1.2}%` }}
        >
          <BrandMark brand={b} className="flex-row-reverse text-right [&_span]:text-[11px]" />
        </div>
      ))}
      {outputLogos.map((b, i) => (
        <div
          key={b.name}
          className="absolute -translate-y-1/2 text-bone/80"
          style={{ top: `${(ys[i] / H) * 100}%`, left: `${(RX / W) * 100 + 1.2}%` }}
        >
          <BrandMark brand={b} className="[&_span]:text-[11px]" />
        </div>
      ))}
      {/* column names: both diagrams hold the same equipment; only the wiring in between changes */}
      <span
        className="mono-label absolute bottom-full whitespace-nowrap pb-1 text-right text-[10px] text-muted"
        style={{ right: `${100 - (LX / W) * 100 + 1.2}%` }}
      >
        {problem.columns[0]}
      </span>
      <span
        className="mono-label absolute bottom-full whitespace-nowrap pb-1 text-[10px] text-muted"
        style={{ left: `${(RX / W) * 100 + 1.2}%` }}
      >
        {problem.columns[1]}
      </span>
    </div>
  );
}

/** PITCH and the poster: a frame's heading that says in words what its diagram shows. */
export function FrameHeading({ side, size = "md" }: { side: "before" | "after"; size?: "md" | "lg" }) {
  const f = problem.frames[side];
  const after = side === "after";
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <span
          className={`font-display font-bold uppercase leading-none tracking-[-0.02em] ${after ? "text-pulse" : "text-bone"} ${
            size === "lg" ? "text-[36px]" : "text-[26px] md:text-[30px]"
          }`}
        >
          {f.label}
        </span>
        <span className={`mono-label ${size === "lg" ? "text-[14px]" : ""} ${after ? "text-pulse" : "text-muted"}`}>{f.stat}</span>
      </div>
      <p className={`${size === "lg" ? "text-[17px] leading-[26px]" : "text-[15px] leading-[24px]"} text-soft`}>{f.text}</p>
    </div>
  );
}

function Counter({ phase }: { phase: 0 | 1 | 2 }) {
  const { mode } = useMode();
  const target = resolve(phase === 0 ? problem.before : phase === 1 ? problem.flat : problem.after, mode);
  const [text, setText] = useState(target);
  const shown = useRef(target);
  useEffect(() => {
    if (shown.current === target) return;
    const from = shown.current;
    shown.current = target;
    return scramble(from, target, 420, setText);
  }, [target]);
  return (
    <p className={`mono-label text-[12px] ${phase === 2 ? "text-pulse" : phase === 1 ? "text-muted" : "text-bone"}`}>
      <span className="sr-only" aria-live="polite">
        {target}
      </span>
      <span aria-hidden="true">{text}</span>
    </p>
  );
}

/** [ 03 ] THE PROBLEM */
export function Problem() {
  const pinRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: pinRef, offset: ["start start", "end end"] });
  const [phase, setPhase] = useState<0 | 1 | 2>(0);
  const [pinned, setPinned] = useState(false);
  const { mode } = useMode();

  const still = mode === "pitch";

  useEffect(() => {
    // PITCH is printed: the static before/after frames tell the story without scrolling
    const mq = window.matchMedia("(min-width: 768px) and (prefers-reduced-motion: no-preference)");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- layout depends on viewport + motion preference
    setPinned(mq.matches && !still);
    const onChange = () => setPinned(mq.matches && !still);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [still]);

  useMotionValueEvent(scrollYProgress, "change", (p) => {
    const next = phaseOf(p);
    setPhase(next);
    store.set({ problemPhase: next });
  });

  const progress = useMemo(() => () => scrollYProgress.get(), [scrollYProgress]);

  return (
    <Section id="problem" chapter="problem" className="pt-20 md:pt-48">
      {/* PITCH (printed): tighter spacing, so the before/after frames share the sheet */}
      <Frame className={still ? "gap-y-10" : "gap-y-14"}>
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <SectionCode code={problem.code} />
        </div>
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <Title id="problem-title" lines={problem.title} />
        </div>
        <div className="col-span-4 md:col-span-6 lg:col-span-6 lg:col-start-7">
          <Swap v={problem.lead} as="p" className="text-[17px] leading-[28px] text-soft md:text-[19px] md:leading-[30px]" />
        </div>
      </Frame>

      <div ref={pinRef} className={pinned ? "relative mt-16 h-[320vh]" : still ? "relative mt-8" : "relative mt-16"}>
      {pinned ? (
          <div className="sticky top-0 flex h-[100svh] flex-col justify-center gap-8 overflow-hidden px-4 md:px-8">
            <div className="mx-auto flex w-full max-w-[1400px] items-center justify-between">
              <Counter phase={phase} />
              <span className="mono-label text-muted">Scroll to untangle ↓</span>
            </div>
            <div className="mx-auto w-full max-w-[1400px] px-[9%]">
              <Untangle progress={progress} />
            </div>
            <div className={`mx-auto w-full max-w-[1400px] transition-opacity duration-500 ${phase === 2 ? "opacity-100" : "opacity-0"}`}>
              <Swap v={problem.caption} as="p" className="max-w-[56ch] text-[18px] leading-[28px] text-bone md:text-[22px] md:leading-[32px]" />
            </div>
          </div>
      ) : (
        <Frame className="gap-y-10 pb-8">
          {/* PITCH: only "Today" here; "With Silvia" is the next chapter, the solution */}
          {still ? (
            <div className="print-keep col-span-4 flex flex-col gap-6 md:col-span-8 lg:col-span-8 lg:col-start-3">
              <FrameHeading side="before" />
              <div className="px-[14%]">
                <Untangle fixed={0.2} />
              </div>
            </div>
          ) : (
            <>
              <div className="print-keep col-span-4 flex flex-col gap-4 md:col-span-8">
                <span className="mono-label text-muted">
                  {resolve(problem.beforeLabel, mode)} · {resolve(problem.before, mode)}
                </span>
                <div className="px-[14%]">
                  <Untangle fixed={0.2} />
                </div>
              </div>
              <div className="print-keep col-span-4 flex flex-col gap-4 md:col-span-8">
                <span className="mono-label text-pulse">
                  {resolve(problem.afterLabel, mode)} · {resolve(problem.after, mode)}
                </span>
                <div className="px-[14%]">
                  <Untangle fixed={1} />
                </div>
                <Swap v={problem.caption} as="p" className="text-[18px] leading-[28px] text-bone" />
              </div>
            </>
          )}
        </Frame>
      )}
      </div>
    </Section>
  );
}

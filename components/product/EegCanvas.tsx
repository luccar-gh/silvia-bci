"use client";

import { useEffect, useRef } from "react";
import { EegSim } from "@/lib/eeg";
import { isReduced } from "@/lib/motion";

type Marker = { at: number; label: string };

/**
 * Scrolling multichannel EEG viewer drawn on Canvas2D.
 * With `markers`, it drops LEFT / RIGHT / REST events and suppresses the
 * opposite motor channel (C3/C4) like a real motor-imagery session.
 */
export function EegCanvas({
  labels,
  markers = false,
  seconds = 4,
  className = "",
  color,
  noisy,
  mark,
  artifact = "ARTIFACT",
  names,
  blinks = true,
  blink,
}: {
  labels: string[];
  markers?: boolean;
  seconds?: number;
  className?: string;
  /** defaults to the theme's --color-pulse (light blue on dark, deep blue on white) */
  color?: string;
  /** channels drawn with heavy noise, like a sensor with poor contact (the prototype's Connect step) */
  noisy?: number[];
  /** drop a marker now (each new id adds one), e.g. the cue the participant sees (the prototype's Record step) */
  mark?: { id: number; label: string };
  /** the tag on a flagged blink: the prototype's plain words say "BLINK" */
  artifact?: string;
  /** what each row is called, if not its sensor code (the prototype's plain words: "L ear") */
  names?: string[];
  /** blinks on its own every few seconds (default); off, only when `blink` changes (REC-10: a "clean" try never shows a blink) */
  blinks?: boolean;
  /** a new value makes the wearer blink now */
  blink?: number;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  // read live by the draw loop, so a change never restarts the trace
  const noisyRef = useRef<number[]>([]);
  useEffect(() => {
    noisyRef.current = noisy ?? [];
  }, [noisy]);
  const namesRef = useRef(names);
  useEffect(() => {
    namesRef.current = names;
  }, [names]);
  const artifactRef = useRef(artifact);
  useEffect(() => {
    artifactRef.current = artifact;
  }, [artifact]);
  const markRef = useRef(mark);
  useEffect(() => {
    markRef.current = mark;
  }, [mark]);
  const simRef = useRef<EegSim | null>(null);
  const blinkRef = useRef(blink);
  useEffect(() => {
    if (blink === undefined || blink === blinkRef.current) return;
    blinkRef.current = blink;
    simRef.current?.blinkNow();
  }, [blink]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    // G-08: holds still with reduced motion (the system setting or the page's switch), read live
    let reduce = isReduced();
    const motionWatch = new MutationObserver(() => (reduce = isReduced()));
    motionWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
    // the theme's colours, read again whenever light / dark switches
    const palette = () => {
      const cs = getComputedStyle(el);
      const v = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback;
      return {
        trace: color ?? v("--color-pulse", "#60a5fa"),
        label: v("--color-dim", "#64748b"),
        note: v("--color-muted", "#94a3b8"),
        ink: v("--color-bone", "#f1f5f9"),
        paper: v("--color-void", "#000000"),
        grid: v("--color-hair", "rgba(241,245,249,0.05)"),
      };
    };
    let pal = palette();
    const themeWatch = new MutationObserver(() => {
      pal = palette();
      drawn = false;
    });
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const n = labels.length;
    const sim = new EegSim(n, [0, 1], n);
    if (!blinks) sim.stopBlinks();
    simRef.current = sim;
    const len = sim.rate * seconds;
    const buf = Array.from({ length: n }, () => new Float32Array(len));
    const tmp = new Float32Array(n);
    let head = 0;
    let total = 0;
    const marks: Marker[] = [];
    const artifacts: number[] = [];
    let nextMark = 1.2;
    let lastMark = markRef.current?.id ?? -1;

    // prefill so the first frame is not empty
    for (let i = 0; i < len; i++) {
      sim.next(tmp);
      for (let c = 0; c < n; c++) buf[c][head] = tmp[c];
      head = (head + 1) % len;
      total++;
    }

    let w = 0;
    let h = 0;
    // a resize clears the canvas: draw again once, even off screen (a print can show it)
    let drawn = false;
    const resize = () => {
      drawn = false;
      const dpr = Math.min(window.devicePixelRatio, 2);
      w = el.clientWidth;
      h = el.clientHeight;
      el.width = w * dpr;
      el.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    const c3 = labels.indexOf("C3");
    const c4 = labels.indexOf("C4");
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);

    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (!visible && drawn) {
        last = now;
        return;
      }
      drawn = true;
      const m = markRef.current;
      if (m && m.id !== lastMark) {
        lastMark = m.id;
        marks.push({ at: total, label: m.label });
        if (m.label === "LEFT") sim.suppress(c4);
        if (m.label === "RIGHT") sim.suppress(c3);
      }
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      acc += reduce ? 0 : dt * sim.rate;
      while (acc >= 1) {
        acc -= 1;
        sim.next(tmp);
        for (const c of noisyRef.current) if (c >= 0 && c < n) tmp[c] += (Math.random() - 0.5) * 2.4;
        for (let c = 0; c < n; c++) buf[c][head] = tmp[c];
        head = (head + 1) % len;
        total++;
        if (sim.blinking && (artifacts.length === 0 || total - artifacts[artifacts.length - 1] > sim.rate)) artifacts.push(total);
        if (markers && total / sim.rate > nextMark) {
          const pick = ["LEFT", "RIGHT", "REST"][Math.floor(Math.random() * 3)];
          marks.push({ at: total, label: pick });
          if (pick === "LEFT") sim.suppress(c4);
          if (pick === "RIGHT") sim.suppress(c3);
          nextMark = total / sim.rate + 2.2 + Math.random() * 1.2;
        }
      }

      ctx.clearRect(0, 0, w, h);
      const labelW = namesRef.current ? 78 : 44;
      const plotW = w - labelW;
      const rowH = h / n;
      const xAt = (sampleIndex: number) => labelW + ((sampleIndex - (total - len)) / len) * plotW;

      // artifacts (blinks) flagged in the background
      for (const a of artifacts) {
        const x = xAt(a);
        if (x < labelW - 40) continue;
        ctx.fillStyle = "rgba(37, 99, 235, 0.10)";
        ctx.fillRect(x - 10, 0, 50, rowH * 2);
        ctx.fillStyle = pal.note;
        ctx.font = "9px ui-monospace, monospace";
        ctx.fillText(artifactRef.current, x - 8, rowH * 2 - 4);
      }

      // grid
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      for (let s = 1; s < seconds; s++) {
        const x = labelW + (s / seconds) * plotW - ((total % sim.rate) / len) * plotW;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }

      for (let c = 0; c < n; c++) {
        const mid = rowH * (c + 0.5);
        ctx.fillStyle = pal.label;
        ctx.font = "10px ui-monospace, monospace";
        ctx.fillText(namesRef.current?.[c] ?? labels[c], 4, mid + 3);
        ctx.strokeStyle = pal.trace;
        ctx.globalAlpha = 0.9;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < len; i += 2) {
          const v = buf[c][(head + i) % len];
          const x = labelW + (i / len) * plotW;
          const y = mid - v * rowH * 0.42;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // event markers
      for (let m = marks.length - 1; m >= 0; m--) {
        const x = xAt(marks[m].at);
        if (x < labelW) {
          marks.splice(m, 1);
          continue;
        }
        ctx.strokeStyle = pal.ink;
        ctx.globalAlpha = 0.5;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(x, 12);
        ctx.lineTo(x, h);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
        ctx.fillStyle = marks[m].label === "REST" ? pal.note : pal.ink;
        ctx.fillRect(x, 0, 38, 12);
        ctx.fillStyle = pal.paper;
        ctx.font = "9px ui-monospace, monospace";
        ctx.fillText(marks[m].label, x + 3, 9);
      }
      while (artifacts.length && xAt(artifacts[0]) < 0) artifacts.shift();
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      themeWatch.disconnect();
      motionWatch.disconnect();
    };
  }, [labels, markers, seconds, color, blinks]);

  return <canvas ref={canvas} className={`block h-full w-full ${className}`} aria-hidden="true" />;
}

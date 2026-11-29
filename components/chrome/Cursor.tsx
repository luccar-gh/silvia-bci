"use client";

import { useEffect, useRef, useState } from "react";
import { pointer } from "@/lib/pointer";
import { store } from "@/lib/store";

const LABELS: Record<string, string> = { disturb: "Disturb", open: "Open", copy: "Copy", flat: "No signal" };

/** Lab-instrument crosshair with a live coordinate readout. Fine pointers only. */
export function Cursor() {
  const [enabled, setEnabled] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const coords = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduce) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- enable only on capable devices
    setEnabled(true);
    document.documentElement.classList.add("has-cursor");

    // What's under the pointer comes from pointerover (no per-frame hit testing).
    let hovered = "";
    const over = (e: PointerEvent) => {
      hovered = (e.target as Element | null)?.closest<HTMLElement>("[data-cursor]")?.dataset.cursor ?? "";
    };
    document.addEventListener("pointerover", over, { passive: true });

    let raf = 0;
    let x = 0;
    let y = 0;
    let state = "-";
    let readout = "";
    const tick = () => {
      raf = requestAnimationFrame(tick);
      x += (pointer.x - x) * 0.35;
      y += (pointer.y - y) * 0.35;
      if (root.current) {
        root.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        root.current.style.opacity = pointer.active ? "1" : "0";
      }
      const s = store.get();
      const next = s.chapter === "problem" && s.problemPhase === 1 ? "flat" : hovered;
      if (next !== state) {
        state = next;
        if (label.current) label.current.textContent = LABELS[next] ?? "";
        if (ring.current) {
          const size = next === "disturb" ? "64px" : next ? "34px" : "0px";
          ring.current.style.width = ring.current.style.height = size;
          ring.current.style.opacity = next ? "1" : "0";
        }
      }
      const text = `X ${(pointer.x / window.innerWidth).toFixed(2)} · Y ${(pointer.y / window.innerHeight).toFixed(2)}`;
      if (text !== readout && coords.current) {
        readout = text;
        coords.current.textContent = text;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("pointerover", over);
      document.documentElement.classList.remove("has-cursor");
    };
  }, []);

  if (!enabled) return null;

  return (
    // pure white under mix-blend-difference: it inverts what's below, so it's black on the light
    // theme and white on the dark one (a theme colour would vanish on one of them)
    <div ref={root} aria-hidden="true" className="pointer-events-none fixed left-0 top-0 z-[60] opacity-0 mix-blend-difference print:hidden">
      <div className="absolute -left-[10px] top-0 h-px w-5 bg-white" />
      <div className="absolute -top-[10px] left-0 h-5 w-px bg-white" />
      <div
        ref={ring}
        className="absolute left-0 top-0 h-0 w-0 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white opacity-0 transition-[width,height,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
      />
      <div className="absolute left-4 top-3 flex flex-col gap-0.5 whitespace-nowrap">
        <span ref={label} className="mono-label text-[13px] text-white" />
        <span ref={coords} className="font-mono text-[9px] tracking-[0.08em] text-white/70" />
      </div>
    </div>
  );
}

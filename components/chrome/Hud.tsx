"use client";

import { useEffect, useRef } from "react";
import { pitchSectors, sectors } from "@/content/copy";
import { useMode } from "@/lib/mode";
import { pointer } from "@/lib/pointer";
import { store, useStore } from "@/lib/store";

/** `● LIVE · SIMULATED`, top right. */
export function LiveIndicator() {
  return (
    <div className="pointer-events-none fixed right-8 top-[76px] z-40 hidden items-center gap-2 border border-rule bg-void/70 px-2.5 py-1.5 backdrop-blur-sm md:flex print:hidden">
      <span className="animate-soft-pulse h-2 w-2 bg-pulse" />
      <span className="mono-label text-[10px] text-bone">Live · simulated</span>
    </div>
  );
}

/** Fixed telemetry panel: sector, scroll, and a SIGNAL meter driven by the visitor's own movement. */
export function HudPanel() {
  const chapter = useStore((s) => s.chapter);
  const phase = useStore((s) => s.problemPhase);
  const pitch = useMode().mode === "pitch";
  const scrollRef = useRef<HTMLSpanElement>(null);
  const bars = useRef<HTMLSpanElement[]>([]);

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (scrollRef.current) scrollRef.current.textContent = `${((window.scrollY / Math.max(max, 1)) * 100).toFixed(1)}%`;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    let raf = 0;
    let level = 0;
    let shownLit = -1;
    const t0 = performance.now();
    const lg = window.matchMedia("(min-width: 1024px)");
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!lg.matches) return;
      const s = store.get();
      const flat = s.chapter === "problem" && s.problemPhase === 1;
      const t = (now - t0) / 1000;
      const eeg = 0.25 + 0.15 * Math.sin(t * 2.1) + 0.1 * Math.sin(t * 5.3 + 1);
      const target = flat ? 0 : Math.min(1, eeg + pointer.speed / 40);
      level += (target - level) * 0.15;
      const lit = Math.round(level * 5);
      if (lit === shownLit) return;
      shownLit = lit;
      bars.current.forEach((b, i) => {
        if (b) b.style.opacity = i < lit ? "1" : "0.22";
      });
    };
    raf = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  const flat = chapter === "problem" && phase === 1;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed bottom-4 left-4 z-40 hidden w-[230px] border border-rule bg-void/70 backdrop-blur-sm transition-opacity duration-500 lg:block md:left-8 print:hidden ${
        chapter === "hero" ? "opacity-0" : "opacity-100"
      }`}
    >
      <div className="flex items-center justify-between border-b border-rule px-3 py-2.5">
        <span className="mono-label flex items-center gap-2 text-[10px] text-muted">
          <span className="animate-blink h-1.5 w-1.5 bg-neural" /> Sector
        </span>
        <span className="mono-label text-[10px] text-bone">{(pitch ? pitchSectors : sectors)[chapter]}</span>
      </div>

      <div className="flex items-center justify-between border-b border-rule px-3 py-2.5">
        <span className="mono-label text-[10px] text-muted">Scroll</span>
        <span ref={scrollRef} className="mono-label text-[10px] tabular-nums text-bone">
          0.0%
        </span>
      </div>
      <div className="flex items-center justify-between px-3 py-2.5">
        <span className="mono-label text-[10px] text-muted">{flat ? "No signal" : "Signal"}</span>
        <span className="flex gap-[3px]">
          {Array.from({ length: 5 }).map((_, i) => (
            <span
              key={i}
              ref={(el) => {
                if (el) bars.current[i] = el;
              }}
              className="h-3 w-[5px] bg-pulse transition-opacity duration-150"
              style={{ opacity: 0.22 }}
            />
          ))}
        </span>
      </div>
    </div>
  );
}

/** RETURN TO TOP ↗ (desktop). Not in PITCH: it is printed, and the corner holds the QR code. */
export function CornerControls() {
  const pitch = useMode().mode === "pitch";
  if (pitch) return null;
  return (
    <>
      <a
        href="#top"
        data-cursor="open"
        className="mono-label fixed bottom-4 right-8 z-40 hidden h-9 items-center border border-rule bg-void/70 px-3 text-[10px] text-muted backdrop-blur-sm transition-colors hover:text-bone lg:flex print:hidden"
      >
        Return to top ↗
      </a>
    </>
  );
}

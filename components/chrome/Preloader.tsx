"use client";

import { useEffect, useRef, useState } from "react";
import { store } from "@/lib/store";

const KEY = "silvia-booted";
const DURATION = 1500;

/** ACQUIRING SIGNAL → hard cut. Skipped on repeat visits and with reduced motion. */
export function Preloader() {
  const [visible, setVisible] = useState(true);
  const count = useRef<HTMLSpanElement>(null);
  const line = useRef<SVGPathElement>(null);

  useEffect(() => {
    let skip = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    try {
      if (window.sessionStorage.getItem(KEY)) skip = true;
      window.sessionStorage.setItem(KEY, "1");
    } catch {}
    if (skip) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- dismiss immediately for returning visitors
      setVisible(false);
      store.set({ assembled: true });
      return;
    }

    document.documentElement.style.overflow = "hidden";
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min((now - start) / DURATION, 1);
      if (count.current) count.current.textContent = String(Math.floor(t * 100)).padStart(3, "0");
      if (line.current) {
        // flat → three spikes → steady rhythm
        let d = "M0 20";
        for (let x = 0; x <= 240; x += 3) {
          const p = x / 240;
          let y = 20;
          if (p < t) {
            if (t > 0.25 && p > 0.3 && p < 0.42) y = 20 - Math.sin((p - 0.3) * 80) * 14;
            else if (t > 0.5) y = 20 + Math.sin(x * 0.35 + now * 0.012) * 4 + Math.sin(x * 0.9) * 1.5;
          }
          d += ` L${x} ${y.toFixed(1)}`;
        }
        line.current.setAttribute("d", d);
      }
      if (t < 1) raf = requestAnimationFrame(tick);
      else {
        document.documentElement.style.overflow = "";
        setVisible(false);
        store.set({ assembled: true });
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      document.documentElement.style.overflow = "";
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className="preloader fixed inset-0 z-[100] flex flex-col items-center justify-center gap-6 bg-void print:hidden"
      aria-hidden="true"
      data-lenis-prevent
    >
      <div className="mono-label flex items-center gap-4 text-bone">
        <span>Silvia // Acquiring signal</span>
        <span ref={count} className="tabular-nums text-pulse">
          000
        </span>
      </div>
      <svg width="240" height="40" viewBox="0 0 240 40" className="overflow-visible">
        <path ref={line} d="M0 20 L240 20" fill="none" stroke="var(--color-pulse)" strokeWidth="1.25" />
      </svg>
    </div>
  );
}

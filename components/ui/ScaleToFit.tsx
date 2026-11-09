"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Lays its child out at a fixed `width` × `height` and scales it down to the
 * container's width, so a desktop-sized mock reads as a crisp miniature on a
 * phone instead of a squeezed reflow.
 */
export function ScaleToFit({ width, height, children, className = "" }: { width: number; height: number; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(1);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setK(Math.min(1, el.clientWidth / width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  return (
    <div ref={ref} className={`relative w-full overflow-hidden ${className}`} style={{ height: height * k }}>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width, height, transform: `scale(${k})` }}>
        {children}
      </div>
    </div>
  );
}

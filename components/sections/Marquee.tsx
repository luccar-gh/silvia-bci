"use client";

import { m, useScroll, useSpring, useTransform, useVelocity } from "motion/react";
import { marquee } from "@/content/copy";

function Row({ words, dir, className }: { words: string[]; dir: "left" | "right"; className: string }) {
  const items = [...words, ...words, ...words, ...words];
  return (
    <div className="flex overflow-hidden whitespace-nowrap">
      <div
        className={`flex shrink-0 items-center ${className}`}
        style={{ animation: `marquee-${dir} ${words.length * 9}s linear infinite` }}
      >
        {[0, 1].map((copy) => (
          <span key={copy} className="flex shrink-0 items-center" aria-hidden={copy === 1}>
            {items.map((w, i) => (
              <span key={i} className="flex items-center">
                <span className="px-6 md:px-10">{w}</span>
                <span className="text-neural">▪</span>
              </span>
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}

/** ANY HEADSET ▪ ANY ROBOT ▪ … skews with scroll velocity. */
export function Marquee() {
  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);
  const smooth = useSpring(velocity, { damping: 40, stiffness: 300 });
  const skew = useTransform(smooth, [-2500, 0, 2500], [6, 0, -6], { clamp: true });

  return (
    <div className="relative z-[2] overflow-hidden border-y border-rule py-8 md:py-12 print:hidden">
      <p className="sr-only">{marquee.rowA.join(", ")}.</p>
      <m.div aria-hidden="true" style={{ skewX: skew }} className="flex flex-col gap-2 md:gap-4">
        <Row words={marquee.rowA} dir="left" className="display-l text-bone" />
        <Row words={marquee.rowB} dir="right" className="display-l text-dim [font-style:italic]" />
      </m.div>
    </div>
  );
}

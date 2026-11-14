"use client";

import { m } from "motion/react";
import { hero } from "@/content/copy";
import { track } from "@/lib/analytics";
import { useStore } from "@/lib/store";
import { Section } from "@/components/ui/Section";
import { Swap } from "@/components/ui/Swap";
import { Button } from "@/components/ui/primitives";

const EASE = [0.16, 1, 0.3, 1] as const;

function Line({ text, show, delay, className }: { text: string; show: boolean; delay: number; className: string }) {
  return (
    <span className={`block overflow-hidden pb-[0.05em] ${className}`}>
      <m.span
        className="block"
        initial={{ y: "105%" }}
        animate={show ? { y: "0%" } : { y: "105%" }}
        transition={{ duration: 1, ease: EASE, delay }}
      >
        {text}
      </m.span>
    </span>
  );
}

/**
 * [ 00 ] HERO: what Silvia is, in four literal lines, around the particle brain.
 * The first three lines sit in front of the brain (z-2), the last one behind it
 * (z-0). The section itself makes no stacking context so its children can
 * straddle the fixed canvas (z-1).
 */
export function Hero() {
  const assembled = useStore((s) => s.assembled);
  const disturbed = useStore((s) => s.disturbed);
  const last = hero.title.length - 1;

  return (
    <Section id="hero" chapter="hero" layered={false} className="min-h-[100svh]">
      <div
        data-cursor="disturb"
        className="mx-auto flex min-h-[100svh] max-w-[1600px] flex-col px-4 pb-6 pt-24 md:px-8 md:pb-8 lg:pb-14"
      >
        <div className="relative z-[2] flex flex-col gap-1">
          {hero.hud.map((l, i) => (
            <span key={l} className={`mono-label ${i === 2 ? "text-bone" : "text-muted"}`}>
              {l}
            </span>
          ))}
        </div>

        {/* four lines must fit a phone's width ("HEADSETS TO ANY") and leave the brain room on a laptop */}
        <h1
          id="hero-title"
          className="mt-6 font-heavy text-[clamp(2rem,9vw,3.25rem)] font-black uppercase leading-[0.86] tracking-[-0.05em] md:mt-10 md:text-[clamp(3rem,6.2vw,8.5rem)]"
        >
          {hero.title.map((l, i) => (
            <Line
              key={l}
              text={l}
              show={assembled}
              delay={0.05 + i * 0.08}
              className={`relative ${i === last ? "z-0 text-dim" : "z-[2] text-bone"}`}
            />
          ))}
        </h1>

        {/* the brain's stage on phones; on a laptop the brain sits to the right of the title */}
        <div data-anchor="hero-stage" aria-hidden="true" className="min-h-[30svh] flex-1 md:min-h-8" />

        <div className="relative z-[2] flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <m.div
            className="flex flex-col gap-6"
            initial={{ y: 16 }}
            animate={assembled ? { y: 0 } : {}}
            transition={{ duration: 0.9, ease: EASE, delay: 0.45 }}
          >
            <Swap v={hero.lead} as="p" className="max-w-[46ch] text-[17px] leading-[28px] text-soft md:text-[20px] md:leading-[30px]" />
            {/* the prototype first: it opens from 1024 px up; below, where it can't be used, the button goes to the "Try the prototype" block */}
            <div className="flex flex-wrap gap-3">
              <span className="hidden lg:flex">
                <Button href="/prototype" arrow="→" onClick={() => track("proto_open", { place: "hero" })}>
                  {hero.tryIt}
                </Button>
              </span>
              <span className="flex lg:hidden">
                <Button href="#try" arrow="↓" onClick={() => track("cta_click", { place: "hero", to: "try" })}>
                  {hero.tryIt}
                </Button>
              </span>
              <Button href="#protocol" variant="secondary" arrow="↓">
                {hero.secondary}
              </Button>
            </div>
          </m.div>

          <m.div
            className="flex flex-col items-start gap-3 lg:items-end"
            initial={{ opacity: 0 }}
            animate={{ opacity: assembled ? 1 : 0 }}
            transition={{ delay: 0.9, duration: 0.6 }}
          >
            <span
              className={`mono-label text-pulse transition-opacity duration-700 ${disturbed ? "opacity-0" : "opacity-100"}`}
            >
              <span className="hidden [@media(pointer:fine)]:inline">{hero.hint} ↘</span>
              <span className="[@media(pointer:fine)]:hidden">{hero.hintTouch}</span>
            </span>
            <Swap v={hero.ticker} className="mono-label text-muted" />
          </m.div>
        </div>
      </div>
    </Section>
  );
}

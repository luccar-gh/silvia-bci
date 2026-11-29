"use client";

import { PROTOTYPE_START, hero } from "@/content/copy";
import { track } from "@/lib/analytics";
import { Section } from "@/components/ui/Section";
import { Swap } from "@/components/ui/Swap";
import { Button } from "@/components/ui/primitives";

/** one line of the title: in place from the first paint (iteration 4 dropped the slide-in, so it never waits for JavaScript) */
function Line({ text, className }: { text: string; className: string }) {
  return <span className={`block pb-[0.05em] ${className}`}>{text}</span>;
}

/**
 * [ 00 ] HERO: what Silvia is, in four literal lines, around the particle brain.
 * The first three lines sit in front of the brain (z-2), the last one behind it
 * (z-0). The section itself makes no stacking context so its children can
 * straddle the fixed canvas (z-1).
 */
export function Hero() {
  const last = hero.title.length - 1;

  return (
    <Section id="hero" chapter="hero" layered={false} className="min-h-[100svh]">
      <div
        data-cursor="disturb"
        className="mx-auto flex min-h-[100svh] max-w-[1600px] flex-col px-4 pb-6 pt-24 md:px-8 md:pb-8 lg:pb-12 lg:pt-32"
      >
        <div className="relative z-[2] flex flex-col gap-1">
          {hero.hud.map((l) => (
            <span key={l} className="mono-label text-muted">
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
            <Line key={l} text={l} className={`relative ${i === last ? "z-0 text-dim" : "z-[2] text-bone"}`} />
          ))}
        </h1>

        {/* the brain's stage on phones; on a laptop the brain sits to the right of the title */}
        <div data-anchor="hero-stage" aria-hidden="true" className="min-h-[30svh] flex-1 md:min-h-8" />

        <div className="relative z-[2] flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-6">
            {/* LP-01: who it's for, then what it does, readable without scrolling */}
            <div className="flex max-w-[52ch] flex-col gap-3">
              <Swap v={hero.audience} as="p" className="text-[17px] font-medium leading-[26px] text-bone md:text-[20px] md:leading-[30px]" />
              <Swap v={hero.lead} as="p" className="text-[17px] leading-[27px] text-soft md:text-[19px] md:leading-[30px]" />
            </div>
            {/* the prototype first: it opens from 1024 px up; below, where it can't be used, the button goes to the "Try the prototype" block */}
            <div className="flex flex-wrap gap-3">
              <span className="hidden lg:flex">
                <Button href={PROTOTYPE_START} arrow="→" onClick={() => track("proto_open", { place: "hero" })}>
                  {hero.tryIt}
                </Button>
              </span>
              <span className="flex lg:hidden">
                <Button href="#try" arrow="↓" onClick={() => track("cta_click", { place: "hero", to: "try" })}>
                  {hero.tryIt}
                </Button>
              </span>
              <Button href="#signal" variant="secondary" arrow="↓">
                {hero.secondary}
              </Button>
            </div>
          </div>

          <div className="flex flex-col items-start gap-3 lg:items-end">
            <Swap v={hero.ticker} className="mono-label text-muted" />
          </div>
        </div>
      </div>
    </Section>
  );
}

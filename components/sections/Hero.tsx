"use client";

import { m } from "motion/react";
import { hero } from "@/content/copy";
import { track } from "@/lib/analytics";
import { usePitch } from "@/lib/mode";
import { useQr } from "@/lib/qr";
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
 * PITCH (made to be printed): first impression = what this is, in plain words.
 * No reveal, no cursor hint, no scroll button; everything is already on the page.
 */
function PitchHero() {
  const qr = useQr();
  return (
    <Section id="hero" chapter="hero" layered={false} className="min-h-[100svh]">
      <div className="mx-auto flex min-h-[100svh] max-w-[1600px] flex-col justify-between gap-12 px-4 pb-10 pt-24 md:px-8 md:pb-12">
        <div className="relative z-[2] flex flex-col gap-1">
          {hero.pitch.hud.map((l, i) => (
            <span key={l} className={`mono-label ${i === 2 ? "text-bone" : "text-muted"}`}>
              {l}
            </span>
          ))}
        </div>

        <h1 id="hero-title" className="display-xl relative z-[2] text-bone">
          {hero.pitch.title.map((l, i) => (
            <span key={l} className={`block ${i === hero.pitch.title.length - 1 ? "text-dim" : ""}`}>
              {l}
            </span>
          ))}
        </h1>

        {/* phones: the brain's own stage, so it never sits behind the paragraph */}
        <div data-anchor="hero-stage" aria-hidden="true" className="-my-6 min-h-[30svh] md:hidden print:hidden" />

        <div className="relative z-[2] flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div className="flex max-w-[52ch] flex-col gap-6">
            <Swap v={hero.lead} as="p" className="text-[17px] leading-[28px] text-soft md:text-[21px] md:leading-[32px]" />
            <Swap v={hero.ticker} className="mono-label text-muted" />
          </div>
          {/* the paper's way back to the live page */}
          {qr && (
            <div className="flex items-end gap-4 md:flex-col md:items-end md:gap-3">
              <div className="h-28 w-28 shrink-0 md:h-32 md:w-32">{qr.site}</div>
              <div className="flex flex-col gap-1 md:items-end">
                <span className="mono-label text-pulse">{hero.pitch.qr}</span>
                <span className="mono-label text-bone">{qr.host}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </Section>
  );
}

/**
 * [ 00 ] HERO: depth sandwich. BRAIN IN. sits in front of the particle brain
 * (z-2), WORLD OUT. sits behind it (z-0). The section itself makes no stacking
 * context so its children can straddle the fixed canvas (z-1).
 */
export function Hero() {
  const assembled = useStore((s) => s.assembled);
  const disturbed = useStore((s) => s.disturbed);
  const pitch = usePitch();

  if (pitch) return <PitchHero />;

  return (
    <Section id="hero" chapter="hero" layered={false} className="min-h-[100svh]">
      <h1 id="hero-title" className="sr-only">
        Brain in. World out. Silvia, the platform between minds and machines.
      </h1>

      <div
        data-cursor="disturb"
        className="mx-auto flex min-h-[100svh] max-w-[1600px] flex-col px-4 pb-6 pt-24 md:px-8 md:pb-8 lg:pb-36"
      >
        <div className="relative z-[2] flex flex-col gap-1">
          {hero.hud.map((l, i) => (
            <span key={l} className={`mono-label ${i === 2 ? "text-bone" : "text-muted"}`}>
              {l}
            </span>
          ))}
        </div>

        <div aria-hidden="true" className="display-xxl mt-6 md:mt-10">
          <Line text={hero.line1} show={assembled} delay={0.05} className="relative z-[2] text-bone" />
        </div>

        {/* the brain's stage on phones; on desktop the brain straddles both lines */}
        <div data-anchor="hero-stage" aria-hidden="true" className="min-h-[34svh] flex-1 md:min-h-0" />

        <div aria-hidden="true" className="display-xxl flex justify-end">
          <Line text={hero.line2} show={assembled} delay={0.2} className="relative z-0 text-dim" />
        </div>

        <div className="relative z-[2] mt-8 flex flex-col gap-8 md:mt-10 lg:flex-row lg:items-end lg:justify-between">
          <m.div
            className="flex max-w-[46ch] flex-col gap-6"
            initial={{ y: 16 }}
            animate={assembled ? { y: 0 } : {}}
            transition={{ duration: 0.9, ease: EASE, delay: 0.45 }}
          >
            <Swap v={hero.lead} as="p" className="text-[17px] leading-[28px] text-soft md:text-[20px] md:leading-[30px]" />
            <div className="flex flex-wrap gap-3">
              <Button href="#open-channel" onClick={() => track("cta_click", { place: "hero" })}>
                {hero.primary}
              </Button>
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

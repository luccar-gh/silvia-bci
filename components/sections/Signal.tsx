"use client";

import { m } from "motion/react";
import { useMode } from "@/lib/mode";
import { useStill } from "@/lib/use-still";
import { useState } from "react";
import { signal } from "@/content/copy";
import { Frame, Section } from "@/components/ui/Section";
import { SectionCode } from "@/components/ui/primitives";
import { Swap } from "@/components/ui/Swap";
import { Title } from "@/components/ui/Title";

/* Micro-visuals for SENSE → LEARN → ACT */

function HeadsetDots() {
  const still = useStill();
  const dots = [
    [50, 16], [28, 26], [72, 26], [18, 50], [82, 50], [30, 74], [70, 74], [50, 84],
  ];
  return (
    <svg viewBox="0 0 100 100" className="h-20 w-20" aria-hidden="true">
      <circle cx="50" cy="52" r="38" fill="none" stroke="var(--color-rule)" />
      <path d="M45 14 L50 6 L55 14" fill="none" stroke="var(--color-rule)" />
      {dots.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="3.2" fill="var(--color-pulse)">
          {!still && <animate attributeName="opacity" values="0.15;1;0.15" dur="1.6s" begin={`${i * 0.2}s`} repeatCount="indefinite" />}
        </circle>
      ))}
    </svg>
  );
}

function NoiseToSquare() {
  const still = useStill();
  let noisy = "M0 30";
  for (let x = 2; x <= 120; x += 2) noisy += ` L${x} ${30 + Math.sin(x * 0.7) * 7 + Math.sin(x * 2.3) * 5}`;
  const square = "M0 40 L20 40 L20 20 L50 20 L50 40 L80 40 L80 20 L110 20 L110 40 L120 40";
  return (
    <svg viewBox="0 0 120 60" className="h-20 w-36" aria-hidden="true">
      {!still && (
        <path d={noisy} fill="none" stroke="var(--color-dim)" strokeWidth="1.2">
          <animate attributeName="opacity" values="1;1;0;0;1" keyTimes="0;0.35;0.5;0.85;1" dur="4s" repeatCount="indefinite" />
        </path>
      )}
      <path d={square} fill="none" stroke="var(--color-pulse)" strokeWidth="1.5">
        {!still && <animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.35;0.5;0.85;1" dur="4s" repeatCount="indefinite" />}
      </path>
    </svg>
  );
}

function Gripper() {
  const still = useStill();
  if (still) {
    return (
      <svg viewBox="0 0 100 100" className="h-20 w-20" aria-hidden="true">
        <path d="M50 92 L50 58" stroke="var(--color-rule)" strokeWidth="6" />
        <rect x="36" y="46" width="28" height="12" fill="none" stroke="var(--color-pulse)" strokeWidth="1.5" />
        <path d="M40 46 L32 20 M60 46 L68 20" stroke="var(--color-pulse)" strokeWidth="1.5" />
        <circle cx="50" cy="22" r="5" fill="var(--color-glow)" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 100 100" className="h-20 w-20" aria-hidden="true">
      <path d="M50 92 L50 58" stroke="var(--color-rule)" strokeWidth="6" />
      <rect x="36" y="46" width="28" height="12" fill="none" stroke="var(--color-pulse)" strokeWidth="1.5" />
      <g style={{ transformOrigin: "40px 46px" }}>
        <path d="M40 46 L32 20" stroke="var(--color-pulse)" strokeWidth="1.5">
          <animateTransform attributeName="transform" type="rotate" values="0 40 46;14 40 46;0 40 46" dur="2s" repeatCount="indefinite" />
        </path>
      </g>
      <g>
        <path d="M60 46 L68 20" stroke="var(--color-pulse)" strokeWidth="1.5">
          <animateTransform attributeName="transform" type="rotate" values="0 60 46;-14 60 46;0 60 46" dur="2s" repeatCount="indefinite" />
        </path>
      </g>
      <circle cx="50" cy="22" r="5" fill="var(--color-glow)">
        <animate attributeName="opacity" values="0.2;1;0.2" dur="2s" repeatCount="indefinite" />
      </circle>
    </svg>
  );
}

const VISUALS = [HeadsetDots, NoiseToSquare, Gripper];

function Glossary() {
  const { mode } = useMode();
  const [active, setActive] = useState<string | null>(null);
  const current = signal.glossary.find((g) => g.term === active);
  return (
    <div className="flex flex-col gap-3">
      <Swap v={signal.glossaryLabel} className="mono-label text-muted" />
      <ul className="flex flex-wrap gap-2">
        {signal.glossary.filter((g) => !g.only || g.only === mode).map((g) => (
          <li key={g.term}>
            <button
              type="button"
              data-cursor="open"
              aria-pressed={active === g.term}
              aria-controls="glossary-definition"
              onMouseEnter={() => setActive(g.term)}
              onFocus={() => setActive(g.term)}
              onClick={() => setActive(g.term)}
              className={`mono-label border border-dashed px-2.5 py-1.5 ${
                active === g.term ? "border-pulse text-pulse" : "border-rule text-bone hover:border-pulse"
              }`}
            >
              {g.term}
            </button>
          </li>
        ))}
      </ul>
      <p id="glossary-definition" aria-live="polite" className="min-h-[44px] max-w-[52ch] text-[14px] leading-[22px] text-muted">
        {current ? (
          <>
            <span className="font-mono text-[12px] uppercase tracking-[0.1em] text-pulse">{current.term} — </span>
            {current.def}
          </>
        ) : (
          "Unfamiliar word? Pick one."
        )}
      </p>
    </div>
  );
}

/** [ 02 ] THE SIGNAL: what a BCI is, for total beginners. */
export function Signal() {
  return (
    <Section id="signal" chapter="signal" className="py-20 md:py-48">
      <Frame className="gap-y-10 md:gap-y-14">
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <SectionCode code={signal.code} />
        </div>
        <div className="col-span-4 md:col-span-8 lg:col-span-8 lg:col-start-5">
          <Title id="signal-title" lines={signal.title} />
        </div>
        <div className="col-span-4 flex flex-col gap-10 md:col-span-8 lg:col-span-6 lg:col-start-5">
          <Swap v={signal.lead} as="p" className="text-[17px] leading-[28px] text-soft md:text-[20px] md:leading-[32px]" />
          <Glossary />
        </div>
      </Frame>

      <Frame className="mt-24 md:mt-32">
        <ol className="col-span-4 grid grid-cols-1 border-t border-rule md:col-span-8 md:grid-cols-3 lg:col-span-12">
          {signal.steps.map((step, i) => {
            const Visual = VISUALS[i];
            return (
              <m.li
                key={step.n}
                className="print-keep group flex flex-col gap-4 border-b border-rule py-7 md:gap-6 md:border-b-0 md:border-r md:px-8 md:py-10 md:last:border-r-0 md:first:pl-0"
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: i * 0.12 }}
              >
                <div className="flex items-start justify-between">
                  <span className="display-l md:display-xl outline-num transition-colors duration-300 group-hover:text-neural">{step.n}</span>
                  <Visual />
                </div>
                <Swap v={step.name} as="h3" className="display-m uppercase text-bone" />
                <Swap v={step.text} as="p" className="max-w-[30ch] text-[16px] leading-[26px] text-soft" />
              </m.li>
            );
          })}
        </ol>
      </Frame>
    </Section>
  );
}

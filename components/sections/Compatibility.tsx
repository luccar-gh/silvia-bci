"use client";

import { m } from "motion/react";
import { bands } from "@/content/brands";
import { compatibility } from "@/content/copy";
import { Frame, Section } from "@/components/ui/Section";
import { LineReveal } from "@/components/ui/LineReveal";
import { BrandMark, MonoTag, SectionCode } from "@/components/ui/primitives";
import { Swap } from "@/components/ui/Swap";

/** [ 06 ] COMPATIBILITY: brutalist spec table of real logos. */
export function Compatibility() {
  return (
    <Section id="compatibility" chapter="compat" className="py-20 md:py-48">
      <Frame className="gap-y-10 md:gap-y-14">
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <SectionCode code={compatibility.code} />
        </div>
        <div className="col-span-4 md:col-span-8 lg:col-span-7">
          <LineReveal id="compatibility-title" lines={["What it", "works with."]} />
        </div>
        <div className="col-span-4 self-end md:col-span-6 lg:col-span-5">
          <Swap v={compatibility.lead} as="p" className="text-[17px] leading-[28px] text-soft md:text-[19px] md:leading-[30px]" />
        </div>

        <div className="col-span-4 flex flex-col md:col-span-8 lg:col-span-12">
          {bands.map((band) => (
            <div key={band.key} className="border-t border-rule">
              <div className="flex items-center justify-between py-4">
                <span className="mono-label text-bone">{band.label}</span>
                <MonoTag className="hidden md:inline-block">{compatibility.tag}</MonoTag>
              </div>
              {/* phones: one swipeable row per band; tablets and up: the spec grid.
                  -horizontal: smooth scrolling steps aside only for sideways swipes; a plain
                  data-lenis-prevent made vertical scrolling over the logos jerky ("stuck") */}
              <ul
                data-lenis-prevent-horizontal
                className="relative flex snap-x snap-mandatory overflow-x-auto border-l border-rule [scrollbar-width:none] md:grid md:grid-cols-4 md:overflow-visible lg:grid-cols-8 [&::-webkit-scrollbar]:hidden"
              >
                {band.brands.map((b, i) => (
                  <m.li
                    key={b.name}
                    className="group relative flex h-[108px] w-[42%] shrink-0 snap-start flex-col items-center justify-center gap-2 border-b border-r border-rule px-3 pb-5 text-center text-bone/70 transition-colors duration-150 hover:bg-surface hover:text-bone md:h-[120px] md:w-auto md:pb-0 md:text-bone/55"
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    viewport={{ once: true, amount: 0.5 }}
                    transition={{ delay: i * 0.05, duration: 0.01 }}
                  >
                    <BrandMark brand={b} className="flex-col [&_span]:text-[11px] [&_svg]:h-7 [&_svg]:w-7" />
                    <span
                      className={`mono-label absolute bottom-2.5 left-0 right-0 text-[10px] text-pulse transition-opacity ${
                        // phones have no hover: captions always show there
                        "opacity-100 md:opacity-0 md:group-hover:opacity-100"
                      }`}
                    >
                      {b.caption}
                    </span>
                  </m.li>
                ))}
              </ul>
            </div>
          ))}
          <p className="mt-6 max-w-[80ch] text-[13px] leading-[20px] text-muted">{compatibility.footnote}</p>
        </div>
      </Frame>
    </Section>
  );
}

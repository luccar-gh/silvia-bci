"use client";

import { m } from "motion/react";
import { principles } from "@/content/copy";
import { Frame, Section } from "@/components/ui/Section";
import { Accent, LineReveal } from "@/components/ui/LineReveal";
import { SectionCode } from "@/components/ui/primitives";

/** [ 09 ] PRINCIPLES */
export function Principles() {
  return (
    <Section id="principles" chapter="principles" className="py-20 md:py-48">
      <Frame className="gap-y-10 md:gap-y-14">
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <SectionCode code={principles.code} />
        </div>
        <div className="col-span-4 md:col-span-4 lg:col-span-7">
          <LineReveal
            id="principles-title"
            dimLast={false}
            lines={[
              "Honest",
              <>
                by <Accent>design</Accent>.
              </>,
            ]}
          />
        </div>
        <div
          data-anchor="neuron-principles"
          aria-hidden="true"
          className="col-span-4 h-[30svh] md:col-span-4 md:h-auto md:min-h-[260px] lg:col-span-5"
        />
        <ul className="col-span-4 grid grid-cols-1 border-t border-rule md:col-span-8 md:grid-cols-2 lg:col-span-12 lg:grid-cols-4">
          {principles.items.map((p, i) => (
            <m.li
              key={p.code}
              className="print-keep flex flex-col justify-between gap-6 border-b border-rule py-8 md:min-h-[260px] md:gap-10 md:px-6 md:odd:border-r lg:border-b-0 lg:border-r lg:first:pl-0 lg:last:border-r-0"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: i * 0.1 }}
            >
              <span className="mono-label text-pulse">{p.code}</span>
              <div className="flex flex-col gap-4">
                <h3 className="display-m uppercase text-bone">{p.title}</h3>
                <p className="max-w-[30ch] text-[15px] leading-[24px] text-soft">{p.text}</p>
              </div>
            </m.li>
          ))}
        </ul>
      </Frame>
    </Section>
  );
}

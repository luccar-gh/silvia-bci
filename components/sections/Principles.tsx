"use client";

import { m } from "motion/react";
import { principles } from "@/content/copy";
import { Frame, Section } from "@/components/ui/Section";
import { Accent, LineReveal } from "@/components/ui/LineReveal";
import { SectionCode } from "@/components/ui/primitives";
import { Swap } from "@/components/ui/Swap";
import { useMode } from "@/lib/mode";

/** [ 06 ] PRINCIPLES: three promises, then privacy with its details folded away */
export function Principles() {
  const { mode } = useMode();
  return (
    <Section id="principles" chapter="principles" className="py-16 md:py-28">
      <Frame className="gap-y-8 md:gap-y-12">
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <SectionCode code={principles.code} />
        </div>
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <LineReveal
            id="principles-title"
            dimLast={false}
            lines={[
              "What we",
              <>
                <Accent>promise</Accent>.
              </>,
            ]}
          />
        </div>
        <ul className="col-span-4 grid grid-cols-1 border-t border-rule md:col-span-8 md:grid-cols-3 lg:col-span-12">
          {principles.items.map((p, i) => (
            <m.li
              key={p.code}
              className="print-keep flex flex-col justify-start gap-6 border-b border-rule py-8 md:min-h-[220px] md:gap-10 md:border-b-0 md:border-r md:px-6 md:first:pl-0 md:last:border-r-0"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: i * 0.1 }}
            >
              <span className="mono-label text-pulse">{p.code}</span>
              <div className="flex flex-col gap-4">
                {/* two lines in every box, so the titles and the texts under them line up across the row */}
                <h3 className="display-m uppercase text-bone md:min-h-[2em]">
                  {p.title[mode].map((line) => (
                    <span key={line} className="block whitespace-nowrap">
                      {line}
                    </span>
                  ))}
                </h3>
                <Swap v={p.text} as="p" className="max-w-[32ch] text-[15px] leading-[24px] text-soft" />
              </div>
            </m.li>
          ))}
        </ul>
        {/* privacy: a short note, with the details folded away for whoever wants them */}
        <div className="col-span-4 grid grid-cols-1 gap-6 border-b border-rule pb-10 md:col-span-8 md:grid-cols-[1fr_1fr] md:gap-10 lg:col-span-12 lg:grid-cols-[1fr_2fr]">
          <div className="flex flex-col gap-4">
            <span className="mono-label text-pulse">{principles.privacy.code}</span>
            <Swap v={principles.privacy.title} as="h3" className="display-m uppercase text-bone" />
          </div>
          <div className="flex flex-col gap-4">
            <Swap v={principles.privacy.text} as="p" className="max-w-[60ch] text-[15px] leading-[24px] text-soft" />
            <p className="max-w-[60ch] text-[14.5px] leading-[22px] text-muted">{principles.privacy.status}</p>
            {/* iteration 5: the data plan in detail is for Technical readers */}
            {mode === "technical" && (
            <details className="group max-w-[60ch] border-t border-rule pt-4">
              <summary data-cursor="open" className="mono-label flex cursor-pointer list-none items-center gap-2 text-bone hover:text-pulse">
                <span aria-hidden="true" className="inline-block transition-transform group-open:rotate-90">›</span>
                {principles.privacy.more}
              </summary>
              <dl className="mt-4 flex flex-col">
                {principles.privacy.details.map(([k, v]) => (
                  <div key={k} className="grid grid-cols-1 gap-1 border-b border-rule py-3 md:grid-cols-[150px_1fr] md:gap-4">
                    <dt className="mono-label text-muted">{k}</dt>
                    <dd className="text-[15px] leading-[22px] text-soft">{v}</dd>
                  </div>
                ))}
              </dl>
            </details>
            )}
          </div>
        </div>
      </Frame>
    </Section>
  );
}

"use client";

import { m } from "motion/react";
import { manifesto } from "@/content/copy";
import { usePitch } from "@/lib/mode";
import { Frame, Section } from "@/components/ui/Section";
import { SectionCode } from "@/components/ui/primitives";
import { Swap } from "@/components/ui/Swap";
import { Title } from "@/components/ui/Title";
import { FrameHeading, Untangle } from "@/components/sections/Problem";

/**
 * [ 01 ] MANIFESTO: studio spec sheet + one unforgettable statement.
 * In PITCH it is [ 02 ] THE SOLUTION: Silvia in the middle, as the "With Silvia" diagram.
 */
export function Manifesto() {
  const pitch = usePitch();
  return (
    <Section id="manifesto" chapter="manifesto" className="py-20 md:py-48">
      <Frame className="gap-y-16">
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <SectionCode code={manifesto.code} />
        </div>

        {pitch ? (
          <>
            <div className="col-span-4 md:col-span-8 lg:col-span-12">
              <Title id="manifesto-title" className="display-xl text-bone" lines={manifesto.title} />
            </div>
            <div className="col-span-4 md:col-span-6 lg:col-span-6 lg:col-start-7">
              <Swap v={manifesto.body} as="p" className="text-[17px] leading-[28px] text-soft md:text-[19px] md:leading-[30px]" />
            </div>
            <div className="print-keep col-span-4 flex flex-col gap-6 md:col-span-8 lg:col-span-8 lg:col-start-3">
              <FrameHeading side="after" />
              <div className="px-[14%]">
                <Untangle fixed={1} />
              </div>
            </div>
          </>
        ) : (
          <>
            <dl className="col-span-4 self-start border-t border-rule md:col-span-5 lg:col-span-4">
              {manifesto.spec.map((row, i) => (
                <m.div
                  key={row.key}
                  className="grid grid-cols-[110px_1fr] items-center gap-4 border-b border-rule py-3.5"
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true, amount: 0.8 }}
                  transition={{ delay: i * 0.08, duration: 0.01 }}
                >
                  <dt className="mono-label text-muted">{row.key}</dt>
                  <dd>
                    <Swap v={row.value} className="text-[13px] font-medium uppercase tracking-[0.04em] text-bone" />
                  </dd>
                </m.div>
              ))}
            </dl>

            <div className="col-span-4 flex flex-col gap-10 md:col-span-8 lg:col-span-7 lg:col-start-6">
              <Title id="manifesto-title" className="display-l text-bone" lines={manifesto.title} />
              <Swap v={manifesto.body} as="p" className="max-w-[52ch] text-[17px] leading-[28px] text-soft md:text-[19px] md:leading-[30px]" />
            </div>
          </>
        )}
      </Frame>
    </Section>
  );
}

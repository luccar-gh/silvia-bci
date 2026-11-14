"use client";

import { m } from "motion/react";
import { manifesto } from "@/content/copy";
import { Frame, Section } from "@/components/ui/Section";
import { SectionCode } from "@/components/ui/primitives";
import { Swap } from "@/components/ui/Swap";
import { Title } from "@/components/ui/Title";

/** [ 01 ] WHAT SILVIA DOES: a spec sheet, and the solution in one statement. */
export function Manifesto() {
  return (
    <Section id="manifesto" chapter="manifesto" className="py-20 md:py-48">
      <Frame className="gap-y-16">
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <SectionCode code={manifesto.code} />
        </div>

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
      </Frame>
    </Section>
  );
}

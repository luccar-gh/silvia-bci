"use client";

import { useCases } from "@/content/copy";
import { Frame, Section } from "@/components/ui/Section";
import { SectionCode } from "@/components/ui/primitives";
import { Swap } from "@/components/ui/Swap";
import { Title } from "@/components/ui/Title";
import { Marks } from "@/components/ui/Mark";

/**
 * WHO IT'S FOR: four groups, each with one concrete example of what Silvia does for them,
 * and the marks of what they'd connect (a brand's own mark, or a line icon).
 * It replaces "What Silvia can control" and the accordion, so the page says it once, plainly.
 */
export function UseCases() {
  return (
    <Section id="use-cases" chapter="usecases" className="py-16 md:py-28">
      <Frame className="gap-y-8 md:gap-y-12">
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <SectionCode code={useCases.code} />
        </div>
        <div className="col-span-4 flex flex-col gap-6 md:col-span-8 lg:col-span-12 lg:flex-row lg:items-end lg:justify-between">
          <Title id="use-cases-title" lines={useCases.title} />
          <Swap v={useCases.lead} as="p" className="max-w-[44ch] text-[16px] leading-[26px] text-soft md:text-[18px] md:leading-[29px]" />
        </div>
        <ol className="col-span-4 grid grid-cols-1 border-t border-rule md:col-span-8 md:grid-cols-2 lg:col-span-12 lg:grid-cols-4">
          {useCases.rows.map((row) => (
            <li
              key={row.n}
              className="flex flex-col gap-4 border-b border-rule py-8 md:px-6 md:odd:border-r lg:border-b-0 lg:border-r lg:first:pl-0 lg:last:border-r-0"
            >
              <span className="text-bone">
                <Marks keys={row.marks} className="h-7 w-7" gap="gap-3" />
              </span>
              <span className="flex items-baseline gap-3">
                <span className="font-display text-[28px] font-extrabold leading-none tracking-[-0.04em] text-neural">{row.n}</span>
                <Swap v={row.hook} className="mono-label text-muted" />
              </span>
              <Swap v={row.title} as="h3" className="font-display text-[22px] font-bold uppercase leading-[1.05] tracking-[-0.02em] text-bone" />
              <Swap v={row.example} as="p" className="text-[15px] leading-[24px] text-soft" />
              {row.note && <span className="mt-auto pt-2 text-[13.5px] leading-[18px] text-muted">{row.note}</span>}
            </li>
          ))}
        </ol>
        <p className="col-span-4 text-[13.5px] leading-[18px] text-muted md:col-span-8 lg:col-span-12">{useCases.footnote}</p>
      </Frame>
    </Section>
  );
}

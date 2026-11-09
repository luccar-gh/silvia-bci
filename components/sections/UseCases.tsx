"use client";

import { AnimatePresence, m } from "motion/react";
import { useRef, useState } from "react";
import { useCases } from "@/content/copy";
import { usePitch } from "@/lib/mode";
import { pulses } from "@/lib/store";
import { Frame, Section } from "@/components/ui/Section";
import { SectionCode } from "@/components/ui/primitives";
import { Swap } from "@/components/ui/Swap";
import { Title } from "@/components/ui/Title";

/**
 * [ 08 ] USE CASES: brutal accordion; each open row fires a pulse through the neuron.
 * In PITCH (printed) it is [ 03 ] WHO NEEDS IT: three side-by-side cards, all open, nothing to hover.
 */
export function UseCases() {
  const [open, setOpen] = useState<number | null>(0);
  // rows opened by hover stay open on the click that usually follows
  const hoverOpened = useRef<number | null>(null);
  const pitch = usePitch();

  return (
    <Section id="use-cases" chapter="usecases" className="py-20 md:py-48">
      <Frame className="gap-y-10 md:gap-y-14">
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <SectionCode code={useCases.code} />
        </div>
        <div className={`col-span-4 md:col-span-8 ${pitch ? "lg:col-span-7" : "lg:col-span-12"}`}>
          <Title id="use-cases-title" lines={useCases.title} />
        </div>
        {pitch ? (
          <>
            {/* the neuron's stage on screen; paper has no particles */}
            <div
              data-anchor="neuron-usecases"
              aria-hidden="true"
              className="col-span-4 h-[30svh] md:col-span-8 lg:col-span-5 lg:col-start-8 lg:row-start-2 lg:h-auto print:hidden"
            />
            <ol className="col-span-4 grid grid-cols-1 border-t border-rule md:col-span-8 md:grid-cols-2 lg:col-span-12 lg:grid-cols-4">
              {useCases.rows.map((row) => (
                <li
                  key={row.n}
                  className="print-keep flex flex-col gap-5 border-b border-rule py-8 md:px-6 md:odd:border-r md:odd:pl-0 lg:border-b-0 lg:border-r lg:pl-6 lg:first:pl-0 lg:last:border-r-0"
                >
                  <span className="display-xl text-neural">{row.n}</span>
                  <h3 className="flex flex-col gap-2">
                    <Swap v={row.title} className="display-m uppercase text-bone" />
                    <Swap v={row.hook} className="text-[16px] text-muted md:text-[17px]" />
                  </h3>
                  <Swap v={row.text} as="p" className="text-[16px] leading-[26px] text-soft md:text-[17px] md:leading-[28px]" />
                  <span className="mono-label text-pulse">{row.tags}</span>
                  {row.note && <span className="text-[13px] text-muted">{row.note}</span>}
                </li>
              ))}
            </ol>
          </>
        ) : (
          <>
            {/* the neuron's stage: a band on phones, a sticky column on desktop */}
            <div
              data-anchor="neuron-usecases"
              aria-hidden="true"
              className="col-span-4 h-[30svh] md:col-span-8 md:h-[44svh] lg:sticky lg:top-[18vh] lg:col-span-4 lg:col-start-9 lg:row-start-3 lg:h-[64vh] lg:self-start"
            />
            <div className="col-span-4 md:col-span-8 lg:col-span-8 lg:col-start-1 lg:row-start-3">
              {useCases.rows.map((row, i) => {
                const isOpen = open === i;
                return (
                  <div key={row.n} className="border-t border-rule last:border-b">
                    <h3>
                    <button
                      type="button"
                      data-cursor="open"
                      aria-expanded={isOpen}
                      aria-controls={`use-case-${i}`}
                      onClick={() => {
                        if (isOpen && hoverOpened.current === i) {
                          hoverOpened.current = null;
                          return;
                        }
                        hoverOpened.current = null;
                        setOpen(isOpen ? null : i);
                        if (!isOpen) pulses.fire(2);
                      }}
                      onMouseEnter={() => {
                        if (!isOpen) {
                          hoverOpened.current = i;
                          setOpen(i);
                          pulses.fire(1);
                        }
                      }}
                      className="group grid w-full grid-cols-[auto_1fr_auto] items-center gap-5 py-6 text-left md:gap-10"
                    >
                      <span className={`display-xl ${isOpen ? "text-neural" : "outline-num"} transition-colors duration-200`}>{row.n}</span>
                      <span className="flex flex-col gap-2">
                        <Swap v={row.title} className="display-m uppercase text-bone" />
                        <Swap v={row.hook} className="text-[15px] text-muted md:text-[17px]" />
                      </span>
                      <span className="mono-label text-[16px] text-muted group-hover:text-bone">{isOpen ? "−" : "+"}</span>
                    </button>
                    </h3>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <m.div
                          id={`use-case-${i}`}
                          initial={{ height: 0 }}
                          animate={{ height: "auto" }}
                          exit={{ height: 0 }}
                          transition={{ duration: 0.5, ease: [0.76, 0, 0.24, 1] }}
                          className="overflow-hidden"
                        >
                          <div className="flex flex-col gap-5 pb-8 md:pl-[calc(clamp(2.5rem,8.4vw,10rem)*1.2+2.5rem)]">
                            <Swap v={row.text} as="p" className="max-w-[52ch] text-[16px] leading-[26px] text-soft md:text-[18px] md:leading-[29px]" />
                            <span className="mono-label text-pulse">{row.tags}</span>
                            {row.note && <span className="text-[13px] text-muted">{row.note}</span>}
                          </div>
                        </m.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </Frame>
    </Section>
  );
}

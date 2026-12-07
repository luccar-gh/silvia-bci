"use client";

import { AnimatePresence, m } from "motion/react";
import { useState } from "react";
import { questions } from "@/content/copy";
import { Frame, Section } from "@/components/ui/Section";
import { LineReveal } from "@/components/ui/LineReveal";
import { SectionCode } from "@/components/ui/primitives";
import { Swap } from "@/components/ui/Swap";
import { useMode } from "@/lib/mode";

/** 07 · QUESTIONS: plain answers, folded (iteration 4 dropped the terminal styling, G-06) */
export function Questions() {
  // iteration 5: each mode has its own questions; the open one is kept by its text, so switching modes closes it
  const [open, setOpen] = useState<string | null>(null);
  const { mode } = useMode();
  const items = questions.items[mode];
  return (
    <Section id="questions" chapter="faq" className="py-16 md:py-28">
      <Frame className="gap-y-8 md:gap-y-12">
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <SectionCode code={questions.code} />
        </div>
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <LineReveal id="questions-title" lines={["Questions", "answered."]} />
        </div>
        <div className="col-span-4 flex flex-col gap-4 md:col-span-8 lg:col-span-4">
          <Swap v={questions.intro} as="p" className="max-w-[34ch] text-[16px] leading-[26px] text-soft" />
          <span className="mono-label text-muted">{questions.email}</span>
        </div>
        <div className="col-span-4 md:col-span-8 lg:col-span-8">
          <div className="border-t border-rule">
            {items.map((item, i) => {
              const isOpen = open === item.q;
              return (
                <div key={item.q} className="border-b border-rule">
                  <h3>
                    <button
                      type="button"
                      data-cursor="open"
                      aria-expanded={isOpen}
                      aria-controls={isOpen ? `faq-${i}` : undefined}
                      onClick={() => setOpen(isOpen ? null : item.q)}
                      className="flex min-h-16 w-full items-center justify-between gap-6 py-4 text-left"
                    >
                      <span className="flex items-baseline gap-4">
                        <span className="mono-label text-muted">Q{String(i + 1).padStart(2, "0")}</span>
                        <span className={`text-[17px] font-medium md:text-[19px] ${isOpen ? "text-bone" : "text-soft"}`}>{item.q}</span>
                      </span>
                      <span className="font-mono text-[18px] text-muted">{isOpen ? "−" : "+"}</span>
                    </button>
                  </h3>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <m.div
                        id={`faq-${i}`}
                        initial={{ height: 0 }}
                        animate={{ height: "auto" }}
                        exit={{ height: 0 }}
                        transition={{ duration: 0.4, ease: [0.76, 0, 0.24, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="max-w-[60ch] pb-6 pl-12 text-[16px] leading-[26px] text-soft">{item.a}</p>
                      </m.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </Frame>
    </Section>
  );
}

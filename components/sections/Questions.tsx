"use client";

import { AnimatePresence, m } from "motion/react";
import { useState } from "react";
import { questions } from "@/content/copy";
import { Frame, Section } from "@/components/ui/Section";
import { LineReveal } from "@/components/ui/LineReveal";
import { SectionCode } from "@/components/ui/primitives";

/** [ 10 ] QUESTIONS: `$ cat FAQ.md` */
export function Questions() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <Section id="questions" chapter="faq" className="py-20 md:py-48">
      <Frame className="gap-y-10 md:gap-y-14">
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <SectionCode code={questions.code} />
        </div>
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <LineReveal id="questions-title" lines={["Questions", "answered."]} />
        </div>
        <div className="col-span-4 flex flex-col gap-4 md:col-span-8 lg:col-span-4">
          <p className="max-w-[34ch] text-[16px] leading-[26px] text-soft">
            A plain-language ops manual. Published because the same questions come up every time.
          </p>
          <span className="mono-label text-muted">▸ {questions.email}</span>
        </div>
        <div className="col-span-4 md:col-span-8 lg:col-span-8">
          <p className="mb-4 font-mono text-[13px] text-muted">
            ~/SILVIA <span className="text-dim">$</span> <span className="text-bone">cat FAQ.md</span>{" "}
            <span className="animate-blink text-bone">▍</span>
          </p>
          <div className="border-t border-rule">
            {questions.items.map((item, i) => {
              const isOpen = open === i;
              return (
                <div key={item.q} className="border-b border-rule">
                  <h3>
                    <button
                      type="button"
                      data-cursor="open"
                      aria-expanded={isOpen}
                      aria-controls={`faq-${i}`}
                      onClick={() => setOpen(isOpen ? null : i)}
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
                        <p className="max-w-[60ch] pb-6 pl-12 font-mono text-[13.5px] leading-[22px] text-soft">
                          <span className="text-pulse">&gt;</span> {item.a}
                        </p>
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

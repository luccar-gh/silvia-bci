"use client";

import { useEffect } from "react";
import { amplifiers } from "@/content/copy";
import { digitalLogos, physicalLogos } from "@/content/brands";
import { resolveLines, useMode } from "@/lib/mode";
import { store, useStore } from "@/lib/store";
import { Frame, Section } from "@/components/ui/Section";
import { BrandMark, SectionCode } from "@/components/ui/primitives";
import { Swap } from "@/components/ui/Swap";
import { Title } from "@/components/ui/Title";

/** The base layer of Amplifiers: the software people already use. */
function SoftwareBand() {
  const { mode } = useMode();
  const sw = amplifiers.software;
  return (
    <div
      role="group"
      aria-label={sw.label}
      className="mt-20 grid grid-cols-1 gap-8 border-t border-rule p-4 md:grid-cols-2 md:p-8 lg:grid-cols-[1.15fr_1fr_0.85fr] lg:items-end"
    >
      <div className="flex flex-col gap-6">
        <span className="mono-label text-muted">{sw.code}</span>
        <h3 className="display-l whitespace-nowrap text-bone">
          {resolveLines(sw.title, mode).map((t, k) => (
            <span key={t} className={`block ${k === 1 ? "text-dim" : ""}`}>
              {t}
            </span>
          ))}
        </h3>
      </div>
      <div className="flex flex-col gap-6">
        <Swap v={sw.text} as="p" className="max-w-[42ch] text-[16px] leading-[26px] text-soft" />
        <ul className="flex flex-wrap gap-2">
          {sw.kinds.map((k) => (
            <li key={k} className="mono-label border border-rule px-2.5 py-1.5 text-[11px] text-muted">
              {k}
            </li>
          ))}
        </ul>
      </div>
      {/* illustrative: three decoded classes driving a speller */}
      <div className="overflow-hidden rounded-lg border border-raised bg-surface/80 md:col-span-2 lg:col-span-1">
        <div className="flex h-9 items-center justify-between border-b border-raised px-4 font-mono text-[11px] text-muted">
          <span>app://speller</span>
          <span className="uppercase tracking-[0.12em]">[ simulated ]</span>
        </div>
        <div className="flex flex-col gap-1 px-4 py-3 font-mono text-[12px] leading-[22px]">
          {sw.mapping.map(([cls, act]) => (
            <span key={cls} className="text-muted">
              <span className="text-bone">{cls.padEnd(5)}</span> <span className="text-pulse">→ {act}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * [ 05 ] AMPLIFIERS: everyday software first, then two worlds; hovering a world lets it take over the screen.
 */
export function Amplifiers() {
  const { mode } = useMode();
  const focus = useStore((s) => s.splitFocus);
  const set = (v: number) => store.set({ splitFocus: v });

  useEffect(() => () => store.set({ splitFocus: 0 }), []);

  const logos = [physicalLogos, digitalLogos];

  return (
    <Section id="amplifiers" chapter="amplifiers" className="pt-20 md:pt-48">
      <Frame className="gap-y-10 md:gap-y-14">
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <SectionCode code={amplifiers.code} />
        </div>
        <div className="col-span-4 md:col-span-8 lg:col-span-7">
          <Title id="amplifiers-title" lines={amplifiers.title} dimLast={false} />
        </div>
        <div className="col-span-4 self-end md:col-span-6 lg:col-span-5">
          <Swap v={amplifiers.intro} as="p" className="text-[17px] leading-[28px] text-soft md:text-[19px] md:leading-[30px]" />
        </div>
      </Frame>

      <SoftwareBand />

      <div
        className="flex min-h-[100svh] flex-col border-y border-rule md:flex-row"
        onMouseLeave={() => set(0)}
      >
        {amplifiers.worlds.map((w, i) => {
          const me = i === 0 ? -1 : 1;
          const grow = focus === 0 ? 1 : focus === me ? 2.33 : 1;
          const dim = focus !== 0 && focus !== me;
          return (
            <div
              key={w.code}
              role="group"
              aria-label={w.label}
              tabIndex={0}
              onMouseEnter={() => set(me)}
              onFocus={() => set(me)}
              onClick={() => set(me)}
              data-cursor="open"
              className={`relative flex min-h-[72svh] flex-col p-4 transition-[flex-grow,opacity] duration-700 ease-[cubic-bezier(0.76,0,0.24,1)] md:min-h-0 md:p-8 ${
                i === 0 ? "border-b border-rule md:border-b-0 md:border-r" : ""
              } ${dim ? "opacity-40" : "opacity-100"}`}
              style={{ flexGrow: grow, flexBasis: 0 }}
            >
              <div className="flex flex-col gap-6">
                <span className="mono-label text-muted">{w.code}</span>
                <h3 className="display-l whitespace-nowrap text-bone">
                  {resolveLines(w.title, mode).map((t, k) => (
                    <span key={t} className={`block ${k === 1 ? "text-dim" : ""}`}>
                      {t}
                    </span>
                  ))}
                </h3>
              </div>
              {/* the particle robot arm / headset lives here */}
              <div data-anchor={i === 0 ? "physical" : "digital"} aria-hidden="true" className="min-h-[32svh] flex-1 py-6 md:min-h-[36svh]" />
              <div className="flex flex-col gap-6">
                <Swap v={w.text} as="p" className="max-w-[40ch] text-[16px] leading-[26px] text-soft" />
                <ul className="flex flex-wrap gap-x-6 gap-y-3 text-muted">
                  {logos[i].map((b) => (
                    <li key={b.name}>
                      <BrandMark brand={b} />
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          );
        })}
      </div>
    </Section>
  );
}

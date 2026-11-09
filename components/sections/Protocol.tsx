"use client";

import { m, useMotionValueEvent, useScroll } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { protocol } from "@/content/copy";
import { AppWindow } from "@/components/product/AppWindow";
import { SCREENS } from "@/components/product/Screens";
import { Frame, Section } from "@/components/ui/Section";
import { Title } from "@/components/ui/Title";
import { SectionCode } from "@/components/ui/primitives";
import { Swap } from "@/components/ui/Swap";
import { ScaleToFit } from "@/components/ui/ScaleToFit";
import { usePitch } from "@/lib/mode";

function Screen({ index }: { index: number }) {
  const S = SCREENS[index];
  const El = S.el;
  return (
    <AppWindow active={index} crumb={S.crumb} className="h-full">
      <m.div
        key={index}
        className="h-full"
        initial={{ clipPath: "inset(0 100% 0 0)" }}
        animate={{ clipPath: "inset(0 0% 0 0)" }}
        transition={{ duration: 0.45, ease: [0.76, 0, 0.24, 1] }}
      >
        <El />
      </m.div>
    </AppWindow>
  );
}

/** Phones: the five steps as a swipeable strip of cards, each screen a scaled-down miniature. */
function StepCarousel() {
  const strip = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const onScroll = () => {
    const el = strip.current;
    const card = el?.firstElementChild as HTMLElement | null;
    if (!el || !card) return;
    setAt(Math.min(4, Math.round(el.scrollLeft / (card.offsetWidth + 16))));
  };
  return (
    <div className="flex flex-col gap-5">
      <div
        ref={strip}
        onScroll={onScroll}
        data-lenis-prevent
        // relative: absolutely positioned children (screen-reader text) must be clipped by the strip, not widen the page
        className="relative flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        aria-label="Five steps"
      >
        {protocol.steps.map((s, i) => {
          const El = SCREENS[i].el;
          return (
            <div key={s.n} className="flex w-[86%] shrink-0 snap-start flex-col gap-4" aria-roledescription="slide" aria-label={`${s.n} ${s.name}`}>
              <span className="flex items-baseline gap-3">
                <span className="mono-label text-pulse">{s.n}</span>
                <span className="display-m uppercase text-bone">{s.name}</span>
              </span>
              <Swap v={s.text} as="p" className="min-h-[52px] text-[15px] leading-[24px] text-soft" />
              <ScaleToFit width={620} height={470}>
                <AppWindow active={i} crumb={SCREENS[i].crumb} className="h-full">
                  <El />
                </AppWindow>
              </ScaleToFit>
            </div>
          );
        })}
      </div>
      <div className="flex items-center justify-between px-4">
        <div className="flex flex-1 gap-1.5" aria-hidden="true">
          {protocol.steps.map((s, i) => (
            <span key={s.n} className={`h-[3px] flex-1 transition-colors ${i <= at ? "bg-neural" : "bg-raised"}`} />
          ))}
        </div>
        <span className="mono-label ml-4 text-muted">Swipe ↔</span>
      </div>
    </div>
  );
}

/** [ 04 ] THE PROTOCOL: pinned product tour, one app screen per step (phones: a swipeable strip). */
export function Protocol() {
  const pinRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: pinRef, offset: ["start start", "end end"] });
  const [active, setActive] = useState(0);
  const [pinned, setPinned] = useState(false);
  const [phone, setPhone] = useState(false);
  const still = usePitch();

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- layout depends on viewport
    setPhone(mq.matches);
    const onChange = () => setPhone(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    // PITCH is printed: all five screens at once instead of the pinned tour
    const mq = window.matchMedia("(min-width: 1024px) and (prefers-reduced-motion: no-preference)");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- layout depends on viewport + motion preference
    setPinned(mq.matches && !still);
    const onChange = () => setPinned(mq.matches && !still);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [still]);

  useMotionValueEvent(scrollYProgress, "change", (p) => {
    setActive(Math.min(4, Math.floor(p * 5)));
  });

  return (
    <Section id="protocol" chapter="protocol" className="pt-20 md:pt-48">
      <Frame className="gap-y-10 md:gap-y-14">
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <SectionCode code={protocol.code} />
        </div>
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <Title id="protocol-title" lines={protocol.title} />
        </div>
        {still && (
          <p className="col-span-4 max-w-[52ch] text-[17px] leading-[28px] text-soft md:col-span-6 md:text-[19px] md:leading-[30px] lg:col-span-6 lg:col-start-7">
            {protocol.lead}
          </p>
        )}
      </Frame>

      <div ref={pinRef} className={pinned ? "relative mt-10 h-[520vh]" : still ? "relative mt-16" : "relative mt-12 pb-12 md:mt-16 md:pb-16"}>
        {phone && !still ? (
          <StepCarousel />
        ) : pinned ? (
          <div className="sticky top-0 flex h-[100svh] items-center">
            <Frame className="w-full items-center">
              <ol className="col-span-4 flex flex-col">
                {protocol.steps.map((s, i) => {
                  const on = i === active;
                  return (
                    <li key={s.n} className="border-t border-rule last:border-b">
                      <button
                        type="button"
                        data-cursor="open"
                        onClick={() => {
                          const el = pinRef.current;
                          if (!el) return;
                          const top = el.getBoundingClientRect().top + window.scrollY;
                          const span = el.offsetHeight - window.innerHeight;
                          window.scrollTo({ top: top + span * ((i + 0.5) / 5), behavior: "smooth" });
                        }}
                        className="flex w-full flex-col gap-3 py-4 text-left"
                        aria-current={on ? "step" : undefined}
                      >
                        <span className="flex items-baseline gap-4">
                          <span className={`mono-label ${on ? "text-pulse" : "text-muted"}`}>{s.n}</span>
                          <span className={`${on ? "display-l text-bone" : "mono-label text-[13px] text-muted"}`}>{s.name}</span>
                        </span>
                        {on && (
                          <m.span
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                          >
                            <Swap v={s.text} as="p" className="max-w-[38ch] text-[15px] leading-[24px] text-soft" />
                          </m.span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ol>
              <div className="col-span-8 flex flex-col gap-3">
                <div className="flex gap-1.5" aria-hidden="true">
                  {protocol.steps.map((s, i) => (
                    <span key={s.n} className={`h-[3px] flex-1 ${i <= active ? "bg-neural" : "bg-raised"}`} />
                  ))}
                </div>
                <div className="h-[min(66vh,600px)]">
                  <Screen index={active} />
                </div>
              </div>
            </Frame>
          </div>
        ) : (
          <Frame className="gap-y-16">
            {protocol.steps.map((s, i) => (
              <div
                key={s.n}
                className={`print-keep col-span-4 flex flex-col gap-5 md:col-span-8 ${
                  still ? "lg:col-span-12 lg:grid lg:grid-cols-12 lg:items-start lg:gap-x-6" : ""
                }`}
              >
                <div className={`flex flex-col gap-5 ${still ? "lg:col-span-4 lg:pt-4" : ""}`}>
                  <span className="flex items-baseline gap-4">
                    <span className="mono-label text-pulse">{s.n}</span>
                    <span className="display-l text-bone">{s.name}</span>
                  </span>
                  <Swap v={s.text} as="p" className="max-w-[48ch] text-[16px] leading-[26px] text-soft" />
                </div>
                <div className={`h-[460px] ${still ? "lg:col-span-8" : ""}`}>
                  <AppWindow active={i} crumb={SCREENS[i].crumb} className="h-full">
                    {(() => {
                      const El = SCREENS[i].el;
                      return <El />;
                    })()}
                  </AppWindow>
                </div>
              </div>
            ))}
          </Frame>
        )}
      </div>
    </Section>
  );
}

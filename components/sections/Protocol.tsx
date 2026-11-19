"use client";

import { m, useMotionValueEvent, useScroll } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { POSTER_PDF, poster, protocol } from "@/content/copy";
import { SHOT_FRAME, Shot, ShotImage } from "@/components/product/Shot";
import { Frame, Section } from "@/components/ui/Section";
import { Title } from "@/components/ui/Title";
import { Button, SectionCode } from "@/components/ui/primitives";
import { Swap } from "@/components/ui/Swap";
import { track } from "@/lib/analytics";
import { useQr } from "@/lib/qr";

type Step = (typeof protocol.steps)[number];
const STEPS = protocol.steps;
const T = protocol.tryIt;
const EASE = [0.76, 0, 0.24, 1] as const;

/** "02 · Record data": the step's number and its name in the prototype's menu */
function StepLabel({ s }: { s: Step }) {
  return (
    <span className="mono-label text-pulse">
      {s.n} · {s.step}
    </span>
  );
}

/** Opens the prototype on this step with sample data. Laptops only: the prototype needs 1024 px. */
function StepLink({ s }: { s: Step }) {
  return (
    <a
      href={`/prototype?demo=${s.demo}&story=rehab`}
      data-cursor="open"
      onClick={() => track("proto_open", { place: "step", step: s.step })}
      className="mono-label hidden items-center gap-2 self-start text-pulse transition-colors hover:text-bone lg:inline-flex print:hidden"
    >
      {T.step} <span aria-hidden="true">→</span>
    </a>
  );
}

/** Phones: the steps as a swipeable strip of cards, each with its screenshot. */
function StepCarousel() {
  const strip = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const onScroll = () => {
    const el = strip.current;
    const card = el?.firstElementChild as HTMLElement | null;
    if (!el || !card) return;
    setAt(Math.min(STEPS.length - 1, Math.round(el.scrollLeft / (card.offsetWidth + 16))));
  };
  return (
    <div className="flex flex-col gap-5">
      <div
        ref={strip}
        onScroll={onScroll}
        // sideways swipes scroll the strip; vertical ones stay with the page's smooth scrolling
        data-lenis-prevent-horizontal
        // relative: absolutely positioned children (screen-reader text) must be clipped by the strip, not widen the page
        className="relative flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        aria-label="The steps, one example"
      >
        {STEPS.map((s) => (
          <div key={s.n} className="flex w-[86%] shrink-0 snap-start flex-col gap-4" aria-roledescription="slide" aria-label={`${s.n} ${s.name}`}>
            <span className="flex flex-col gap-2">
              <StepLabel s={s} />
              <span className="display-m uppercase text-bone">{s.name}</span>
            </span>
            <Swap v={s.text} as="p" className="min-h-[72px] text-[15px] leading-[24px] text-soft" />
            <Shot shot={s.shot} alt={s.alt} sizes="86vw" />
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between px-4">
        <div className="flex flex-1 gap-1.5" aria-hidden="true">
          {STEPS.map((s, i) => (
            <span key={s.n} className={`h-[3px] flex-1 transition-colors ${i <= at ? "bg-neural" : "bg-raised"}`} />
          ))}
        </div>
        <span className="mono-label ml-4 text-muted">Swipe ↔</span>
      </div>
    </div>
  );
}

/** The phone's way to the prototype: copy the link (the address stays visible if copying isn't allowed). */
function CopyLink({ address }: { address: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(new URL("/prototype", window.location.href).toString());
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
      <button
        type="button"
        onClick={copy}
        className="inline-flex h-14 items-center gap-3 border border-rule px-7 font-mono text-[13px] font-medium uppercase tracking-[0.12em] text-bone hover:border-bone active:translate-y-px"
      >
        [ {copied ? T.copied : T.copy} ]
      </button>
      <span className="mono-label break-all text-muted">{address}</span>
      <span role="status" className="sr-only">
        {copied ? T.copied : ""}
      </span>
    </div>
  );
}

/** The A3 poster as a PDF (made by `npm run poster:pdf` into public/): works on any screen. */
function PosterDownload({ place, size = "md" }: { place: string; size?: "md" | "sm" }) {
  return (
    <span className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <Button href={POSTER_PDF} download variant="secondary" size={size} arrow="↓" onClick={() => track("poster_download", { place })}>
        {poster.download}
      </Button>
      <span className="mono-label text-muted">{poster.downloadNote}</span>
    </span>
  );
}

/** Closes the tour: what the prototype is, and the way in (laptops: open it; phones: copy the link), plus the poster. */
function TryIt() {
  const qr = useQr();
  const address = `${qr?.host ?? ""}/prototype`;
  return (
    <div id="try" className="print-keep mt-16 scroll-mt-24 md:mt-24">
      <Frame>
        <div className="col-span-4 flex flex-col gap-6 border border-rule bg-void/60 p-6 md:col-span-8 md:p-10 lg:col-span-12 lg:grid lg:grid-cols-12 lg:items-end lg:gap-x-6">
          <h3 id="try-title" className="display-l text-bone lg:col-span-5">
            {T.title}
          </h3>
          <div className="flex flex-col items-start gap-6 lg:col-span-7">
            <p className="max-w-[56ch] text-[17px] leading-[28px] text-soft md:text-[19px] md:leading-[30px]">{T.text}</p>
            <div className="hidden flex-wrap items-center gap-3 lg:flex print:hidden">
              <Button href="/prototype" arrow="→" onClick={() => track("proto_open", { place: "tour" })}>
                {T.open}
              </Button>
              <PosterDownload place="tour" />
            </div>
            <div className="flex flex-col items-start gap-4 lg:hidden print:hidden">
              <p className="text-[15px] leading-[24px] text-muted">{T.small}</p>
              <CopyLink address={address} />
              {/* the smaller button: the label stays on one line on a phone */}
              <PosterDownload place="tour" size="sm" />
            </div>
            <span className="mono-label hidden text-bone print:block">{address}</span>
          </div>
        </div>
      </Frame>
    </div>
  );
}

/** [ 03 ] THE PROTOCOL: pinned product tour, one prototype screenshot per step (phones: a swipeable strip), then the way in. */
export function Protocol() {
  const pinRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: pinRef, offset: ["start start", "end end"] });
  const [active, setActive] = useState(0);
  const [pinned, setPinned] = useState(false);
  const [phone, setPhone] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- layout depends on viewport
    setPhone(mq.matches);
    const onChange = () => setPhone(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px) and (prefers-reduced-motion: no-preference)");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- layout depends on viewport + motion preference
    setPinned(mq.matches);
    const onChange = () => setPinned(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useMotionValueEvent(scrollYProgress, "change", (p) => {
    setActive(Math.min(STEPS.length - 1, Math.floor(p * STEPS.length)));
  });

  return (
    <Section id="protocol" chapter="protocol" className="pb-20 pt-20 md:pb-32 md:pt-48">
      <Frame className="gap-y-10 md:gap-y-14">
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <SectionCode code={protocol.code} />
        </div>
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <Title id="protocol-title" lines={protocol.title} />
        </div>
        <p className="col-span-4 max-w-[52ch] text-[17px] leading-[28px] text-soft md:col-span-6 md:text-[19px] md:leading-[30px] lg:col-span-6 lg:col-start-7">
          {protocol.lead}
        </p>
      </Frame>

      <div ref={pinRef} className={pinned ? "relative mt-10 h-[420vh]" : "relative mt-12 md:mt-16"}>
        {phone ? (
          <StepCarousel />
        ) : pinned ? (
          <div className="sticky top-0 flex h-[100svh] items-center">
            <Frame className="w-full items-center">
              <ol className="col-span-4 flex flex-col">
                {STEPS.map((s, i) => {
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
                          window.scrollTo({ top: top + span * ((i + 0.5) / STEPS.length), behavior: "smooth" });
                        }}
                        className="flex w-full flex-col gap-3 py-4 text-left"
                        aria-current={on ? "step" : undefined}
                      >
                        {on ? (
                          <span className="flex flex-col gap-2">
                            <StepLabel s={s} />
                            <span className="display-l text-bone">{s.name}</span>
                          </span>
                        ) : (
                          <span className="flex items-baseline gap-4">
                            <span className="mono-label text-muted">{s.n}</span>
                            <span className="mono-label text-[13px] text-muted">{s.name}</span>
                          </span>
                        )}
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
              {/* never taller than the window: the width follows the screenshots' 1440 × 940 shape */}
              <div className="col-span-8 flex w-full max-w-[calc((100svh-210px)*1.532)] flex-col gap-3">
                <div className="flex gap-1.5" aria-hidden="true">
                  {STEPS.map((s, i) => (
                    <span key={s.n} className={`h-[3px] flex-1 ${i <= active ? "bg-neural" : "bg-raised"}`} />
                  ))}
                </div>
                {/* all stacked: the next one wipes in over the last, in both scroll directions */}
                <div className={`${SHOT_FRAME} grid`}>
                  {STEPS.map((s, i) => (
                    <m.div
                      key={s.n}
                      className="col-start-1 row-start-1"
                      aria-hidden={i !== active}
                      initial={false}
                      animate={{ clipPath: i <= active ? "inset(0 0% 0 0)" : "inset(0 100% 0 0)" }}
                      transition={{ duration: 0.45, ease: EASE }}
                    >
                      <ShotImage shot={s.shot} alt={i === active ? s.alt : ""} sizes="(min-width: 1600px) 1016px, 63vw" />
                    </m.div>
                  ))}
                </div>
                <StepLink s={STEPS[active]} />
              </div>
            </Frame>
          </div>
        ) : (
          <Frame className="gap-y-16">
            {STEPS.map((s) => (
              <div
                key={s.n}
                className="print-keep col-span-4 flex flex-col gap-5 md:col-span-8 lg:col-span-12 lg:grid lg:grid-cols-12 lg:items-start lg:gap-x-6"
              >
                <div className="flex flex-col gap-5 lg:col-span-4 lg:pt-4">
                  <span className="flex flex-col gap-2">
                    <StepLabel s={s} />
                    <span className="display-l text-bone">{s.name}</span>
                  </span>
                  <Swap v={s.text} as="p" className="max-w-[48ch] text-[16px] leading-[26px] text-soft" />
                  <StepLink s={s} />
                </div>
                <Shot shot={s.shot} alt={s.alt} sizes="(min-width: 1024px) 63vw, 100vw" className="lg:col-span-8" />
              </div>
            ))}
          </Frame>
        )}
      </div>

      <TryIt />
    </Section>
  );
}

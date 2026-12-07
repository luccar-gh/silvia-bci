"use client";

import { m } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { POSTER_PDF, PROTOTYPE_START, poster, protocol } from "@/content/copy";
import { SHOT_FRAME, Shot, ShotImage } from "@/components/product/Shot";
import { Frame, Section } from "@/components/ui/Section";
import { Title } from "@/components/ui/Title";
import { Button, SectionCode } from "@/components/ui/primitives";
import { Swap } from "@/components/ui/Swap";
import { track } from "@/lib/analytics";
import { useQr } from "@/lib/qr";
import { resolve, useMode } from "@/lib/mode";

type Step = (typeof protocol.steps)[number];
const STEPS = protocol.steps;
/** iteration 4: the tour opens on Connect, not Set up (a form): it shows the idea best */
const OPEN = Math.max(0, STEPS.findIndex((s) => "open" in s && s.open));
const T = protocol.tryIt;
const EASE = [0.76, 0, 0.24, 1] as const;

/** "02 · Record data": the step's number and its name in the prototype's menu (Technical: "Train model") */
function StepLabel({ s }: { s: Step }) {
  const { mode } = useMode();
  return (
    <span className="mono-label text-pulse">
      {s.n} · {resolve(s.step, mode)}
    </span>
  );
}

/** Opens the prototype on this step with sample data. Laptops only: the prototype needs 1024 px. */
function StepLink({ s }: { s: Step }) {
  return (
    <a
      href={`/prototype?demo=${s.demo}&story=rehab`}
      data-cursor="open"
      onClick={() => track("proto_open", { place: "step", step: resolve(s.step, "plain") })}
      className="mono-label hidden items-center gap-2 self-start text-pulse transition-colors hover:text-bone lg:inline-flex print:hidden"
    >
      {T.step} <span aria-hidden="true">→</span>
    </a>
  );
}

/** Phones: the steps as a swipeable strip of cards, each with its screenshot. */
function StepCarousel() {
  const strip = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(OPEN);
  // iteration 4: the strip starts on Connect too; Set up is one swipe back
  useEffect(() => {
    const el = strip.current;
    const card = el?.firstElementChild as HTMLElement | null;
    if (el && card) el.scrollLeft = OPEN * (card.offsetWidth + 16);
  }, []);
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
          <div key={s.n} role="group" className="flex w-[86%] shrink-0 snap-start flex-col gap-4" aria-roledescription="slide" aria-label={`${s.n} ${s.name}`}>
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
      await navigator.clipboard.writeText(new URL(PROTOTYPE_START, window.location.href).toString());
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
        className="inline-flex h-14 items-center gap-3 border border-rule px-7 font-mono text-[14px] font-medium uppercase tracking-[0.12em] text-bone hover:border-bone active:translate-y-px"
      >
        {copied ? T.copied : T.copy}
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
    <div id="try" className="print-keep mt-16 md:mt-24">
      <Frame>
        <div className="col-span-4 flex flex-col gap-6 border border-rule bg-void/60 p-6 md:col-span-8 md:p-10 lg:col-span-12 lg:grid lg:grid-cols-12 lg:items-end lg:gap-x-6">
          <h3 id="try-title" className="display-l text-bone lg:col-span-5">
            {T.title}
          </h3>
          <div className="flex flex-col items-start gap-6 lg:col-span-7">
            <Swap v={T.text} as="p" className="max-w-[56ch] text-[17px] leading-[28px] text-soft md:text-[19px] md:leading-[30px]" />
            <div className="hidden flex-wrap items-center gap-3 lg:flex print:hidden">
              <Button href={PROTOTYPE_START} arrow="→" onClick={() => track("proto_open", { place: "tour" })}>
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

/**
 * 03 · WHAT IT LOOKS LIKE: one prototype screenshot per step (phones: a swipeable strip), then
 * the way in. Iteration 4 (LP-04): no longer pinned over 420vh of scrolling. Steps are tabs:
 * a click shows that step's screen, and the page scrolls on as usual.
 */
export function Protocol() {
  const [active, setActive] = useState(OPEN);
  const [phone, setPhone] = useState(false);
  const { mode } = useMode();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- layout depends on viewport
    setPhone(mq.matches);
    const onChange = () => setPhone(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const onKey = (e: React.KeyboardEvent) => {
    const next = e.key === "ArrowDown" || e.key === "ArrowRight" ? active + 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? active - 1 : null;
    if (next === null) return;
    e.preventDefault();
    const i = (next + STEPS.length) % STEPS.length;
    setActive(i);
    tabs.current[i]?.focus();
  };

  return (
    <Section id="protocol" chapter="protocol" className="py-16 md:py-28">
      <Frame className="gap-y-8 md:gap-y-12">
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <SectionCode code={protocol.code} />
        </div>
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <Title id="protocol-title" lines={protocol.title} />
        </div>
        <p className="col-span-4 max-w-[56ch] text-[17px] leading-[28px] text-soft md:col-span-6 md:text-[19px] md:leading-[30px] lg:col-span-6 lg:col-start-7">
          {resolve(protocol.lead, mode)}
        </p>
      </Frame>

      <div className="relative mt-10 md:mt-14">
        {phone ? (
          <StepCarousel />
        ) : (
          <Frame className="items-start">
            <ol role="tablist" aria-label="The steps, one example" aria-orientation="vertical" onKeyDown={onKey} className="col-span-8 flex flex-col lg:col-span-4">
              {STEPS.map((s, i) => {
                const on = i === active;
                return (
                  <li key={s.n} role="presentation" className="border-t border-rule last:border-b">
                    <button
                      ref={(el) => {
                        tabs.current[i] = el;
                      }}
                      type="button"
                      role="tab"
                      id={`step-tab-${i}`}
                      aria-selected={on}
                      aria-controls="step-panel"
                      tabIndex={on ? 0 : -1}
                      data-cursor="open"
                      onClick={() => setActive(i)}
                      className={`flex w-full flex-col gap-2 py-4 text-left transition-colors ${on ? "" : "hover:text-bone"}`}
                    >
                      <span className="flex items-baseline gap-4">
                        <span className={`mono-label ${on ? "text-pulse" : "text-muted"}`}>{s.n}</span>
                        <span className={`font-display text-[22px] font-bold uppercase leading-none tracking-[-0.02em] ${on ? "text-bone" : "text-muted"}`}>{s.name}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
            <div id="step-panel" role="tabpanel" aria-labelledby={`step-tab-${active}`} className="col-span-8 mt-6 flex w-full flex-col gap-3 lg:mt-0">
              <Swap v={STEPS[active].text} as="p" className="max-w-[60ch] text-[16px] leading-[25px] text-soft" />
              <div className={`${SHOT_FRAME} grid`}>
                {STEPS.map((s, i) => (
                  <m.div
                    key={s.n}
                    className="col-start-1 row-start-1"
                    aria-hidden={i !== active}
                    initial={false}
                    animate={{ opacity: i === active ? 1 : 0 }}
                    transition={{ duration: 0.25, ease: EASE }}
                  >
                    <ShotImage shot={s.shot} alt={i === active ? s.alt : ""} sizes="(min-width: 1600px) 1016px, (min-width: 1024px) 63vw, 100vw" />
                  </m.div>
                ))}
              </div>
              <StepLink s={STEPS[active]} />
            </div>
          </Frame>
        )}
      </div>

      <TryIt />
    </Section>
  );
}

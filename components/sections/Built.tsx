"use client";

import { m } from "motion/react";
import { useLenis } from "lenis/react";
import { Fragment, useRef, useState } from "react";
import { built, type BuildStatus } from "@/content/copy";
import { Frame, Section } from "@/components/ui/Section";
import { Title } from "@/components/ui/Title";
import { Button, SectionCode } from "@/components/ui/primitives";
import { DevelopersPanel } from "@/components/sections/Developers";
import { track } from "@/lib/analytics";
import { useMode } from "@/lib/mode";

const T = built.technical;

/** "In the prototype, simulated" (a filled dot) or "Planned" (an empty one) */
function Status({ s }: { s: BuildStatus }) {
  return (
    <span className="flex shrink-0 items-center gap-1.5 font-mono text-[12px] uppercase tracking-[0.08em] text-muted" title={built.status[s]}>
      <span aria-hidden="true" className={`h-2 w-2 rounded-full ${s === "sim" ? "bg-pulse" : "border border-muted"}`} />
      {s === "sim" ? "Prototype" : "Planned"}
      <span className="sr-only">: {built.status[s]}</span>
    </span>
  );
}

/** the arrow between two columns of the architecture: across on wide screens, down on narrow ones */
function Flow() {
  return (
    <div aria-hidden="true" className="flex items-center justify-center py-1 text-dim lg:px-1 lg:py-0">
      <svg viewBox="0 0 24 24" className="h-5 w-5 rotate-90 lg:rotate-0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 12h15M13 6l6 6-6 6" />
      </svg>
    </div>
  );
}

function Architecture() {
  const cols = T.architecture.columns;
  return (
    <div className="flex flex-col gap-8">
      <div className="grid grid-cols-1 items-stretch lg:grid-cols-[1fr_auto_1.15fr_auto_1fr]">
        {cols.map((c, i) => (
          <Fragment key={c.title}>
            {i > 0 && <Flow />}
            <div className={`flex flex-col border ${i === 1 ? "border-neural/60 bg-neural/[0.05]" : "border-rule"} `}>
              <div className="flex flex-col gap-1 border-b border-rule px-5 py-4">
                <h4 className={`font-display text-[20px] font-bold uppercase leading-none tracking-[-0.02em] ${i === 1 ? "text-pulse" : "text-bone"}`}>{c.title}</h4>
                <span className="text-[14px] text-muted">{c.sub}</span>
              </div>
              <ul className="flex flex-col">
                {c.items.map((it) => (
                  <li key={it.name} className="flex items-start justify-between gap-3 border-b border-rule px-5 py-3 last:border-b-0">
                    <span className="flex min-w-0 flex-col">
                      <span className="text-[15px] font-medium text-bone">{it.name}</span>
                      <span className="text-[14px] leading-[20px] text-muted">{it.text}</span>
                    </span>
                    <Status s={it.status} />
                  </li>
                ))}
              </ul>
            </div>
          </Fragment>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-4">
          <p className="text-[16px] leading-[26px] text-soft">{T.architecture.note}</p>
          <span className="flex flex-col gap-2">
            <Status s="sim" />
            <Status s="planned" />
          </span>
        </div>
        <pre className="overflow-x-auto border border-rule bg-surface/60 p-5 font-mono text-[13px] leading-[21px] text-soft lg:col-span-8">
          <code>{T.architecture.code}</code>
        </pre>
      </div>
    </div>
  );
}

function SignalProcessing() {
  return (
    <div className="flex flex-col gap-8">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-3" aria-label="The processing pipeline, in order">
        {T.signal.pipeline.map((p, i) => (
          <li key={p} className="flex items-center gap-2">
            <span className={`border px-3 py-1.5 font-mono text-[13px] ${i === 0 || i === T.signal.pipeline.length - 1 ? "border-neural/60 text-pulse" : "border-rule text-bone"}`}>{p}</span>
            {i < T.signal.pipeline.length - 1 && (
              <span aria-hidden="true" className="text-dim">
                →
              </span>
            )}
          </li>
        ))}
      </ol>
      <dl className="border-t border-rule">
        {T.signal.specs.map(([k, v]) => (
          <div key={k} className="grid grid-cols-1 gap-1 border-b border-rule py-3 md:grid-cols-[190px_1fr] md:gap-6">
            <dt className="mono-label text-muted">{k}</dt>
            <dd className="max-w-[80ch] text-[15px] leading-[23px] text-soft">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Models() {
  const M = T.models;
  return (
    <div className="flex flex-col gap-10">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-left">
          <thead>
            <tr className="border-b border-rule">
              {["Model", "How it works", "When it fits", "Status"].map((h) => (
                <th key={h} scope="col" className="mono-label py-3 pr-4 font-normal text-muted">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {M.rows.map((r) => (
              <tr key={r.name} className="border-b border-rule align-top">
                <th scope="row" className="py-3 pr-4 text-[15px] font-medium text-bone">
                  {r.name}
                  {r.tag && <span className="ml-2 border border-neural/60 px-1.5 py-0.5 font-mono text-[12px] uppercase text-pulse">{r.tag}</span>}
                </th>
                <td className="py-3 pr-4 text-[15px] leading-[22px] text-soft">{r.how}</td>
                <td className="py-3 pr-4 text-[15px] leading-[22px] text-soft">{r.fits}</td>
                <td className="py-3">
                  <Status s={r.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-col gap-4">
        <span className="mono-label text-bone">What every model reports</span>
        <dl className="border-t border-rule">
          {M.metrics.map(([k, v]) => (
            <div key={k} className="grid grid-cols-1 gap-1 border-b border-rule py-3 md:grid-cols-[190px_1fr] md:gap-6">
              <dt className="mono-label text-muted">{k}</dt>
              <dd className="max-w-[80ch] text-[15px] leading-[23px] text-soft">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="text-[15px] leading-[23px] text-muted">{M.compare}</p>
      </div>
    </div>
  );
}

const PANELS = [Architecture, SignalProcessing, Models, DevelopersPanel];

/** Technical: four tabs, one per layer of detail, so the page shows one at a time */
function TechnicalBuilt() {
  const [tab, setTab] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: React.KeyboardEvent) => {
    const next = e.key === "ArrowRight" ? tab + 1 : e.key === "ArrowLeft" ? tab - 1 : null;
    if (next === null) return;
    e.preventDefault();
    const i = (next + T.tabs.length) % T.tabs.length;
    setTab(i);
    tabs.current[i]?.focus();
  };
  const Panel = PANELS[tab];
  return (
    <>
      <p className="col-span-4 max-w-[64ch] text-[17px] leading-[28px] text-soft md:col-span-8 md:text-[19px] md:leading-[30px] lg:col-span-8">{T.lead}</p>
      <div className="col-span-4 flex flex-col gap-8 md:col-span-8 lg:col-span-12">
        <div role="tablist" aria-label="How it's built" onKeyDown={onKey} className="flex flex-wrap gap-x-6 gap-y-2 border-b border-rule">
          {T.tabs.map((t, i) => (
            <button
              key={t}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`built-tab-${i}`}
              aria-selected={tab === i}
              aria-controls="built-panel"
              tabIndex={tab === i ? 0 : -1}
              data-cursor="open"
              onClick={() => setTab(i)}
              className={`relative pb-3 font-mono text-[14px] uppercase tracking-[0.1em] transition-colors ${tab === i ? "text-bone" : "text-muted hover:text-soft"}`}
            >
              <span className={`mr-2 ${tab === i ? "text-pulse" : "text-dim"}`}>{String(i + 1).padStart(2, "0")}</span>
              {t}
              {tab === i && <span aria-hidden="true" className="absolute inset-x-0 -bottom-px h-0.5 bg-neural" />}
            </button>
          ))}
        </div>
        <m.div key={tab} id="built-panel" role="tabpanel" aria-labelledby={`built-tab-${tab}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
          <Panel />
        </m.div>
      </div>
    </>
  );
}

/** Plain: the three things worth knowing, then the way to the full version */
function PlainBuilt() {
  const { setMode } = useMode();
  const lenis = useLenis();
  const P = built.plain;
  const more = () => {
    setMode("technical");
    track("cta_click", { place: "built", to: "technical" });
    // the sections above get longer in Technical while their words change (about 0.7 s): keep this
    // section's top under the header for that time, so the visitor stays where they are
    const until = performance.now() + 1000;
    const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const keep = () => {
      const el = document.getElementById("how-its-built");
      if (!el) return;
      const off = el.getBoundingClientRect().top - pad;
      if (Math.abs(off) > 1) {
        if (lenis) lenis.scrollTo(el, { offset: -pad, immediate: true });
        else window.scrollBy(0, off);
      }
      if (performance.now() < until) window.requestAnimationFrame(keep);
    };
    window.requestAnimationFrame(keep);
  };
  return (
    <>
      <p className="col-span-4 max-w-[48ch] text-[17px] leading-[28px] text-soft md:col-span-8 md:text-[19px] md:leading-[30px] lg:col-span-6">{P.lead}</p>
      <ul className="col-span-4 grid grid-cols-1 border-t border-rule md:col-span-8 md:grid-cols-3 lg:col-span-12">
        {P.points.map((p, i) => (
          <li key={p.title} className="flex flex-col gap-3 border-b border-rule py-8 md:border-b-0 md:border-r md:px-6 md:first:pl-0 md:last:border-r-0">
            <span className="mono-label text-pulse">{String(i + 1).padStart(2, "0")}</span>
            <h3 className="font-display text-[22px] font-bold uppercase leading-[1.05] tracking-[-0.02em] text-bone">{p.title}</h3>
            <p className="max-w-[34ch] text-[15px] leading-[24px] text-soft">{p.text}</p>
          </li>
        ))}
      </ul>
      <div className="col-span-4 md:col-span-8 lg:col-span-12">
        <Button
          href="#how-its-built"
          onClick={(e) => {
            e.preventDefault();
            more();
          }}
          variant="secondary"
          arrow="↓"
        >
          {P.button}
        </Button>
      </div>
    </>
  );
}

/**
 * 05 · HOW IT'S BUILT (iteration 5, replaces "Developers"). Plain gets the short version; Technical
 * the architecture (plugin-based), the signal processing, the models and their metrics, and the API.
 */
export function Built() {
  const { mode } = useMode();
  return (
    <Section id="how-its-built" chapter="developers" className="py-16 md:py-28">
      <Frame className="gap-y-8 md:gap-y-12">
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <SectionCode code={built.code} />
        </div>
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <Title id="how-its-built-title" lines={built.title} />
        </div>
        {mode === "technical" ? <TechnicalBuilt /> : <PlainBuilt />}
      </Frame>
    </Section>
  );
}

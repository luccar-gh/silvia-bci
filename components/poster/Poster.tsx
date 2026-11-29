"use client";

import { useEffect, useState, type ReactNode } from "react";
import { poster, protocol, useCases, type Copy } from "@/content/copy";
import { ForceMode, resolve } from "@/lib/mode";
import type { Qr } from "@/lib/qr";
import { Shot } from "@/components/product/Shot";
import { Untangle } from "@/components/sections/Problem";
import { Marks } from "@/components/ui/Mark";
import { DustField, ParticleStill } from "./ParticleStill";

/**
 * The A3 poster: the pitch on one A3 portrait sheet (1600 × 2260 px, printed at
 * 297 × 420 mm): the problem, the solution, one example step by step (the core: the
 * prototype's screens, following a patient after a stroke), and who it's for.
 * Fixed pixel layout (no breakpoints, no viewport units) so screen and paper match.
 * Light: .theme-light tokens and ink-blue particle stills (WebGL does not print).
 * The words name the exact signal (EEG, imagined hand movements) and the exact commands.
 */

export const SHEET = { w: 1600, h: 2260 };

const p = (c: Copy) => resolve(c, "plain");

function Code({ children }: { children: string }) {
  return (
    <div className="flex items-center gap-4">
      <span aria-hidden="true" className="h-px w-12 bg-muted/60" />
      <span className="mono-label text-[13px] text-muted">{children}</span>
    </div>
  );
}

/** Section title in the landing's display style, sized in px (no vw on paper). */
function Title({ lines, size = 52, className = "" }: { lines: string[]; size?: number; className?: string }) {
  return (
    <h2
      className={`font-display font-extrabold uppercase text-bone ${className}`}
      style={{ fontSize: size, lineHeight: 0.9, letterSpacing: "-0.045em" }}
    >
      {lines.map((l, i) => (
        <span key={l} className={`block ${i === lines.length - 1 && lines.length > 1 ? "text-dim" : ""}`}>
          {l}
        </span>
      ))}
    </h2>
  );
}

function Rule() {
  return (
    <div aria-hidden="true" className="relative h-px shrink-0 bg-rule">
      {Array.from({ length: 13 }).map((_, i) => (
        <span key={i} className="absolute -top-[4px] h-[9px] w-[9px]" style={{ left: `calc(${(i / 12) * 100}% - 4.5px)` }}>
          <span className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-muted/70" />
          <span className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-muted/70" />
        </span>
      ))}
    </div>
  );
}

/** The sheet: paper-white field, 12-column hairlines, faint dust, a soft blue glow. */
function Sheet({ children }: { children: ReactNode }) {
  return (
    <section className="poster-sheet relative overflow-hidden bg-void" style={{ width: SHEET.w, height: SHEET.h }} aria-label="Silvia, A3 poster">
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 42% 18% at 76% 9%, rgb(37 99 235 / 0.09), transparent 70%), radial-gradient(ellipse 55% 20% at 50% 62%, rgb(37 99 235 / 0.05), transparent 70%)",
        }}
      />
      <DustField width={SHEET.w} height={SHEET.h} seed={5} tone="light" />
      <div aria-hidden="true" className="absolute inset-y-0 left-14 right-14 grid grid-cols-12 gap-x-6">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className={`h-full border-l border-hair ${i === 11 ? "border-r" : ""}`} />
        ))}
      </div>
      <div className="relative flex h-full flex-col px-14">{children}</div>
    </section>
  );
}

function TopBar({ host }: { host: string }) {
  return (
    <div className="flex h-[64px] shrink-0 items-center justify-between border-b border-rule">
      <span className="font-heavy text-[32px] font-black uppercase tracking-[-0.04em] text-bone">
        Silvia<span className="text-neural">.</span>
      </span>
      <div className="flex items-center gap-10">
        <span className="mono-label text-[12px] text-muted">{poster.label}</span>
        <span className="mono-label text-[12px] text-muted">{poster.status}</span>
        <span className="mono-label text-[12px] text-bone">{host}</span>
      </div>
    </div>
  );
}

/** What it is, in one sentence, with the brain beside it and the way to the live page. */
function Hero({ qr }: { qr: Qr }) {
  const title = poster.title;
  return (
    <div className="relative shrink-0 pb-5 pt-6">
      <div className="absolute right-[150px] top-[-10px] z-[1]">
        <ParticleStill shape="brain" count={65536} width={440} height={300} yaw={-0.62} tilt={0.12} fit={0.98} dot={2} tone="light" intensity={0.85} />
      </div>
      <h1 className="relative font-heavy font-black uppercase" style={{ fontSize: 60, lineHeight: 0.86, letterSpacing: "-0.05em" }}>
        {title.map((l, i) => (
          <span key={l} className={`relative block ${i === title.length - 1 ? "z-0 text-dim" : "z-[2] text-bone"}`}>
            {l}
          </span>
        ))}
      </h1>
      <div className="relative z-[2] mt-4 grid grid-cols-[1fr_auto] items-end gap-16">
        <div className="flex max-w-[940px] flex-col gap-2.5">
          <p className="text-[19px] leading-[28px] text-soft">{poster.lead}</p>
          <span className="mono-label text-[13px] text-muted">{poster.agenda}</span>
        </div>
        <div className="flex items-end gap-5">
          <div className="flex flex-col items-end gap-1.5 pb-1">
            <span className="mono-label text-[13px] text-pulse">{poster.qr}</span>
            <span className="mono-label text-[13px] text-bone">{qr.host}</span>
          </div>
          <div className="h-[100px] w-[100px] rounded-sm ring-1 ring-rule">{qr.site}</div>
        </div>
      </div>
    </div>
  );
}

/**
 * 01 the problem → 02 the solution, in one band: each side in words, and the same
 * equipment drawn small, tangled today and connected once with Silvia.
 */
function ProblemSolution() {
  const side = (code: string, f: { title: string; stat: string; text: string }, after: boolean) => (
    <div className="col-span-4 flex flex-col gap-2">
      <Code>{code}</Code>
      <span className="font-display text-[24px] font-bold uppercase leading-[1.02] tracking-[-0.02em] text-bone">{f.title}</span>
      <span className={`mono-label text-[12.5px] ${after ? "text-pulse" : "text-muted"}`}>{f.stat}</span>
      <p className="text-[15px] leading-[22px] text-soft">{f.text}</p>
    </div>
  );
  const diagram = (after: boolean) => (
    <div className={`col-span-2 flex flex-col justify-center gap-2 border-t-2 pt-3 ${after ? "border-neural" : "border-rule"}`}>
      <span className={`mono-label text-[12px] ${after ? "text-pulse" : "text-muted"}`}>{after ? "With Silvia" : "Today"}</span>
      <Untangle fixed={after ? 1 : 0.2} bare />
    </div>
  );
  return (
    <div className="grid shrink-0 grid-cols-12 items-center gap-x-6 py-4">
      {side(poster.codes.problem, poster.problem, false)}
      {diagram(false)}
      {diagram(true)}
      {side(poster.codes.solution, poster.solution, true)}
    </div>
  );
}

/** One step of the example: its number in the story, its name, one line, and its screen. */
function Step({ s, i }: { s: (typeof protocol.steps)[number]; i: number }) {
  return (
    <li className="relative flex flex-col gap-2.5">
      <div className="grid grid-cols-[150px_1fr] items-start gap-4">
        <span className="flex flex-col gap-1">
          <span className="flex items-baseline gap-2.5">
            <span className="font-display text-[26px] font-extrabold leading-none tracking-[-0.045em] text-neural">{String(i + 1).padStart(2, "0")}</span>
            <span className="font-display text-[24px] font-bold uppercase leading-none tracking-[-0.02em] text-bone">{s.name}</span>
          </span>
          <span className="mono-label text-[10.5px] text-muted">{resolve(s.step, "plain")}</span>
        </span>
        {/* two lines for each, so the screens line up */}
        <p className="min-h-[46px] text-[15.5px] leading-[23px] text-soft">{p(s.text)}</p>
      </div>
      <Shot shot={s.shot} alt={s.alt} sizes="1920px" eager theme="light" crop />
    </li>
  );
}

/** 03 one example, step by step: the core of the sheet. Six screens of the prototype, following P-07. */
function LooksLike({ host }: { host: string }) {
  return (
    <div className="flex shrink-0 flex-col gap-3 pb-4 pt-5">
      <Code>{poster.codes.product}</Code>
      <div className="flex items-end justify-between gap-10">
        <Title lines={[poster.product.title]} size={48} />
        <div className="flex max-w-[900px] flex-col gap-1.5 pb-0.5">
          <p className="text-[17px] leading-[25px] text-soft">{poster.product.sub}</p>
          <p className="mono-label text-[13px] text-muted">
            {protocol.tryIt.poster} <span className="text-bone">{host}/prototype</span>
          </p>
        </div>
      </div>
      <ol className="relative mt-1 grid grid-cols-2 gap-x-6 gap-y-4">
        {/* the screens' glow as a gradient: blurred box-shadows print as solid boxes in some PDF viewers */}
        <li
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[-40px] bottom-[-40px] top-[40px]"
          style={{ background: "radial-gradient(ellipse 60% 55% at 50% 50%, rgb(37 99 235 / 0.07), transparent 72%)" }}
        />
        {/* iteration 4: the landing lists Set up too; the poster keeps its six screens */}
        {protocol.steps
          .filter((s) => !("poster" in s && s.poster === false))
          .map((s, i) => (
            <Step key={s.n} s={s} i={i} />
          ))}
      </ol>
    </div>
  );
}

/** 04 who it's for: the four kinds of teams, with the marks of what they'd connect and one example each. */
function Customers() {
  return (
    <div className="relative flex shrink-0 flex-col gap-2.5 pb-4 pt-5">
      <Code>{poster.codes.customers}</Code>
      <div className="flex items-end justify-between gap-10">
        <Title lines={[useCases.title.join(" ")]} size={44} />
        <p className="max-w-[900px] pb-0.5 text-[17px] leading-[26px] text-soft">{poster.customers}</p>
      </div>
      <ol className="relative mt-1 grid grid-cols-4 border-t border-rule">
        {useCases.rows.map((row, i) => (
          <li key={row.n} className={`flex flex-col gap-1.5 py-3.5 ${i ? "border-l border-rule pl-6" : ""} ${i < 3 ? "pr-6" : ""}`}>
            <span className="flex items-center justify-between text-bone">
              <Marks keys={row.marks} className="h-7 w-7" gap="gap-3" />
              <span className="mono-label text-[11.5px] text-muted">{p(row.hook)}</span>
            </span>
            <span className="mt-1 font-display text-[21px] font-bold uppercase leading-[1.02] tracking-[-0.02em] text-bone">{p(row.title)}</span>
            <span className="text-[15px] leading-[22px] text-soft">{p(row.example)}</span>
          </li>
        ))}
      </ol>
      <p className="text-[12px] leading-[17px] text-muted">
        {useCases.rows.find((r) => r.note)?.note} {useCases.footnote}
      </p>
    </div>
  );
}

export function Poster({ qr }: { qr: Qr }) {
  // on screen the sheet is scaled to fit the window; print sets its own zoom (globals.css)
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    const fit = () => setZoom(Math.min(1, (window.innerWidth - 48) / SHEET.w));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  return (
    <ForceMode mode="plain">
      <div className="poster-screen theme-light flex min-h-screen flex-col items-center gap-6 bg-carbon py-6">
        <p className="mono-label text-[11px] text-muted print:hidden">{poster.help}</p>
        <div className="poster-root flex flex-col gap-6" style={{ zoom }}>
          <Sheet>
            <TopBar host={qr.host} />
            <Hero qr={qr} />
            <Rule />
            <ProblemSolution />
            <Rule />
            <LooksLike host={qr.host} />
            <Rule />
            <Customers />
          </Sheet>
        </div>
      </div>
    </ForceMode>
  );
}

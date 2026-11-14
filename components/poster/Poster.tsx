"use client";

import { useEffect, useState, type ReactNode } from "react";
import { hero, manifesto, poster, problem, protocol, useCases, type Copy, type Lines } from "@/content/copy";
import { ForceMode, resolve } from "@/lib/mode";
import type { Qr } from "@/lib/qr";
import { Shot } from "@/components/product/Shot";
import { Untangle } from "@/components/sections/Problem";
import { DustField, ParticleStill } from "./ParticleStill";

/**
 * The A3 poster: the pitch in four ideas on one A3 portrait sheet (1600 × 2260 px,
 * printed at 297 × 420 mm): the problem, the solution, what it looks like, who it's for.
 * Fixed pixel layout (no breakpoints, no viewport units) so screen and paper match.
 * Light: .theme-light tokens and ink-blue particle stills (WebGL does not print).
 * The words are the landing's Plain copy.
 */

export const SHEET = { w: 1600, h: 2260 };

const p = (c: Copy) => resolve(c, "plain");
const L = (l: Lines) => l;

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
    <div className="relative shrink-0 pb-7 pt-8">
      <div className="absolute right-[150px] top-[-6px] z-[1]">
        <ParticleStill shape="brain" count={65536} width={520} height={380} yaw={-0.62} tilt={0.12} fit={0.98} dot={2} tone="light" intensity={0.85} />
      </div>
      <h1 className="relative font-heavy font-black uppercase" style={{ fontSize: 74, lineHeight: 0.86, letterSpacing: "-0.05em" }}>
        {title.map((l, i) => (
          <span key={l} className={`relative block ${i === title.length - 1 ? "z-0 text-dim" : "z-[2] text-bone"}`}>
            {l}
          </span>
        ))}
      </h1>
      <div className="relative z-[2] mt-6 grid grid-cols-[1fr_auto] items-end gap-16">
        <div className="flex max-w-[760px] flex-col gap-3">
          <p className="text-[22px] leading-[32px] text-soft">{p(hero.lead)}</p>
          <span className="mono-label text-[13px] text-muted">{poster.agenda}</span>
        </div>
        <div className="flex items-end gap-5">
          <div className="flex flex-col items-end gap-1.5 pb-1">
            <span className="mono-label text-[13px] text-pulse">{poster.qr}</span>
            <span className="mono-label text-[13px] text-bone">{qr.host}</span>
          </div>
          <div className="h-[120px] w-[120px] rounded-sm ring-1 ring-rule">{qr.site}</div>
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
  const side = (code: string, title: string, f: (typeof problem.frames)["before"], after: boolean) => (
    <div className="col-span-3 flex flex-col gap-3">
      <Code>{code}</Code>
      <span className="font-display text-[28px] font-bold uppercase leading-[1.02] tracking-[-0.02em] text-bone">{title}</span>
      <span className={`mono-label text-[13px] ${after ? "text-pulse" : "text-muted"}`}>{f.stat}</span>
      <p className="text-[16px] leading-[24px] text-soft">{f.text}</p>
    </div>
  );
  const diagram = (after: boolean) => (
    <div className={`col-span-3 flex flex-col justify-center gap-2 border-t-2 pt-3 ${after ? "border-neural" : "border-rule"}`}>
      <span className={`mono-label text-[12px] ${after ? "text-pulse" : "text-muted"}`}>
        {after ? problem.frames.after.label : problem.frames.before.label}
      </span>
      <Untangle fixed={after ? 1 : 0.2} bare />
    </div>
  );
  return (
    <div className="grid shrink-0 grid-cols-12 items-center gap-x-6 pb-7 pt-7">
      {side(poster.codes.problem, problem.title.join(" "), problem.frames.before, false)}
      {diagram(false)}
      {diagram(true)}
      {side(poster.codes.solution, manifesto.title.join(" ").replace(/\*/g, ""), problem.frames.after, true)}
    </div>
  );
}

/** One step: its name, one line, and the work area of its light screenshot. */
function Step({ s, big }: { s: (typeof protocol.steps)[number]; big: boolean }) {
  return (
    <li className={`relative flex flex-col gap-2.5 ${big ? "col-span-6" : "col-span-4"}`}>
      <span className="mono-label text-[12px] text-pulse">
        {s.n} · {s.step}
      </span>
      {big ? (
        // large: the name and its one line side by side
        <div className="flex items-baseline gap-5">
          <span className="shrink-0 font-display text-[34px] font-bold uppercase leading-none tracking-[-0.02em] text-bone">{s.name}</span>
          <span className="text-[18px] leading-[26px] text-soft">{p(s.text)}</span>
        </div>
      ) : (
        <>
          <span className="font-display text-[28px] font-bold uppercase leading-none tracking-[-0.02em] text-bone">{s.name}</span>
          {/* two lines for each, so the three screens line up */}
          <span className="min-h-[48px] text-[16px] leading-[24px] text-soft">{p(s.text)}</span>
        </>
      )}
      <Shot shot={s.shot} alt={s.alt} sizes={big ? "900px" : "600px"} eager theme="light" crop className="mt-1" />
    </li>
  );
}

/** 03 what it looks like: the product, half the sheet. Two steps large, three medium; the prototype's address (it needs a laptop, so no QR code). */
function LooksLike({ host }: { host: string }) {
  const [a, b, ...rest] = protocol.steps;
  return (
    <div className="flex shrink-0 flex-col gap-5 pb-6 pt-6">
      <Code>{poster.codes.product}</Code>
      <div className="flex items-end justify-between gap-10">
        <Title lines={[L(protocol.title).join(" ")]} />
        <div className="flex max-w-[680px] flex-col gap-2 pb-1">
          <p className="text-[19px] leading-[29px] text-soft">{protocol.lead}</p>
          <p className="mono-label text-[13px] text-muted">
            {protocol.tryIt.poster} <span className="text-bone">{host}/prototype</span>
          </p>
        </div>
      </div>
      <ol className="relative grid grid-cols-12 gap-x-6 gap-y-7">
        {/* the screens' glow as a gradient: blurred box-shadows print as solid boxes in some PDF viewers */}
        <li
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[-40px] bottom-[-40px] top-[40px]"
          style={{ background: "radial-gradient(ellipse 60% 55% at 50% 50%, rgb(37 99 235 / 0.07), transparent 72%)" }}
        />
        <Step s={a} big />
        <Step s={b} big />
        {rest.map((s) => (
          <Step key={s.n} s={s} big={false} />
        ))}
      </ol>
    </div>
  );
}

/** 04 who it's for: the four kinds of teams. */
function Customers() {
  return (
    <div className="relative flex shrink-0 flex-col gap-4 pb-6 pt-7">
      <div className="absolute right-[-30px] top-[-14px]">
        <ParticleStill shape="neuron" width={460} height={180} yaw={0.4} tilt={0.2} fit={0.95} dot={2} tone="light" intensity={0.95} />
      </div>
      <Code>{poster.codes.customers}</Code>
      <Title lines={[L(useCases.title).join(" ")]} className="relative" />
      <ol className="relative grid grid-cols-4 border-t border-rule">
        {useCases.rows.map((row, i) => (
          <li key={row.n} className={`flex flex-col gap-2 py-4 ${i ? "border-l border-rule pl-6" : "pr-6"} ${i && i < 3 ? "pr-6" : ""}`}>
            <span className="font-display text-[38px] font-extrabold leading-none tracking-[-0.045em] text-neural">{row.n}</span>
            <span className="font-display text-[26px] font-bold uppercase leading-[1] tracking-[-0.02em] text-bone">{p(row.title)}</span>
            <span className="text-[16px] leading-[24px] text-soft">{p(row.hook)}</span>
          </li>
        ))}
      </ol>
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

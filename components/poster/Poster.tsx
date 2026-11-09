"use client";

import { useEffect, useState, type ReactNode } from "react";
import { hero, manifesto, poster, problem, protocol, useCases, type Copy, type Lines } from "@/content/copy";
import { ForceMode, resolve, resolveLines } from "@/lib/mode";
import type { Qr } from "@/lib/qr";
import { AppWindow } from "@/components/product/AppWindow";
import { SCREENS } from "@/components/product/Screens";
import { FrameHeading, Untangle } from "@/components/sections/Problem";
import { DustField, ParticleStill } from "./ParticleStill";

/**
 * The A3 poster: the PITCH in four ideas on one A3 portrait sheet (1600 × 2260 px,
 * printed at 297 × 420 mm): the problem, the solution, what it looks like, who it's for.
 * Fixed pixel layout (no breakpoints, no viewport units) so screen and paper match.
 * PITCH is light: .theme-light tokens and ink-blue particle stills (WebGL does not print).
 */

export const SHEET = { w: 1600, h: 2260 };

const p = (c: Copy) => resolve(c, "pitch");
const L = (l: Lines) => resolveLines(l, "pitch");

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

/** What it is, in one sentence, with the brain behind it and the way to the live page. */
function Hero({ qr }: { qr: Qr }) {
  const title = hero.pitch.posterTitle;
  return (
    <div className="relative shrink-0 pb-8 pt-9">
      <div className="absolute right-[-80px] top-[-10px] z-[1]">
        <ParticleStill shape="brain" count={65536} width={760} height={560} yaw={-0.62} tilt={0.12} fit={0.98} dot={2} tone="light" intensity={0.85} />
      </div>
      <h1 className="relative font-heavy font-black uppercase" style={{ fontSize: 106, lineHeight: 0.86, letterSpacing: "-0.05em" }}>
        {title.map((l, i) => (
          <span key={l} className={`relative block ${i === title.length - 1 ? "z-0 text-dim" : "z-[2] text-bone"}`}>
            {l}
          </span>
        ))}
      </h1>
      <div className="relative z-[2] mt-7 grid grid-cols-[1fr_auto] items-end gap-16">
        <div className="flex max-w-[700px] flex-col gap-4">
          <p className="text-[24px] leading-[35px] text-soft">{p(hero.lead)}</p>
          <span className="mono-label text-[13px] text-muted">{p(hero.ticker)}</span>
        </div>
        <div className="flex items-end gap-5">
          <div className="flex flex-col items-end gap-1.5 pb-1">
            <span className="mono-label text-[13px] text-pulse">{hero.pitch.qr}</span>
            <span className="mono-label text-[13px] text-bone">{qr.host}</span>
          </div>
          <div className="h-[132px] w-[132px] rounded-sm ring-1 ring-rule">{qr.site}</div>
        </div>
      </div>
    </div>
  );
}

/** 01 the problem | 02 the solution: the same equipment, before and after Silvia. */
function ProblemSolution() {
  const col = (code: Copy, title: string[], text: Copy, side: "before" | "after") => (
    <div className="flex flex-col gap-5">
      <Code>{p(code)}</Code>
      <Title lines={title} />
      <p className="min-h-[84px] text-[18px] leading-[28px] text-soft">{p(text)}</p>
      <div className={`flex flex-col gap-5 border-t pt-5 ${side === "after" ? "border-neural" : "border-rule"}`}>
        <FrameHeading side={side} size="lg" />
        <div className="px-[16%] pt-2">
          <Untangle fixed={side === "after" ? 1 : 0.2} />
        </div>
      </div>
    </div>
  );
  return (
    <div className="grid shrink-0 grid-cols-2 gap-x-14 pb-8 pt-8">
      {col(problem.code, problem.posterTitle, problem.lead, "before")}
      {col(manifesto.code, L(manifesto.title), manifesto.body, "after")}
    </div>
  );
}

/** 03 what it looks like: the five app screens, drawn at 40%. */
function LooksLike() {
  const W = 700;
  const H = 520;
  const zoom = 0.4;
  return (
    <div className="flex shrink-0 flex-col gap-6 pb-8 pt-8">
      <Code>{p(protocol.code)}</Code>
      <div className="flex items-end justify-between gap-10">
        <Title lines={L(protocol.title)} />
        <p className="max-w-[560px] pb-1 text-[19px] leading-[30px] text-soft">{protocol.lead}</p>
      </div>
      <ol className="relative grid grid-cols-5 gap-x-5">
        {/* the screens' glow as a gradient: blurred box-shadows print as solid boxes in some PDF viewers */}
        <li
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[-40px] bottom-[-40px] top-[60px]"
          style={{ background: "radial-gradient(ellipse 55% 60% at 50% 65%, rgb(37 99 235 / 0.07), transparent 72%)" }}
        />
        {protocol.steps.map((s, i) => {
          const S = SCREENS[i];
          const El = S.el;
          return (
            <li key={s.n} className="relative flex flex-col gap-3">
              <span className="flex items-baseline gap-2.5">
                <span className="mono-label text-[12px] text-pulse">{s.n}</span>
                <span className="font-display text-[26px] font-bold uppercase leading-none tracking-[-0.02em] text-bone">{s.name}</span>
              </span>
              <span className="min-h-[46px] text-[15px] leading-[23px] text-soft">{p(s.text)}</span>
              <div style={{ width: W * zoom, height: H * zoom }}>
                <div style={{ width: W, height: H, zoom }}>
                  <AppWindow active={i} crumb={S.crumb} className="h-full">
                    <El />
                  </AppWindow>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** 04 who it's for: the four kinds of teams. */
function Customers() {
  return (
    <div className="relative flex shrink-0 flex-col gap-6 pb-8 pt-8">
      <div className="absolute right-[-40px] top-[-10px]">
        <ParticleStill shape="neuron" width={560} height={220} yaw={0.4} tilt={0.2} fit={0.95} dot={2} tone="light" intensity={0.95} />
      </div>
      <Code>{p(useCases.code)}</Code>
      <Title lines={L(useCases.title)} className="relative" />
      <ol className="relative grid grid-cols-4 border-t border-rule">
        {useCases.rows.map((row, i) => (
          <li key={row.n} className={`flex flex-col gap-2.5 py-5 ${i ? "border-l border-rule pl-6" : "pr-6"} ${i && i < 3 ? "pr-6" : ""}`}>
            <span className="font-display text-[46px] font-extrabold leading-none tracking-[-0.045em] text-neural">{row.n}</span>
            <span className="font-display text-[28px] font-bold uppercase leading-[1] tracking-[-0.02em] text-bone">{p(row.title)}</span>
            <span className="text-[17px] leading-[26px] text-soft">{p(row.hook)}</span>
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
    <ForceMode mode="pitch">
      <div className="poster-screen theme-light flex min-h-screen flex-col items-center gap-6 bg-carbon py-6">
        <p className="mono-label text-[11px] text-muted print:hidden">{poster.help}</p>
        <div className="poster-root flex flex-col gap-6" style={{ zoom }}>
          <Sheet>
            <TopBar host={qr.host} />
            <Hero qr={qr} />
            <Rule />
            <ProblemSolution />
            <Rule />
            <LooksLike />
            <Rule />
            <Customers />
          </Sheet>
        </div>
      </div>
    </ForceMode>
  );
}

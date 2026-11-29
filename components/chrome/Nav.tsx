"use client";

import { AnimatePresence, m } from "motion/react";
import { useEffect, useState } from "react";
import { POSTER_PDF, PROTOTYPE_START, nav } from "@/content/copy";
import { track } from "@/lib/analytics";
import { resolve, useMode } from "@/lib/mode";
import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/primitives";
import { ModeSwitch } from "./ModeSwitch";
import { MotionToggle, ThemeToggle } from "./ThemeToggle";

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-heavy font-black uppercase tracking-[-0.04em] text-bone ${className}`}>
      Silvia<span className="text-neural">.</span>
    </span>
  );
}

/** an arrow into a tray: the poster download, where there's only room for an icon */
function DownloadIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19h14" />
    </svg>
  );
}

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { mode } = useMode();
  const links = nav.links;
  // iteration 4: the section on screen (the one crossing the middle of the window) is highlighted;
  // the footer counts as the last section
  const chapter = useStore((s) => s.chapter);
  const active = links.find((l) => l.chapter === (chapter === "footer" ? "cta" : chapter))?.href;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 80);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    document.documentElement.style.overflow = "hidden";
    document.querySelector<HTMLElement>("#mobile-menu a")?.focus();
    const close = () => setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    // the menu panel is for phones and tablets: it closes once the links fit in the bar (1024 px)
    const wide = window.matchMedia("(min-width: 1024px)");
    const onWide = () => wide.matches && close();
    window.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      document.documentElement.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
    };
  }, [open]);

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color] duration-300 print:absolute print:border-transparent print:bg-transparent ${
          scrolled ? "border-b border-rule bg-void/70 backdrop-blur-md" : "border-b border-transparent"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-3 px-4 md:gap-6 md:px-8">
          <a href="#top" data-cursor="open" aria-label="Silvia, back to top" className="text-[22px] leading-none">
            <Wordmark />
          </a>
          <div className="hidden items-center gap-2 md:flex xl:gap-3 print:hidden">
            {/* the short "Plain | Tech" labels below 1536 px, so the bar fits */}
            <span className="flex 2xl:hidden">
              <ModeSwitch compact />
            </span>
            <span className="hidden 2xl:flex">
              <ModeSwitch />
            </span>
            {/* NAV-03 / G-08: the display controls together, theme and motion */}
            <ThemeToggle />
            <MotionToggle />
            {/* the poster: a labelled button on wide screens (1536 px and up); below that the bar only has room for an icon */}
            <span className="hidden 2xl:flex">
              <Button
                href={POSTER_PDF}
                download
                size="sm"
                variant="secondary"
                arrow="↓"
                title={nav.posterHint}
                onClick={() => track("poster_download", { place: "nav" })}
              >
                {nav.poster}
              </Button>
            </span>
            <a
              href={POSTER_PDF}
              download
              aria-label={nav.posterHint}
              title={nav.posterHint}
              data-cursor="open"
              onClick={() => track("poster_download", { place: "nav" })}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center border border-rule bg-void/60 text-muted transition-colors hover:text-bone 2xl:hidden"
            >
              <DownloadIcon />
            </a>
            {/* the main call to action: the prototype; below 1024 px (where it can't be used) the "Try the prototype" block */}
            {/* 1024–1279 px: a shorter label, so the bar fits on one row */}
            <span className="hidden xl:flex">
              <Button href={PROTOTYPE_START} size="sm" arrow="→" onClick={() => track("proto_open", { place: "nav" })}>
                {nav.cta}
              </Button>
            </span>
            <span className="hidden lg:flex xl:hidden">
              <Button href={PROTOTYPE_START} size="sm" arrow="→" aria-label={nav.cta} onClick={() => track("proto_open", { place: "nav" })}>
                Prototype
              </Button>
            </span>
            <span className="flex lg:hidden">
              <Button href="#try" size="sm" arrow="↓" onClick={() => track("cta_click", { place: "nav", to: "try" })}>
                {nav.cta}
              </Button>
            </span>
            {/* tablets (768–1023 px): the section links live in the menu */}
            <button
              type="button"
              className="mono-label h-10 shrink-0 whitespace-nowrap border border-rule px-3 text-bone lg:hidden"
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((o) => !o)}
            >
              {open ? "Close" : "Menu"}
            </button>
          </div>
          <div className="flex items-center gap-2 md:hidden print:hidden">
            <ModeSwitch compact className="h-10" />
            <ThemeToggle />
            <button
              type="button"
              className="mono-label h-10 shrink-0 whitespace-nowrap border border-rule px-3 text-bone"
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((o) => !o)}
            >
              {open ? "Close" : "Menu"}
            </button>
          </div>
        </div>
        {/*
          Iteration 4: the 8 sections, in page order, on their own row (1024 px and up): they don't fit
          beside the wording switch, the display buttons and the prototype button. Phones and tablets
          have them in the menu.
        */}
        <nav aria-label="Sections" className="hidden border-t border-rule lg:block print:hidden">
          {/* 1024–1279 px: tighter letters and gaps; the numbers show from 1360 px, where there's room */}
          <ol className="mx-auto flex h-10 max-w-[1600px] items-stretch justify-between gap-3 px-8 xl:gap-4">
            {links.map((l) => {
              const on = l.href === active;
              return (
                <li key={l.href} className="flex">
                  <a
                    href={l.href}
                    data-cursor="open"
                    aria-current={on ? "location" : undefined}
                    className={`mono-label relative flex items-center gap-2 whitespace-nowrap tracking-[0.02em] transition-colors xl:tracking-[0.12em] ${on ? "text-bone" : "text-muted hover:text-bone"}`}
                  >
                    <span className={`hidden min-[1360px]:inline ${on ? "text-pulse" : "text-dim"}`}>{l.n}</span>
                    {resolve(l.label, mode)}
                    <span aria-hidden="true" className={`absolute inset-x-0 bottom-0 h-0.5 bg-neural transition-opacity ${on ? "opacity-100" : "opacity-0"}`} />
                  </a>
                </li>
              );
            })}
          </ol>
        </nav>
      </header>

      <AnimatePresence>
        {open && (
          <m.div
            id="mobile-menu"
            className="fixed inset-0 z-[45] flex flex-col justify-between gap-8 overflow-y-auto bg-void px-4 pb-8 pt-24 lg:hidden"
            initial={{ clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: "inset(0 0 0% 0)" }}
            exit={{ clipPath: "inset(0 0 100% 0)" }}
            transition={{ duration: 0.5, ease: [0.76, 0, 0.24, 1] }}
          >
            <ul className="flex flex-col gap-2">
              {links.map((l) => (
                <li key={l.href} className="border-b border-rule pb-2">
                  <a
                    href={l.href}
                    onClick={() => setOpen(false)}
                    aria-current={l.href === active ? "location" : undefined}
                    className={`display-m flex items-baseline gap-3 ${l.href === active ? "text-neural" : "text-bone"}`}
                  >
                    <span className="mono-label text-muted">{l.n}</span>
                    {resolve(l.label, mode)}
                  </a>
                </li>
              ))}
            </ul>
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <ModeSwitch />
                <MotionToggle />
                <span className="mono-label text-muted">Reduce motion</span>
              </div>
              <Button
                href={POSTER_PDF}
                download
                variant="secondary"
                arrow="↓"
                onClick={() => {
                  setOpen(false);
                  track("poster_download", { place: "menu" });
                }}
              >
                {nav.poster}
              </Button>
              {/* phones can't use the prototype: the main button goes to the "Try the prototype" block (copy the link) */}
              <Button
                href="#try"
                arrow="↓"
                onClick={() => {
                  setOpen(false);
                  track("cta_click", { place: "menu", to: "try" });
                }}
              >
                {nav.cta}
              </Button>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </>
  );
}

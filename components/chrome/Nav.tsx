"use client";

import { AnimatePresence, m } from "motion/react";
import { useEffect, useState } from "react";
import { nav } from "@/content/copy";
import { track } from "@/lib/analytics";
import { useMode } from "@/lib/mode";
import { Button } from "@/components/ui/primitives";
import { ModeSwitch } from "./ModeSwitch";

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-heavy font-black uppercase tracking-[-0.04em] text-bone ${className}`}>
      Silvia<span className="text-neural">.</span>
    </span>
  );
}

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const links = useMode().mode === "pitch" ? nav.pitchLinks : nav.links;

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
    const wide = window.matchMedia("(min-width: 768px)");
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
          <nav aria-label="Primary" className="hidden lg:block print:hidden">
            <ul className="flex items-center gap-8">
              {links.map((l) => (
                <li key={l.href}>
                  <a href={l.href} data-cursor="open" className="mono-label text-muted transition-colors hover:text-bone">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="hidden items-center gap-3 md:flex print:hidden">
            <ModeSwitch />
            <Button href="#open-channel" size="sm" onClick={() => track("cta_click", { place: "nav" })}>
              {nav.cta}
            </Button>
          </div>
          <div className="flex items-center gap-2 md:hidden print:hidden">
            <ModeSwitch compact className="h-10" />
            <button
              type="button"
              className="mono-label h-10 shrink-0 whitespace-nowrap border border-rule px-3 text-bone"
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((o) => !o)}
            >
              [ {open ? "Close" : "Menu"} ]
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <m.div
            id="mobile-menu"
            className="fixed inset-0 z-[45] flex flex-col justify-between bg-void px-4 pb-8 pt-24 md:hidden"
            initial={{ clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: "inset(0 0 0% 0)" }}
            exit={{ clipPath: "inset(0 0 100% 0)" }}
            transition={{ duration: 0.5, ease: [0.76, 0, 0.24, 1] }}
          >
            <ul className="flex flex-col gap-2">
              {links.map((l, i) => (
                <li key={l.href} className="border-b border-rule pb-2">
                  <a href={l.href} onClick={() => setOpen(false)} className="display-l flex items-baseline gap-3 text-bone">
                    <span className="mono-label text-muted">0{i + 1}</span>
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
            <div className="flex flex-col gap-4">
              <ModeSwitch className="self-start" />
              <Button
                href="#open-channel"
                onClick={() => {
                  setOpen(false);
                  track("cta_click", { place: "menu" });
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

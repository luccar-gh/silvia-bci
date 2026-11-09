"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { Copy, Lines } from "@/content/copy";
import { track } from "@/lib/analytics";

/**
 * PLAIN: for everyone (default). TECHNICAL: for engineers.
 * PITCH: a 3-minute presentation of the project, made to be printed. It reorders
 * the page (components/Story.tsx) and renders it static: everything open, no reveals.
 */
export type Mode = "plain" | "technical" | "pitch";

export const MODES: Mode[] = ["plain", "technical", "pitch"];
const isMode = (v: unknown): v is Mode => MODES.includes(v as Mode);

const ModeContext = createContext<{ mode: Mode; setMode: (m: Mode) => void }>({
  mode: "plain",
  setMode: () => {},
});

const KEY = "silvia-mode";

/** The section under the middle of the viewport, so a reorder can keep it where it was. */
let anchor: { id: string; top: number } | null = null;

function captureAnchor() {
  anchor = null;
  const mid = window.innerHeight / 2;
  for (const el of document.querySelectorAll<HTMLElement>("main > section[id], main > footer")) {
    const r = el.getBoundingClientRect();
    if (r.top <= mid && r.bottom > mid) {
      anchor = { id: el.id || "footer", top: r.top };
      return;
    }
  }
}

/** Where the window must scroll so the anchored section sits where it was before the reorder. */
export function anchorScrollTarget(): number | null {
  if (!anchor) return null;
  const el = anchor.id === "footer" ? document.querySelector("footer") : document.getElementById(anchor.id);
  const top = anchor.top;
  anchor = null;
  if (!el) return null;
  return window.scrollY + el.getBoundingClientRect().top - top;
}

export function ModeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<Mode>("plain");

  // URL param wins, then the remembered choice. Storage may be unavailable.
  useEffect(() => {
    let initial: Mode | null = null;
    const param = new URLSearchParams(window.location.search).get("mode");
    if (isMode(param)) initial = param;
    if (!initial) {
      try {
        const saved = window.localStorage.getItem(KEY);
        if (isMode(saved)) initial = saved;
      } catch {}
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate from URL/storage after SSR
    if (initial) setModeState(initial);
  }, []);

  const current = useRef(mode);
  useEffect(() => {
    current.current = mode;
    // the light PITCH theme, print styles and the animation switch-off key off this (globals.css)
    document.documentElement.dataset.mode = mode;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", mode === "pitch" ? "#ffffff" : "#000000");
  }, [mode]);

  const setMode = useCallback((m: Mode) => {
    // entering or leaving PITCH reorders the page: remember what the visitor was looking at
    if ((current.current === "pitch") !== (m === "pitch")) captureAnchor();
    setModeState(m);
    track("mode_toggle", { mode: m });
    try {
      window.localStorage.setItem(KEY, m);
    } catch {}
  }, []);

  return <ModeContext.Provider value={{ mode, setMode }}>{children}</ModeContext.Provider>;
}

export const useMode = () => useContext(ModeContext);

/** Renders a subtree in a fixed mode without touching the visitor's choice (the A3 poster is always PITCH). */
export function ForceMode({ mode, children }: { mode: Mode; children: ReactNode }) {
  return <ModeContext.Provider value={{ mode, setMode: () => {} }}>{children}</ModeContext.Provider>;
}

/** PITCH renders static: open, revealed, still. */
export const usePitch = () => useContext(ModeContext).mode === "pitch";

/** A mode's string; modes without their own version fall back to PLAIN. */
export function resolve(copy: Copy, mode: Mode) {
  return typeof copy === "string" ? copy : (copy[mode] ?? copy.plain);
}

/** A title's lines for this mode (only PITCH has its own titles). */
export function resolveLines(lines: Lines, mode: Mode) {
  return Array.isArray(lines) ? lines : mode === "pitch" ? lines.pitch : lines.plain;
}

"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { Copy } from "@/content/copy";
import { track } from "@/lib/analytics";

/**
 * PLAIN: for everyone (the default), literal and without jargon.
 * TECHNICAL: for developers. Strings without a technical version fall back to PLAIN.
 */
export type Mode = "plain" | "technical";

export const MODES: Mode[] = ["plain", "technical"];
// old links and remembered choices may still say "pitch": they open PLAIN
const isMode = (v: unknown): v is Mode => MODES.includes(v as Mode);

const ModeContext = createContext<{ mode: Mode; setMode: (m: Mode) => void }>({
  mode: "plain",
  setMode: () => {},
});

const KEY = "silvia-mode";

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

  useEffect(() => {
    document.documentElement.dataset.mode = mode;
  }, [mode]);

  const setMode = useCallback((m: Mode) => {
    setModeState(m);
    track("mode_toggle", { mode: m });
    try {
      window.localStorage.setItem(KEY, m);
    } catch {}
  }, []);

  return <ModeContext.Provider value={{ mode, setMode }}>{children}</ModeContext.Provider>;
}

export const useMode = () => useContext(ModeContext);

/** Renders a subtree in a fixed mode without touching the visitor's choice (the A3 poster is always PLAIN; since iteration 4 the prototype shares the site's choice). */
export function ForceMode({ mode, children }: { mode: Mode; children: ReactNode }) {
  return <ModeContext.Provider value={{ mode, setMode: () => {} }}>{children}</ModeContext.Provider>;
}

/** A mode's string; TECHNICAL without its own version falls back to PLAIN. */
export function resolve(copy: Copy, mode: Mode) {
  return typeof copy === "string" ? copy : (copy[mode] ?? copy.plain);
}

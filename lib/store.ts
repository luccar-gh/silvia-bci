"use client";

import { useSyncExternalStore } from "react";

export type Chapter =
  | "hero"
  | "manifesto"
  | "signal"
  | "problem"
  | "protocol"
  | "amplifiers"
  | "compat"
  | "developers"
  | "usecases"
  | "principles"
  | "faq"
  | "cta"
  | "footer";

type State = {
  chapter: Chapter;
  /** 0 chaos · 1 flatline · 2 bus (The Problem) */
  problemPhase: 0 | 1 | 2;
  /** −1 physical world · 0 none · 1 digital world (Amplifiers) */
  splitFocus: number;
  /** preloader finished; the Cortex may assemble */
  assembled: boolean;
  /** the visitor has disturbed the brain at least once */
  disturbed: boolean;
  /** calm setting (iteration 3): shapes only in the key moments (hero, signal, sign-up); the rest gets faint dust */
  quiet: boolean;
};

const state: State = {
  chapter: "hero",
  problemPhase: 0,
  splitFocus: 0,
  assembled: false,
  disturbed: false,
  quiet: true,
};

const listeners = new Set<() => void>();
let snapshot = { ...state };

export const store = {
  get: () => state,
  set(partial: Partial<State>) {
    let changed = false;
    for (const key of Object.keys(partial) as (keyof State)[]) {
      if (state[key] !== partial[key]) {
        (state as Record<string, unknown>)[key] = partial[key];
        changed = true;
      }
    }
    if (!changed) return;
    snapshot = { ...state };
    listeners.forEach((l) => l());
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

export function useStore<T>(selector: (s: State) => T): T {
  return useSyncExternalStore(
    store.subscribe,
    () => selector(snapshot),
    () => selector(snapshot),
  );
}

/** Neural pulses requested by the UI (keystrokes, accordion opens, form success). */
export const pulses = {
  queue: 0,
  fire(n = 1) {
    pulses.queue = Math.min(pulses.queue + n, 8);
  },
};

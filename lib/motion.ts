"use client";

import { useSyncExternalStore } from "react";
import { track } from "@/lib/analytics";
import { MOTION_KEY as KEY } from "@/lib/theme-script";

/**
 * G-08 (iteration 4): reduced motion, for the landing and the prototype alike. Animations are on
 * by default (the team's choice, 2026-11-28); the "Reduce motion" switch next to the theme switch
 * turns them off. The choice lives on <html data-motion> ("reduce" or "full") and in localStorage,
 * applied before the first paint (lib/theme-script.ts). With it on, nothing animates continuously:
 * particles, signal traces and 3D models hold still.
 */

/** read once, anywhere in the browser (canvas loops, effects) */
export function isReduced(): boolean {
  if (typeof window === "undefined") return false;
  return document.documentElement.dataset.motion === "reduce";
}

function subscribe(onChange: () => void) {
  const mo = new MutationObserver(onChange);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    document.documentElement.dataset.motion = e.newValue === "reduce" ? "reduce" : "full";
  };
  window.addEventListener("storage", onStorage);
  return () => {
    mo.disconnect();
    window.removeEventListener("storage", onStorage);
  };
}

/** true when motion is reduced; the server (and the first client render) says false */
export function useReduced(): boolean {
  return useSyncExternalStore(subscribe, isReduced, () => false);
}

export function setReduced(reduce: boolean) {
  document.documentElement.dataset.motion = reduce ? "reduce" : "full";
  track("motion_toggle", { reduce });
  try {
    localStorage.setItem(KEY, reduce ? "reduce" : "full");
  } catch {}
}

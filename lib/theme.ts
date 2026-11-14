"use client";

import { useSyncExternalStore } from "react";
import { track } from "@/lib/analytics";
import { THEME_KEY as KEY } from "@/lib/theme-script";

/**
 * Dark (the default) or light, for the landing and the prototype alike.
 * The choice lives on <html data-theme="light"> and in localStorage; the root
 * layout applies it before the first paint (lib/theme-script.ts), so a light
 * visitor never sees a dark flash. Colours follow from the tokens in globals.css.
 */
export type Theme = "dark" | "light";

const COLOR = { dark: "#000000", light: "#ffffff" } as const;

const read = (): Theme => (document.documentElement.dataset.theme === "light" ? "light" : "dark");

function subscribe(onChange: () => void) {
  const mo = new MutationObserver(onChange);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  // another tab changed it
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    apply(e.newValue === "light" ? "light" : "dark");
  };
  window.addEventListener("storage", onStorage);
  return () => {
    mo.disconnect();
    window.removeEventListener("storage", onStorage);
  };
}

function apply(theme: Theme) {
  if (theme === "light") document.documentElement.dataset.theme = "light";
  else delete document.documentElement.dataset.theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", COLOR[theme]);
}

/** The current theme; the server always renders dark, then the client catches up. */
export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, read, () => "dark");
}

export function setTheme(theme: Theme) {
  apply(theme);
  track("theme_toggle", { theme });
  try {
    localStorage.setItem(KEY, theme);
  } catch {}
}

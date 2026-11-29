"use client";

import { useEffect } from "react";
import { store } from "@/lib/store";

/**
 * Iteration 4 (G-06) removed the "acquiring signal" preloader: it delayed the page and carried
 * no information. What's left only tells the page it may show itself at once.
 */
export function Preloader() {
  useEffect(() => {
    store.set({ assembled: true });
  }, []);
  return null;
}

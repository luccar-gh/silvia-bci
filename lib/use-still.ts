"use client";

import { useReduced } from "@/lib/motion";

/**
 * True when motion is reduced (the system setting or the page's own switch, lib/motion.ts).
 * The server and the first client render say false, so there is no hydration mismatch.
 */
export function useStill() {
  return useReduced();
}

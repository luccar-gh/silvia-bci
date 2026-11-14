"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

/**
 * True when the visitor prefers reduced motion, but only after mount,
 * so the first client render matches the server HTML (no hydration mismatch).
 */
export function useStill() {
  const reduce = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- flip after hydration on purpose
    setMounted(true);
  }, []);
  return mounted && !!reduce;
}

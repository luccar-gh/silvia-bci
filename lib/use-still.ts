"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { usePitch } from "@/lib/mode";

/**
 * True when the visitor prefers reduced motion, or in PITCH (made to be printed)
 * — but only after mount, so the first client render matches the server HTML
 * (no hydration mismatch).
 */
export function useStill() {
  const reduce = useReducedMotion();
  const pitch = usePitch();
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- flip after hydration on purpose
    setMounted(true);
  }, []);
  return mounted && (!!reduce || pitch);
}

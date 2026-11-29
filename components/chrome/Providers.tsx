"use client";

import { LazyMotion, MotionConfig } from "motion/react";
import { ReactLenis } from "lenis/react";
import type { ReactNode } from "react";
import { ModeProvider } from "@/lib/mode";
import { useReduced } from "@/lib/motion";
import { useEffect } from "react";
import { startPointer } from "@/lib/pointer";

const loadFeatures = () => import("@/lib/motion-features").then((m) => m.default);

export function Providers({ children }: { children: ReactNode }) {
  // G-08: the system setting or the page's own "Reduce motion" switch
  const reduced = useReduced();

  useEffect(() => {
    startPointer();
  }, []);

  return (
    <ModeProvider>
      <LazyMotion features={loadFeatures} strict>
        <MotionConfig reducedMotion={reduced ? "always" : "never"}>
          {/* smooth scrolling only with full motion; anchors land below the header through the page's scroll-padding-top (LP-02), which Lenis reads */}
          {!reduced && <ReactLenis root options={{ lerp: 0.12, smoothWheel: true, anchors: true }} />}
          {children}
        </MotionConfig>
      </LazyMotion>
    </ModeProvider>
  );
}

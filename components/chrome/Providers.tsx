"use client";

import { LazyMotion, MotionConfig } from "motion/react";
import { ReactLenis } from "lenis/react";
import { useEffect, useState, type ReactNode } from "react";
import { ModeProvider } from "@/lib/mode";
import { startPointer } from "@/lib/pointer";

const loadFeatures = () => import("@/lib/motion-features").then((m) => m.default);

export function Providers({ children }: { children: ReactNode }) {
  const [smooth, setSmooth] = useState(false);

  useEffect(() => {
    startPointer();
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- smooth scroll only after we know the motion preference
    setSmooth(!mq.matches);
    const onChange = () => setSmooth(!mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return (
    <ModeProvider>
      <LazyMotion features={loadFeatures} strict>
        <MotionConfig reducedMotion="user">
          {smooth && <ReactLenis root options={{ lerp: 0.1, smoothWheel: true, anchors: true }} />}
          {children}
        </MotionConfig>
      </LazyMotion>
    </ModeProvider>
  );
}

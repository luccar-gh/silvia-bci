"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { sectors } from "@/content/copy";
import { store, type Chapter } from "@/lib/store";

/**
 * A page section that tells the Cortex and the HUD which chapter is on screen
 * (whichever section crosses the vertical middle of the viewport).
 * `layered` puts it above the particle canvas; the hero opts out so its
 * headline can sit both in front of and behind the brain.
 */
export function Section({
  id,
  chapter,
  className = "",
  layered = true,
  children,
}: {
  id: string;
  chapter: Chapter;
  className?: string;
  layered?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) store.set({ chapter });
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [chapter]);

  return (
    <section
      id={id}
      ref={ref}
      aria-labelledby={`${id}-title`}
      data-sector={sectors[chapter]}
      className={`relative ${layered ? "z-[2]" : ""} ${className}`}
    >
      {children}
    </section>
  );
}

/** Standard horizontal frame: 12-col grid, 32px margins, 1600px max. */
export function Frame({ className = "", children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={`mx-auto grid max-w-[1600px] grid-cols-4 gap-x-6 px-4 md:grid-cols-8 md:px-8 lg:grid-cols-12 ${className}`}
    >
      {children}
    </div>
  );
}

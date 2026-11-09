"use client";

import { m, type Variants } from "motion/react";
import type { ReactNode } from "react";
import { usePitch } from "@/lib/mode";

const EASE = [0.16, 1, 0.3, 1] as const;

const line: Variants = {
  hidden: { y: "105%" },
  show: (i: number) => ({ y: "0%", transition: { duration: 0.9, ease: EASE, delay: i * 0.08 } }),
};

const TAGS = { h2: m.h2, h3: m.h3, p: m.p, div: m.div } as const;

/**
 * Giant title split into masked lines that slide up in sequence.
 * The in-view trigger lives on the title (the lines themselves start clipped
 * by their masks, which an IntersectionObserver would never see).
 * The last line is gray by default (two-tone studio signature).
 * PITCH (made to be printed) renders the lines in place, with no reveal.
 */
export function LineReveal({
  lines,
  as = "h2",
  id,
  className = "display-xl text-bone",
  dimLast = true,
}: {
  lines: ReactNode[];
  as?: keyof typeof TAGS;
  id?: string;
  className?: string;
  dimLast?: boolean;
}) {
  const Tag = TAGS[as];
  const still = usePitch();
  const dim = (i: number) => (dimLast && i === lines.length - 1 && lines.length > 1 ? "text-dim" : "");
  if (still) {
    const Plain = as;
    return (
      <Plain id={id} className={className}>
        {lines.map((content, i) => (
          <span key={i} className={`block ${dim(i)}`}>
            {content}
          </span>
        ))}
      </Plain>
    );
  }
  return (
    <Tag id={id} className={className} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.3 }}>
      {lines.map((content, i) => (
        <span key={i} className="block overflow-hidden pb-[0.06em] -mb-[0.06em]">
          <m.span
            custom={i}
            variants={line}
            className={`block ${dim(i)}`}
          >
            {content}
          </m.span>
        </span>
      ))}
    </Tag>
  );
}

/** One accent word inside a giant statement: Neural Blue, italic. */
export function Accent({ children }: { children: ReactNode }) {
  return <em className="text-neural [font-style:italic]">{children}</em>;
}

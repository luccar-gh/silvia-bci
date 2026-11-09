"use client";

import type { ReactNode } from "react";
import type { Lines } from "@/content/copy";
import { resolveLines, useMode } from "@/lib/mode";
import { Accent, LineReveal } from "./LineReveal";

/** `"*between* the brain"` → <Accent>between</Accent> the brain */
function parse(line: string): ReactNode {
  const parts = line.split(/\*(.+?)\*/);
  if (parts.length === 1) return line;
  return parts.map((p, i) => (i % 2 ? <Accent key={i}>{p}</Accent> : p));
}

/** A mode-aware giant title: PITCH has its own, literal wording. */
export function Title({
  lines,
  id,
  className,
  dimLast,
}: {
  lines: Lines;
  id?: string;
  className?: string;
  dimLast?: boolean;
}) {
  const { mode } = useMode();
  return (
    <LineReveal
      id={id}
      className={className}
      dimLast={dimLast}
      lines={resolveLines(lines, mode).map(parse)}
    />
  );
}

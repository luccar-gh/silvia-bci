"use client";

import type { ReactNode } from "react";
import type { Lines } from "@/content/copy";
import { Accent, LineReveal } from "./LineReveal";

/** `"*between* the brain"` → <Accent>between</Accent> the brain */
function parse(line: string): ReactNode {
  const parts = line.split(/\*(.+?)\*/);
  if (parts.length === 1) return line;
  return parts.map((p, i) => (i % 2 ? <Accent key={i}>{p}</Accent> : p));
}

/** A giant title; `*word*` becomes the blue italic accent. */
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
  return (
    <LineReveal
      id={id}
      className={className}
      dimLast={dimLast}
      lines={lines.map(parse)}
    />
  );
}

"use client";

import { useEffect, useRef, useState, type ElementType } from "react";
import type { Copy } from "@/content/copy";
import { resolve, useMode } from "@/lib/mode";
import { scramble } from "@/lib/scramble";

/** Mode-aware text. Rewrites itself with a decode effect when PLAIN ⇄ TECHNICAL flips. */
export function Swap({ v, as, className }: { v: Copy; as?: ElementType; className?: string }) {
  const Tag = as ?? "span";
  const { mode } = useMode();
  const target = resolve(v, mode);
  const [text, setText] = useState(target);
  const shown = useRef(target);
  const mountedAt = useRef(0);

  useEffect(() => {
    mountedAt.current = performance.now();
  }, []);

  useEffect(() => {
    if (shown.current === target) return;
    const from = shown.current;
    shown.current = target;
    const settling = performance.now() - mountedAt.current < 800;
    const duration = settling ? 0 : Math.min(650, 250 + target.length * 1.5);
    return scramble(from, target, duration, setText);
  }, [target]);

  return (
    <Tag className={className}>
      <span className="sr-only">{target}</span>
      <span aria-hidden="true">{text}</span>
    </Tag>
  );
}

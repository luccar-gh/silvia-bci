"use client";

import { useEffect, useRef, useState, type ElementType } from "react";
import { scramble } from "@/lib/scramble";

/** Mono label that decodes from noise the first time it scrolls into view (unless `still`). */
export function Decode({
  text,
  as,
  className,
  delay = 0,
  still = false,
}: {
  text: string;
  as?: ElementType;
  className?: string;
  delay?: number;
  still?: boolean;
}) {
  const Tag = as ?? "span";
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(text);
  const done = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || still) return;
    let cancel = () => {};
    let timer = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || done.current) return;
        done.current = true;
        io.disconnect();
        timer = window.setTimeout(() => {
          cancel = scramble(text, text, 420 + text.length * 8, setShown);
        }, delay);
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clearTimeout(timer);
      cancel();
    };
  }, [text, delay, still]);

  useEffect(() => {
    if (done.current) setShown(text);
  }, [text]);

  return (
    <Tag ref={ref} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{shown}</span>
    </Tag>
  );
}

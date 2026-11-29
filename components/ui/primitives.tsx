"use client";

import { m } from "motion/react";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import type { Brand } from "@/content/brands";
import type { Copy } from "@/content/copy";
import { resolve, useMode } from "@/lib/mode";

/** `02 · The problem`, preceded by a hairline. Iteration 4 (G-06): plain words, no code-style label or decode effect. */
export function SectionCode({ code, className = "" }: { code: Copy; className?: string }) {
  const { mode } = useMode();
  return (
    <div className={`flex items-center gap-4 ${className}`}>
      <span aria-hidden="true" className="h-px w-12 bg-muted/60" />
      <span className="mono-label text-muted">{resolve(code, mode)}</span>
    </div>
  );
}

/** Horizontal rule with "+" crosshairs on the 12-column grid. */
export function Rule({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`relative z-[2] print:hidden ${className}`}>
      <m.div
        className="h-px origin-left bg-rule"
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1.4, ease: [0.76, 0, 0.24, 1] }}
      />
      <div className="pointer-events-none absolute inset-x-0 top-0 mx-auto grid max-w-[1600px] grid-cols-4 gap-6 px-4 md:grid-cols-8 md:px-8 lg:grid-cols-12">
        {Array.from({ length: 12 }).map((_, i) => (
          <span
            key={i}
            className={`relative -top-[5px] -left-[4.5px] h-[9px] w-[9px] ${i >= 4 ? "hidden md:block" : ""} ${i >= 8 ? "md:hidden lg:block" : ""}`}
          >
            <span className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-muted/70" />
            <span className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-muted/70" />
          </span>
        ))}
      </div>
    </div>
  );
}

type ButtonProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  variant?: "primary" | "secondary";
  size?: "md" | "sm";
  arrow?: string;
  children: ReactNode;
};

/** The landing's button: square, mono label, instant inversion on hover. Iteration 4 (G-06) dropped the [ brackets ]. */
export function Button({ variant = "primary", size = "md", arrow = "↗", className = "", children, ...rest }: ButtonProps) {
  const base =
    "group inline-flex items-center justify-center gap-3 whitespace-nowrap rounded-none font-mono font-medium uppercase tracking-[0.12em] transition-none select-none active:translate-y-px";
  const sizes = size === "md" ? "h-14 px-7 text-[14px]" : "h-10 px-4 text-[13px] tracking-[0.08em]";
  const variants =
    variant === "primary"
      ? "bg-neural text-white hover:bg-bone hover:text-void"
      : "border border-rule text-bone hover:border-bone";
  return (
    <a data-cursor="open" className={`${base} ${sizes} ${variants} ${className}`} {...rest}>
      <span>{children}</span>
      <span className="inline-block transition-transform duration-200 ease-out group-hover:translate-x-1 group-hover:-translate-y-0.5" aria-hidden="true">
        {arrow}
      </span>
    </a>
  );
}

export function MonoTag({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span className={`mono-label inline-block border border-rule px-2 py-1 text-[13px] text-muted ${className}`}>
      {children}
    </span>
  );
}

/** Official mark (Simple Icons, CC0) when available, otherwise a mono wordmark. */
export function BrandMark({ brand, className = "" }: { brand: Brand; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      {brand.icon && (
        <svg role="img" aria-label={brand.name} viewBox="0 0 24 24" className="h-6 w-6 shrink-0 fill-current">
          <path d={brand.icon.path} />
        </svg>
      )}
      <span className="font-mono text-[13px] font-medium uppercase tracking-[0.1em]" aria-hidden={!!brand.icon}>
        {brand.name}
      </span>
    </span>
  );
}

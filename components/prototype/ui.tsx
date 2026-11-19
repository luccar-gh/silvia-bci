"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

/**
 * The prototype's building blocks: the landing's product layer (calm, precise, 8px
 * corners, Neural Blue) at full app size: 14–16px text and real interactive states.
 */

type Variant = "primary" | "secondary" | "ghost";

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  className = "",
  children,
  disabled,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md"; loading?: boolean }) {
  const sizes = { sm: "h-8 px-3 text-[13px]", md: "h-10 px-4 text-[14px]" };
  const variants = {
    primary: "bg-neural text-white hover:bg-[#3b78f5] disabled:bg-raised disabled:text-dim",
    secondary: "border border-divider bg-surface text-bone hover:border-dim hover:bg-raised disabled:text-dim",
    ghost: "text-pulse hover:bg-neural/10 disabled:text-dim",
  };
  return (
    <button
      type="button"
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-lg font-medium transition-[background-color,border-color,color,transform] duration-150 active:translate-y-px disabled:cursor-not-allowed disabled:active:translate-y-0 ${sizes[size]} ${variants[variant]} ${className}`}
      {...rest}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

export function Spinner({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={`animate-spin ${className}`} aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2.5" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export type Tone = "muted" | "blue" | "warn" | "bad";
const TONES: Record<Tone, string> = {
  muted: "border-raised text-muted",
  blue: "border-neural/40 bg-neural/10 text-pulse",
  warn: "border-warn/40 bg-warn/10 text-warn",
  bad: "border-bad/40 bg-bad/10 text-bad",
};

export function Badge({ children, tone = "muted", className = "" }: { children: ReactNode; tone?: Tone; className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[11.5px] ${TONES[tone]} ${className}`}>
      {children}
    </span>
  );
}

export function Dot({ tone = "muted", pulse = false }: { tone?: Tone; pulse?: boolean }) {
  const c = { muted: "bg-dim", blue: "bg-pulse", warn: "bg-warn", bad: "bg-bad" }[tone];
  return <span aria-hidden="true" className={`inline-block h-2 w-2 shrink-0 rounded-full ${c} ${pulse ? "animate-soft-pulse" : ""}`} />;
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-raised bg-surface/50 ${className}`}>{children}</div>;
}

/** The top of every screen: where you are, what this screen is for. */
export function StepHeader({ n, title, lead, eyebrow }: { n: number; title: string; lead: ReactNode; eyebrow?: string }) {
  return (
    <header className="flex flex-col gap-2">
      <span className="font-mono text-[12px] uppercase tracking-[0.12em] text-pulse">{eyebrow ?? `Step ${n} of 6`}</span>
      <h1 className="text-[28px] font-semibold leading-[1.15] tracking-[-0.02em] text-bone">{title}</h1>
      {typeof lead === "string" ? <p className="step-lead max-w-[78ch] text-[15.5px] leading-[24px] text-muted">{lead}</p> : lead}
    </header>
  );
}

/** The bottom of every screen: what's missing on the left, the one next action on the right. */
export function StepFooter({ status, children }: { status: ReactNode; children: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-10 mt-8 border-t border-raised bg-carbon/90 px-10 py-3.5 backdrop-blur short:mt-4">
      <div className="flex items-center justify-between gap-6">
        <div className="min-w-0 text-[14px] text-muted" aria-live="polite">
          {status}
        </div>
        <div className="flex items-center gap-2">{children}</div>
      </div>
    </div>
  );
}

/* ── icons (24px grid, 1.6 stroke) ─────────────────────────── */
const icon = "h-4 w-4 shrink-0";
export const CheckIcon = ({ className = icon }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);
export const LockIcon = ({ className = icon }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" className={className} aria-hidden="true">
    <rect x="5" y="11" width="14" height="9" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </svg>
);
export const AlertIcon = ({ className = icon }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M12 4l9 16H3z" />
    <path d="M12 10v4M12 17v.01" />
  </svg>
);
export const ArrowIcon = ({ className = icon }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);
export const HeadsetIcon = ({ className = icon }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M4 15a8 8 0 0 1 16 0" />
    <circle cx="6.5" cy="15.5" r="2" />
    <circle cx="17.5" cy="15.5" r="2" />
    <path d="M12 7v2" />
  </svg>
);

/* ── the layout system (PROTOTYPE_AUDIT.md §2): three layouts, one card anatomy ── */

/** work + side: the main column and a 360 px side column (lists and logs); rows stretch to equal height */
export const WORK_SIDE = "grid grid-cols-1 items-stretch gap-6 xl:grid-cols-[minmax(0,1fr)_360px]";
/** the same, with the side column on the left (Connect: pick a headset, then see it) */
export const SIDE_WORK = "grid grid-cols-1 items-stretch gap-6 xl:grid-cols-[360px_minmax(0,1fr)]";
/** two equal halves */
export const HALVES = "grid grid-cols-1 items-stretch gap-6 xl:grid-cols-2";
/** a row of three equal tiles (results) */
export const TILES = "grid grid-cols-1 items-stretch gap-6 xl:grid-cols-3";

/** every card with a title has this bar: 52 px, title left, an optional detail or action right */
export function CardHeader({ title, sub, right }: { title: ReactNode; sub?: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex min-h-[52px] items-center justify-between gap-4 border-b border-raised px-5 py-2.5">
      <div className="min-w-0">
        <h2 className="truncate text-[15px] font-semibold text-bone">{title}</h2>
        {sub && <p className="text-[13px] text-muted">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

/** the one stat tile: a label, a 40 px number, one sentence */
export function Stat({
  label,
  value,
  unit,
  note,
  className = "",
  children,
}: {
  label: string;
  value: ReactNode;
  unit?: string;
  note?: ReactNode;
  className?: string;
  /** markers for the notes layer */
  children?: ReactNode;
}) {
  return (
    <Card className={`relative flex flex-col gap-1 p-5 short:p-4 ${className}`}>
      {children}
      <span className="text-[13.5px] text-muted">{label}</span>
      <span className="text-[40px] font-semibold leading-[1.1] tracking-[-0.02em] text-bone">
        {value}
        {unit && <span className="ml-1 text-[20px] font-medium text-muted">{unit}</span>}
      </span>
      {note && <span className="text-[14px] leading-[21px] text-soft">{note}</span>}
    </Card>
  );
}

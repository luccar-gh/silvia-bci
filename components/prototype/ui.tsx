"use client";

import { createContext, useContext, type ButtonHTMLAttributes, type ReactNode } from "react";

/**
 * The prototype's building blocks: the landing's product layer (calm, precise, sharp
 * 4 px corners since iteration 4, Neural Blue) at full app size: 16 px body text, 13 px
 * labels at least, and real interactive states.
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
  const sizes = { sm: "h-9 px-3 text-[14px]", md: "h-11 px-4 text-[16px]" };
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
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[13px] ${TONES[tone]} ${className}`}>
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

/**
 * The top of every screen: what this screen is for. Iteration 4 (NAV-04, D1): no "Step X of 6"
 * or eyebrow above the title; the side menu is the one place that shows progress.
 * `n` is kept for callers; `right` sits level with the title (a status or a link).
 */
export function StepHeader({ title, lead, right }: { n?: number; title: string; lead?: ReactNode; right?: ReactNode }) {
  const inspect = useContext(InspectContext);
  return (
    <header className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <h1 className="text-[30px] font-semibold leading-[1.15] tracking-[-0.02em] text-bone">{title}</h1>
        {(right || inspect.available) && (
          <div className="flex items-center gap-3">
            {right}
            {inspect.available && <TechButton onClick={inspect.open} />}
          </div>
        )}
      </div>
      {/* iteration 5: no 72-character cap, so a lead takes one line where the screen has room */}
      {typeof lead === "string" ? <p className="step-lead text-[17px] leading-[1.5] text-soft">{lead}</p> : lead}
    </header>
  );
}

/**
 * Iteration 5: every step's second stage, "Technical details" (components/prototype/Inspect.tsx): the
 * data and the model behind the step, one click away, so the step itself stays simple. Off during a
 * recording or a live test.
 */
export const InspectContext = createContext<{ available: boolean; open: () => void }>({ available: false, open: () => {} });

function TechButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title="The data and the model behind this step: signals, metrics, curves, specifications"
      className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border border-raised px-3 text-[14px] text-soft transition-colors hover:border-divider hover:text-bone"
    >
      <ChartIcon />
      Technical details
    </button>
  );
}

/**
 * Iteration 5: "Use this" and "In use" are one control in two states: the same shape, height (36 px), width and
 * type; "In use" is the selected state (blue, with a check) and can't be clicked. Profile versions on Test results and
 * Compare models in Train profile's Technical details.
 */
export function UseButton({ inUse, onClick, label = "Use this" }: { inUse: boolean; onClick: () => void; label?: string }) {
  const size = "h-9 w-[104px] px-3 text-[14px]";
  if (inUse)
    return (
      <span
        aria-current="true"
        className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-neural/50 bg-neural/10 font-medium text-pulse ${size}`}
      >
        <CheckIcon className="h-3.5 w-3.5 shrink-0" /> In use
      </span>
    );
  return (
    <Button size="sm" variant="secondary" onClick={onClick} className="w-[104px]">
      {label}
    </Button>
  );
}

/**
 * Iteration 5: a header action next to "Technical details", in the same shape, size and type (36 px, 14 px text,
 * an icon in blue). Disabled: grey, dashed, can't be clicked, with why in its tooltip.
 */
export function HeaderButton({
  icon,
  children,
  disabled = false,
  title,
  onClick,
  expanded,
}: {
  icon: ReactNode;
  children: ReactNode;
  disabled?: boolean;
  title?: string;
  onClick?: () => void;
  /** set when it opens a menu (Export): whether the menu is open */
  expanded?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-disabled={disabled || undefined}
      aria-haspopup={expanded === undefined ? undefined : "menu"}
      aria-expanded={expanded}
      title={title}
      className={`inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border px-3 text-[14px] transition-colors ${
        disabled ? "cursor-not-allowed border-dashed border-raised text-dim" : "border-raised text-soft hover:border-divider hover:text-bone"
      }`}
    >
      <span className={disabled ? "text-dim" : "text-pulse"}>{icon}</span>
      {children}
    </button>
  );
}

/** iteration 5: an arrow up and out of a tray, the usual sign for export (a down arrow read as "import") */
export const ExportIcon = ({ className = "h-4 w-4 shrink-0" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 13v6h14v-6" />
  </svg>
);

const ChartIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0 text-pulse" aria-hidden="true">
    <path d="M4 19h16" />
    <path d="M5 15l4-5 4 3 6-7" />
  </svg>
);

/**
 * G-09 (iteration 4): who is who, in one line, where someone might think they're wearing the
 * headset or that the signal is real (signal check, Record data, Test and improve).
 */
export function RoleLine({ className = "" }: { className?: string }) {
  return (
    <p className={`flex items-center gap-2 text-[16px] text-soft ${className}`}>
      <PersonIcon className="h-4 w-4 shrink-0 text-pulse" />
      <span>
        <span className="font-medium text-bone">You are the operator.</span> The wearer and the signal are simulated.
      </span>
    </p>
  );
}

/** G-02: secondary information folded away until someone asks for it */
export function MoreDetails({ children, label = "More details", className = "" }: { children: ReactNode; label?: string; className?: string }) {
  return (
    <details className={`group ${className}`}>
      <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 text-[16px] text-pulse hover:underline [&::-webkit-details-marker]:hidden">
        <span aria-hidden="true" className="inline-block transition-transform group-open:rotate-90">›</span>
        <span className="group-open:hidden">{label}</span>
        <span className="hidden group-open:inline">Hide details</span>
      </summary>
      <div className="mt-2 text-[16px] leading-[1.5] text-soft">{children}</div>
    </details>
  );
}

/**
 * NAV-10 (iteration 4): one on/off switch for the whole app, its knob centred in the track in
 * both states and both themes.
 */
export function Switch({
  on,
  label,
  onClick,
  size = "md",
}: {
  on: boolean;
  label: string;
  onClick: () => void;
  size?: "sm" | "md";
}) {
  const track = size === "sm" ? "h-5 w-9" : "h-6 w-11";
  const knob = size === "sm" ? "h-3.5 w-3.5" : "h-[18px] w-[18px]";
  const shift = size === "sm" ? "translate-x-[18px]" : "translate-x-[22px]";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onClick}
      className={`relative inline-flex shrink-0 items-center rounded-full border p-0 transition-colors ${track} ${on ? "border-neural bg-neural" : "border-divider bg-raised"}`}
    >
      <span
        aria-hidden="true"
        className={`absolute left-[2px] top-1/2 -translate-y-1/2 rounded-full bg-white shadow-sm transition-transform duration-200 ${knob} ${on ? shift : "translate-x-0"}`}
      />
    </button>
  );
}

/** The bottom of every screen: what's missing on the left, the one next action on the right. */
export function StepFooter({ status, children }: { status: ReactNode; children: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-10 mt-6 border-t border-raised bg-carbon/90 px-10 py-3 backdrop-blur short:mt-4">
      <div className="flex items-center justify-between gap-6">
        <div className="min-w-0 text-[16px] text-soft" aria-live="polite">
          {status}
        </div>
        <div className="flex items-center gap-2">{children}</div>
      </div>
    </div>
  );
}

/**
 * The safety minimum, 50–100%, in steps of 5 (iteration 4; it stopped at 95% with no scale).
 * Three labels only (both ends and the middle), under the thumb's travel: the track minus half a
 * thumb at each end. A label the value lands on turns pink, the safety minimum's colour.
 */
export function MinimumSlider({ id, value, onChange }: { id: string; value: number; onChange: (pct: number) => void }) {
  const marks = [50, 75, 100];
  return (
    <div className="flex flex-col gap-1">
      <input
        id={id}
        type="range"
        min={50}
        max={100}
        step={5}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-neural"
        aria-valuetext={`${value}% sure`}
      />
      <div className="relative mx-2 h-5 font-mono text-[13px] text-dim" aria-hidden="true">
        {marks.map((m) => (
          <span key={m} className={`absolute top-0 -translate-x-1/2 ${m === value ? "text-safety" : ""}`} style={{ left: `${((m - 50) / 50) * 100}%` }}>
            {m}%
          </span>
        ))}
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
/** a hint, not a check: a circled "i" (iteration 4) */
export const InfoIcon = ({ className = icon }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 11v5M12 8v.01" />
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
export const PersonIcon = ({ className = icon }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <circle cx="12" cy="8" r="3.5" />
    <path d="M5 20a7 7 0 0 1 14 0" />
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
        <h2 className="truncate text-[17px] font-semibold text-bone">{title}</h2>
        {sub && <p className="text-[15px] text-muted">{sub}</p>}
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
      <span className="text-[15px] text-muted">{label}</span>
      <span className="text-[40px] font-semibold leading-[1.1] tracking-[-0.02em] text-bone">
        {value}
        {unit && <span className="ml-1 text-[20px] font-medium text-muted">{unit}</span>}
      </span>
      {note && <span className="text-[16px] leading-[1.5] text-soft">{note}</span>}
    </Card>
  );
}

/**
 * Iteration 5: one look for every field that has to be filled in to continue (the wearer code's, from iteration 4):
 * amber while it's empty, red once it has been left empty, normal once it's filled. `bg` is the field's own background
 * when it's fine.
 */
export function requiredLook(empty: boolean, left: boolean, bg = "bg-surface") {
  return empty ? (left ? `border-bad ${bg}` : "border-warn/70 bg-warn/[0.05]") : `border-divider ${bg}`;
}

/** "· required to continue" in amber while the field is still empty, "· required" once it's filled */
export function RequiredTag({ empty, what = "to continue" }: { empty: boolean; what?: string }) {
  return empty ? <span className="font-normal text-warn">· required {what}</span> : <span className="font-normal text-muted">· required</span>;
}

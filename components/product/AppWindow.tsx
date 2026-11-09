import type { ReactNode } from "react";

const NAV = ["Devices", "Sessions", "Models", "Amplifiers", "Runs"];

function Icon({ i }: { i: number }) {
  const paths = [
    "M4 8h16v8H4z M8 16v3 M16 16v3", // devices
    "M4 12h3l2-5 3 10 2-5h6", // sessions (signal)
    "M12 3l8 4.5v9L12 21l-8-4.5v-9z", // models
    "M5 12h6 M13 6l6 6-6 6", // amplifiers (route)
    "M5 19V9 M12 19V5 M19 19v-7", // runs
  ];
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d={paths[i]} />
    </svg>
  );
}

/**
 * The Silvia app window: product layer (8px radius, calm, precise).
 * Data inside is always SIMULATED.
 */
export function AppWindow({
  active,
  crumb,
  children,
  className = "",
}: {
  active: number;
  crumb: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      // print:shadow-none: PDF viewers such as macOS Preview turn a blurred shadow into solid blue boxes
      className={`flex flex-col overflow-hidden rounded-lg border border-raised bg-surface font-sans text-soft shadow-[inset_0_1px_0_rgba(255,255,255,0.04),0_40px_120px_-40px_rgba(37,99,235,0.35)] print:shadow-none ${className}`}
    >
      <div className="flex h-10 shrink-0 items-center gap-4 border-b border-raised px-4">
        <div className="flex gap-1.5" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-raised" />
          <span className="h-2.5 w-2.5 rounded-full bg-raised" />
          <span className="h-2.5 w-2.5 rounded-full bg-raised" />
        </div>
        <span className="truncate font-mono text-[11px] text-muted">
          silvia <span className="text-dim">/</span> motor-imagery-study <span className="text-dim">/</span>{" "}
          <span className="text-bone">{crumb}</span>
        </span>
        <span className="ml-auto shrink-0 rounded-sm border border-raised px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
          Simulated data
        </span>
      </div>
      <div className="flex min-h-0 flex-1">
        <nav aria-hidden="true" className="hidden w-40 shrink-0 flex-col gap-0.5 border-r border-raised p-2 sm:flex">
          {NAV.map((label, i) => (
            <span
              key={label}
              className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[12.5px] ${
                i === active ? "bg-raised text-bone" : "text-muted"
              }`}
            >
              <span className={i === active ? "text-pulse" : ""}>
                <Icon i={i} />
              </span>
              {label}
            </span>
          ))}
        </nav>
        <div className="relative min-w-0 flex-1 overflow-hidden">{children}</div>
      </div>
    </div>
  );
}

export function Pill({ children, tone = "muted" }: { children: ReactNode; tone?: "muted" | "blue" | "live" }) {
  const tones = {
    muted: "border-raised text-muted",
    blue: "border-neural/50 bg-neural/10 text-pulse",
    live: "border-pulse/40 text-pulse",
  };
  return <span className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[11px] ${tones[tone]}`}>{children}</span>;
}

export function Btn({ children, primary = false }: { children: ReactNode; primary?: boolean }) {
  return (
    <span
      className={`inline-flex h-8 items-center rounded-md px-3 text-[12px] font-medium ${
        primary ? "bg-neural text-white" : "border border-raised text-bone"
      }`}
    >
      {children}
    </span>
  );
}

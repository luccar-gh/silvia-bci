"use client";

import { setTheme, useTheme } from "@/lib/theme";

/** The sun (in dark mode) or the moon (in light mode): the mode a click switches to. */
function Icon({ to }: { to: "light" | "dark" }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      {to === "light" ? (
        <>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
        </>
      ) : (
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
      )}
    </svg>
  );
}

/**
 * Light / dark switch, in the top-right corner of the landing and the prototype.
 * `site`: the landing's square, brutal style. `app`: the prototype's rounded one.
 */
export function ThemeToggle({ variant = "site", className = "" }: { variant?: "site" | "app"; className?: string }) {
  const theme = useTheme();
  const to = theme === "light" ? "dark" : "light";
  const label = to === "light" ? "Switch to light mode" : "Switch to dark mode";
  const look =
    variant === "site"
      ? "h-10 w-10 border border-rule bg-void/60 text-muted hover:text-bone"
      : "h-8 w-8 rounded-lg border border-raised text-muted hover:border-divider hover:text-bone";
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      data-cursor="open"
      onClick={() => setTheme(to)}
      className={`inline-flex shrink-0 items-center justify-center transition-colors ${look} ${className}`}
    >
      <Icon to={to} />
    </button>
  );
}

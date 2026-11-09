"use client";

import { modeSwitch } from "@/content/copy";
import { MODES, useMode } from "@/lib/mode";

/** PLAIN · TECHNICAL · PITCH: rewrites the page for everyone, for engineers, or as a 3-minute pitch. */
export function ModeSwitch({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  const { mode, setMode } = useMode();
  return (
    <div
      role="group"
      aria-label="Copy style"
      className={`inline-flex h-10 select-none items-stretch border border-rule bg-void/60 font-mono text-[11px] font-medium uppercase tracking-[0.12em] ${className}`}
    >
      {MODES.map((m, i) => (
        <button
          key={m}
          type="button"
          aria-pressed={mode === m}
          title={modeSwitch.hint[m]}
          data-cursor="open"
          onClick={() => setMode(m)}
          className={`flex items-center ${compact ? "px-[7px]" : "px-3"} ${i > 0 ? "border-l border-rule" : ""} ${
            mode === m ? "bg-neural text-white" : "text-muted hover:text-bone"
          }`}
        >
          {compact ? modeSwitch.short[m] : modeSwitch.label[m]}
        </button>
      ))}
    </div>
  );
}

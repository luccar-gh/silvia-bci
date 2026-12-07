"use client";

import { useEffect, useRef, useState } from "react";
import { ALGOS, INTEGRATIONS, type Model, type Output, type Project, type Run, type Session } from "./model";
import { Button, CheckIcon, ExportIcon, HeaderButton } from "./ui";
import { useWords } from "./words";
import { track } from "@/lib/analytics";

/**
 * Iteration 5: Export works. Two real downloads, built in the browser from the project as the prototype keeps it:
 * the test results as CSV (one row per test: results, profile and setup; opens in Excel, Sheets, R or Python) and the
 * whole project as JSON (tests, profile versions, recording summary, settings). Both say they're simulated, in the file
 * name and inside the file. Recordings in XDF / BIDS-EEG stay "coming later": the prototype has no real signal to put in
 * them, and a fake signal file would mislead.
 */

export type ExportData = {
  project: Project | null;
  session: Session | null;
  profiles: Model[];
  /** the profile in use */
  model: Model | null;
  output: Output;
  runs: Run[];
};

const NOTE = "Exported from the Silvia prototype. Every value is simulated: no real headset, person or brain signal was involved.";

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    // "Left or right hand project" → left-or-right-hand, so the JSON isn't "…-project-project.json"
    .replace(/-?project$/, "")
    .slice(0, 40) || "project";

const fileBase = (d: ExportData) => `silvia-SIMULATED-${slug(d.project?.name ?? "project")}`;

/** one test as a flat record (the CSV's row, and the JSON's test) */
function testRecord(r: Run) {
  return {
    data: "simulated",
    test: r.n,
    saved_at: new Date(r.at).toISOString(),
    wearer: r.wearer,
    profile_version: r.model,
    profile_accuracy_recorded: Number(r.accuracy.toFixed(3)),
    targets: r.targets,
    reached: r.hits,
    reached_by_hand: r.byHand,
    missed: r.missed,
    stopped_early: !!r.stopped,
    commands_sent: r.sent,
    commands_toward_target: r.toward,
    commands_wrong: r.wrong,
    commands_ignored: r.ignored,
    mean_delay_ms: r.delay,
    max_delay_ms: r.worst,
    safety_minimum: r.threshold,
    training_tries: r.tries,
    // missing: null in the JSON, an empty cell in the CSV
    noisy_tries_used: r.setup?.noisyUsed ?? null,
    noisy_tries_total: r.setup?.noisyTotal ?? null,
    dot_speed: r.setup?.speed ?? null,
    headset: r.setup?.headset ?? null,
    sensors: r.setup?.sensors ?? null,
    cap_notes: r.setup?.cap ?? null,
    wearer_felt: r.setup?.felt ?? null,
  };
}

const cell = (v: unknown) => {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function resultsCsv(d: ExportData) {
  const rows = d.runs
    .slice()
    .sort((a, b) => a.n - b.n)
    .map(testRecord);
  const cols = Object.keys(testRecord(d.runs[0] ?? EMPTY_RUN));
  return [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c as keyof typeof r])).join(","))].join("\n") + "\n";
}

export function projectJson(d: ExportData) {
  const trials = d.session?.trials ?? [];
  return JSON.stringify(
    {
      simulated: true,
      note: NOTE,
      exported_at: new Date().toISOString(),
      exported_by: "Silvia prototype (iteration 5)",
      project: { name: d.project?.name ?? null, template: "Left or right hand (two-class motor imagery)" },
      recording: d.session
        ? {
            wearer: d.session.wearer,
            access: d.session.access === "me" ? "only me" : "my team",
            consent_reference: d.session.consentRef || null,
            tries: trials.length,
            clean: trials.filter((t) => !t.noisy).length,
            used_for_training: trials.filter((t) => t.use).length,
            set_aside: trials.filter((t) => !t.use).map((t) => ({ try: t.n, cue: t.cue, reason: t.noisy || "switched off" })),
          }
        : null,
      profile_in_use: d.model?.version ?? null,
      profile_versions: d.profiles
        .slice()
        .sort((a, b) => a.version - b.version)
        .map((m) => ({
          version: m.version,
          wearer: m.wearer ?? d.session?.wearer ?? null,
          model: ALGOS[m.algo ?? "csp"].name,
          settings: m.settings ?? null,
          pipeline: ALGOS[m.algo ?? "csp"].how,
          kind: m.kind,
          updated_from: m.from ?? null,
          trained_at: new Date(m.at).toISOString(),
          trained_on_tries: m.used,
          accuracy: Number(m.accuracy.toFixed(3)),
          accuracy_95_interval: [Number(m.low.toFixed(3)), Number(m.high.toFixed(3))],
          per_hand: { left: m.per.LEFT, right: m.per.RIGHT },
          processing_ms: m.latency,
          ready: m.ready,
        })),
      settings: {
        output: INTEGRATIONS.find((i) => i.target === d.output.target)?.name ?? d.output.target,
        left_does: d.output.map.LEFT,
        right_does: d.output.map.RIGHT,
        safety_minimum: d.output.threshold,
        dot_speed: d.output.speed,
      },
      tests: d.runs
        .slice()
        .sort((a, b) => a.n - b.n)
        .map(testRecord),
    },
    null,
    2,
  );
}

function download(name: string, type: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * The Export button and its menu. `look`: "header" sits next to "Technical details" (Test results), "button" matches the
 * small buttons of a card (the saved test's "What next"). `up` opens the menu above the button, for a card near the
 * bottom of the screen.
 */
export function ExportMenu({
  data,
  look = "header",
  up = false,
  className = "",
}: {
  data: ExportData;
  look?: "header" | "button";
  up?: boolean;
  /** the button look's width, to match the buttons beside it */
  className?: string;
}) {
  const W = useWords();
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  // close on a click outside or Escape
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const none = data.runs.length === 0;
  // a clear chevron, not a tiny ▾ (it read as a full stop): a menu opens
  const caret = (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`h-3.5 w-3.5 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`}
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
  const items: { id: string; title: string; text: string; ext: string; disabled?: string; run?: () => void }[] = [
    {
      id: "csv",
      title: W.w("Test results", "Runs"),
      text: W.w(`One row per test: results, ${W.profile} and setup. Opens in Excel, Sheets, R or Python.`, "One row per run: results, model version and setup."),
      ext: "CSV",
      disabled: none ? `Save a ${W.result} first` : undefined,
      run: () => download(`${fileBase(data)}-test-results.csv`, "text/csv;charset=utf-8", resultsCsv(data)),
    },
    {
      id: "json",
      title: W.w("Whole project", "Project"),
      text: W.w(`Tests, ${W.profile} versions, the recording and the settings, in one file.`, "Runs, model versions, session summary and settings."),
      ext: "JSON",
      run: () => download(`${fileBase(data)}-project.json`, "application/json", projectJson(data)),
    },
    {
      id: "rec",
      title: W.w("Recordings", "Sessions"),
      text: W.w("The brain signal of each trial, for other analysis tools.", "Raw EEG with cue markers."),
      ext: "XDF · BIDS-EEG",
      disabled: "Coming later",
    },
  ];

  return (
    <div ref={box} className="relative">
      {look === "header" ? (
        <HeaderButton icon={done ? <CheckIcon /> : <ExportIcon />} expanded={open} onClick={() => setOpen((o) => !o)}>
          {done ? `Downloaded ${done}` : "Export"}
          {caret}
        </HeaderButton>
      ) : (
        <Button size="sm" variant="secondary" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} className={className}>
          {done ? (
            <>
              <CheckIcon className="h-4 w-4 shrink-0 text-pulse" /> Downloaded
            </>
          ) : (
            <>
              Export {caret}
            </>
          )}
        </Button>
      )}
      {open && (
        <div
          role="menu"
          className={`absolute ${up ? "bottom-[calc(100%+6px)]" : "top-[calc(100%+6px)]"} z-30 flex w-[380px] flex-col overflow-hidden rounded-xl border border-raised bg-surface shadow-[0_18px_40px_rgb(0_0_0/0.35)] right-0`}
        >
          {items.map((it) => (
            <button
              key={it.id}
              type="button"
              role="menuitem"
              disabled={!!it.disabled}
              title={it.disabled}
              onClick={() => {
                it.run?.();
                track("proto_export", { format: it.id });
                setOpen(false);
                setDone(it.ext);
                window.clearTimeout(timer.current);
                timer.current = window.setTimeout(() => setDone(null), 2500);
              }}
              className={`flex items-start gap-3 border-b border-raised px-4 py-3 text-left last:border-b-0 ${it.disabled ? "cursor-not-allowed opacity-60" : "hover:bg-raised/40"}`}
            >
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="flex items-baseline justify-between gap-3">
                  <span className={`text-[15px] font-medium ${it.disabled ? "text-muted" : "text-bone"}`}>{it.title}</span>
                  <span className={`whitespace-nowrap font-mono text-[12px] ${it.disabled ? "text-dim" : "text-pulse"}`}>{it.ext}</span>
                </span>
                <span className="text-[14px] leading-[1.45] text-muted">{it.disabled ? `${it.disabled}. ${it.text}` : it.text}</span>
              </span>
            </button>
          ))}
          <p className="bg-void/40 px-4 py-2.5 text-[13px] leading-[1.45] text-muted">Simulated data: the file name and the file itself say so.</p>
        </div>
      )}
    </div>
  );
}

/** a placeholder run, so the CSV's header row exists even before a test is saved */
const EMPTY_RUN: Run = {
  n: 0,
  model: 0,
  accuracy: 0,
  tries: 0,
  threshold: 0,
  targets: 0,
  hits: 0,
  byHand: 0,
  missed: 0,
  wrong: 0,
  ignored: 0,
  toward: 0,
  sent: 0,
  delay: 0,
  worst: 0,
  at: new Date(0),
  wearer: "",
  seed: 0,
};

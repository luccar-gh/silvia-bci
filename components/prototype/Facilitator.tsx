"use client";

import { useEffect, useRef, useState } from "react";
import { FAULTS, STEPS, type Fault } from "./model";

/**
 * The usability-test panel (`/prototype?test=1`), for the person running the test:
 * time per step, whether the operator needed help, and the two key metrics
 * from the lean canvas. Nothing personal is recorded; "Copy results" gives a
 * plain-text summary for the validation report. "Show an error" arms one of the four
 * errors of point 12; it shows once, where it would happen.
 */

export type Clock = {
  /** when each step was first opened, ms since the page loaded */
  enter: (number | null)[];
  /** when each step was finished */
  done: (number | null)[];
  /** ticked by the facilitator when the operator needed help on that step */
  help: boolean[];
  cleanSignal: number | null;
  firstCommand: number | null;
};

const fmt = (ms: number | null) => {
  if (ms === null || ms < 0) return "—";
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** Lives in the top bar: a small timer that opens the panel, so it never covers the screen. */
export function Facilitator({
  clock,
  done,
  step,
  setHelp,
  faults,
  setFault,
  onReset,
}: {
  /** clears the saved projects and starts over, for the next participant */
  onReset?: () => void;
  clock: Clock;
  done: boolean[];
  step: number;
  setHelp: (i: number, v: boolean) => void;
  faults: Fault[];
  setFault: (f: Fault, on: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState(0);
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);
  useEffect(() => {
    const id = window.setInterval(() => setNow(performance.now()), 1000);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(timer.current);
    };
  }, []);

  const duration = (i: number) => {
    const from = clock.enter[i];
    if (from === null) return null;
    const to = clock.done[i] ?? (i === step ? now : null);
    return to === null ? null : to - from;
  };
  const finished = clock.done.map(
    (d, i) => d !== null || (done[i] && clock.enter[i] === null),
  );
  const timed = clock.done.filter((d) => d !== null).length;
  const noHelp = clock.done.filter(
    (d, i) => d !== null && !clock.help[i],
  ).length;

  const summary = () =>
    [
      "Silvia prototype · usability test",
      `Date: ${new Date().toISOString().slice(0, 10)}`,
      "",
      ...STEPS.map(
        (s, i) =>
          `${i + 1}. ${s.name}: ${fmt(clock.done[i] !== null ? duration(i) : null)}${clock.done[i] !== null ? (clock.help[i] ? " · needed help" : " · no help") : " · not finished"}`,
      ),
      "",
      `Time to a clean signal: ${fmt(clock.cleanSignal)}`,
      `Time to the first brain command that moved the app: ${fmt(clock.firstCommand)}`,
      `Steps finished without help: ${noHelp} of ${timed}`,
      `Total time: ${fmt(now)}`,
    ].join("\n");

  const copy = () => {
    navigator.clipboard?.writeText(summary()).catch(() => {});
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="inline-flex h-8 items-center gap-2 rounded-lg border border-warn/50 px-2.5 font-mono text-[13px] text-warn transition-colors hover:bg-warn/10"
      >
        Facilitator · {fmt(now)} {open ? "▴" : "▾"}
      </button>
      {open && (
        <section
          aria-label="Facilitator"
          className="absolute right-0 top-full z-50 mt-2 flex w-[420px] flex-col rounded-xl border border-warn/40 bg-carbon/95 font-mono text-[13px] shadow-[0_20px_60px_rgba(0,0,0,0.6)] backdrop-blur"
        >
          <div className="flex items-center justify-between border-b border-raised px-4 py-2.5">
            <span className="uppercase tracking-[0.12em] text-warn">
              Facilitator
            </span>
            <span className="text-soft">{fmt(now)}</span>
          </div>
          <table className="w-full">
            <thead>
              <tr className="text-[13px] uppercase tracking-[0.1em] text-dim">
                <th className="px-4 py-1.5 text-left font-normal">Step</th>
                <th className="py-1.5 text-right font-normal">Time</th>
                <th className="px-4 py-1.5 text-right font-normal">Help?</th>
              </tr>
            </thead>
            <tbody>
              {STEPS.map((s, i) => (
                <tr
                  key={s.id}
                  className={i === step ? "text-bone" : "text-muted"}
                >
                  <td className="px-4 py-1">
                    {finished[i] ? "✓" : i === step ? "›" : " "} {i + 1}.{" "}
                    {s.name}
                  </td>
                  <td className="py-1 text-right">{fmt(duration(i))}</td>
                  <td className="px-4 py-1 text-right">
                    <input
                      type="checkbox"
                      checked={clock.help[i]}
                      onChange={(e) => setHelp(i, e.target.checked)}
                      aria-label={`${s.name}: the operator needed help`}
                      className="accent-warn"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <dl className="flex flex-col gap-1 border-t border-raised px-4 py-2.5">
            <div className="flex justify-between">
              <dt className="text-muted">Time to a clean signal</dt>
              <dd className="text-bone">{fmt(clock.cleanSignal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Time to the first command</dt>
              <dd className="text-bone">{fmt(clock.firstCommand)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Finished without help</dt>
              <dd className="text-bone">
                {noHelp} of {timed} steps
              </dd>
            </div>
          </dl>
          <fieldset className="flex flex-col gap-1 border-t border-raised px-4 py-2.5">
            <legend className="sr-only">Show an error</legend>
            <span className="mb-0.5 text-[13px] uppercase tracking-[0.1em] text-dim">Show an error (once)</span>
            {FAULTS.map((f) => (
              <label key={f.id} className="flex cursor-pointer items-start justify-between gap-3 text-muted hover:text-bone">
                <span className="min-w-0 flex-1">
                  {f.name} <span className="text-dim">· {f.where}</span>
                </span>
                <input type="checkbox" checked={faults.includes(f.id)} onChange={(e) => setFault(f.id, e.target.checked)} className="mt-1 shrink-0 accent-warn" />
              </label>
            ))}
          </fieldset>
          <div className="flex gap-2 border-t border-raised px-4 py-2.5">
            <button
              type="button"
              onClick={copy}
              className="rounded-md border border-divider px-2.5 py-1 text-soft hover:bg-raised"
            >
              {copied ? "Copied ✓" : "Copy results"}
            </button>
            <button
              type="button"
              onClick={() => (onReset ? onReset() : window.location.reload())}
              className="rounded-md px-2.5 py-1 text-muted hover:text-bone"
              title="Clears the projects saved in this browser, for the next participant"
            >
              Start a new test (clear data)
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

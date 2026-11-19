"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { runName, type Model, type Run } from "./model";
import { ArrowIcon, Badge, Button, Card, CardHeader, CheckIcon, SIDE_WORK, StepFooter, StepHeader } from "./ui";
import { Marker } from "./notes";
import { Minimum, Score, useWords } from "./words";

/**
 * Point 14 · TEST RESULTS (ITERATION_3_DECISIONS.md), the 7th item in the menu, open any time.
 * - Every saved test ("Test 1", "Test 2"…), newest first.
 * - Compare two side by side. ✓ marks a clearly better value; small differences are normal
 *   variation between tests (the data scientist review, finding 12).
 * - Every profile version stays; the newest is used, and an older one can be used again (finding 11).
 * - Export is listed as "coming later", with "I want this" (finding 8).
 */

/** times are shown in the browser only: the server's clock and locale may differ (no hydration mismatch) */
const useBrowser = () => useSyncExternalStore(() => () => {}, () => true, () => false);
const clock = (on: boolean) => ({
  time: (d: Date) => (on ? d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""),
  day: (d: Date) => (on ? d.toLocaleDateString([], { day: "numeric", month: "short" }) : ""),
});
const secs = (ms: number) => `${(ms / 1000).toFixed(2)} s`;

/** what could be exported, once it's built */
const EXPORTS = [
  { id: "export-recordings", name: "Recordings", text: "BIDS-EEG (EDF + events), XDF or CSV" },
  { id: "export-profile", name: "Profile files", text: "Settings (JSON) and the model file" },
  { id: "export-log", name: "Command log", text: "Every command of a test, as CSV" },
  { id: "export-lsl", name: "Raw signal over LSL", text: "Stream the signal live to your own tools" },
  // AI assistants work with the project's data and results, never with live commands
  { id: "export-mcp", name: "AI assistants (MCP)", text: "Let Claude or another assistant read your recordings and test results, compare tests and start a training, over the Model Context Protocol. Never live commands" },
];

export function Results({
  runs,
  profiles,
  model,
  onUse,
  wanted,
  onWant,
  canTest,
  onTest,
}: {
  runs: Run[];
  profiles: Model[];
  /** the profile in use */
  model: Model | null;
  /** use an older version again */
  onUse: (version: number) => void;
  wanted: string[];
  onWant: (id: string) => void;
  canTest: boolean;
  onTest: () => void;
}) {
  const W = useWords();
  const { time } = clock(useBrowser());
  // the two newest are compared first
  const [picked, setPicked] = useState<number[]>(() => runs.slice(-2).map((r) => r.n));
  const toggle = (n: number) => setPicked((p) => (p.includes(n) ? p.filter((x) => x !== n) : [...p, n].slice(-2)));
  const shown = runs.filter((r) => picked.includes(r.n));
  const title = W.w("Test results", "Runs");

  return (
    <>
      <div className="flex flex-1 flex-col gap-7 short:gap-5">
        <StepHeader
          n={7}
          eyebrow="Open any time"
          title={title}
          lead={W.w(
            "Every test you saved, with the profile and settings it used. Pick two to compare them side by side.",
            "Every saved run with its model version and settings. Select two to compare.",
          )}
        />

        <div className={SIDE_WORK}>
          <div className="flex min-w-0 flex-col gap-4">
            <Card className="relative flex flex-col">
              <Marker n={1} />
              <CardHeader title={`Saved ${W.w("tests", "runs")}`} right={runs.length > 1 && <span className="text-[13px] text-muted">Pick two</span>} />
              {runs.length === 0 ? (
                <div className="flex flex-col items-start gap-3 px-5 py-4">
                  <p className="text-[14px] leading-[21px] text-soft">No {W.results} yet. Run a test in Test and improve, then save it.</p>
                  {canTest ? (
                    <Button size="sm" onClick={onTest}>
                      Go to Test and improve <ArrowIcon />
                    </Button>
                  ) : (
                    <p className="text-[13.5px] text-muted">Finish the steps up to Test and improve first.</p>
                  )}
                </div>
              ) : (
                <ul className="flex max-h-[180px] flex-col overflow-y-auto">
                  {runs
                    .slice()
                    .reverse()
                    .map((r) => {
                      const on = picked.includes(r.n);
                      return (
                        <li key={r.n} className="border-b border-raised last:border-b-0">
                          <label
                            className={`flex cursor-pointer items-center gap-3 px-5 py-2.5 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-pulse ${
                              on ? "bg-neural/[0.07]" : "hover:bg-raised/30"
                            }`}
                          >
                            <input type="checkbox" checked={on} onChange={() => toggle(r.n)} className="sr-only" />
                            <span
                              aria-hidden="true"
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${on ? "border-neural bg-neural text-white" : "border-divider"}`}
                            >
                              {on && <CheckIcon className="h-3.5 w-3.5" />}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-[14.5px] text-bone">
                                {runName(r, W.tech)} <span className="text-muted">· {r.hits} of {r.targets} reached</span>
                              </span>
                              <span className="block text-[12.5px] text-muted">
                                {W.Profile} v{r.model} · {time(r.at)} · {r.wearer}
                              </span>
                            </span>
                          </label>
                        </li>
                      );
                    })}
                </ul>
              )}
            </Card>

            <Card className="relative flex flex-col">
              <Marker n={2} />
              <CardHeader title={`${W.Profile} versions`} />
              {profiles.length === 0 ? (
                <p className="px-5 py-3 text-[13.5px] text-muted">None trained yet.</p>
              ) : (
                <ul className="flex flex-col">
                  {profiles
                    .slice()
                    .reverse()
                    .map((p) => {
                      const inUse = model?.version === p.version;
                      return (
                        <li key={p.version} className="flex items-center gap-3 border-b border-raised px-5 py-2 text-[13px] last:border-b-0">
                          <span className="w-7 font-mono text-[12.5px] text-bone">v{p.version}</span>
                          <span className="flex min-w-0 flex-1 flex-col">
                            <Score accuracy={p.accuracy} short />
                            <span className="truncate text-[12px] text-muted">
                              {time(p.at)} · {W.count(p.used)} · {p.kind === "update" ? `update of v${p.from}` : "new"}
                            </span>
                          </span>
                          {inUse ? (
                            <Badge tone="blue">In use</Badge>
                          ) : (
                            <Button size="sm" variant="secondary" onClick={() => onUse(p.version)}>
                              Use this
                            </Button>
                          )}
                        </li>
                      );
                    })}
                </ul>
              )}
            </Card>

            <Card className="relative flex flex-col">
              <Marker n={4} />
              <CardHeader title="Export" right={<Badge>Coming later</Badge>} />
              <ul className="flex flex-wrap gap-2 px-5 py-2.5">
                {EXPORTS.map((x) => {
                  const asked = wanted.includes(x.id);
                  return (
                    <li key={x.id}>
                      <button
                        type="button"
                        aria-pressed={asked}
                        onClick={() => onWant(x.id)}
                        title={`${x.text}. Coming later. ${asked ? "You asked for it." : "Click: I want this."}`}
                        className={`inline-flex h-7 items-center gap-1.5 rounded-lg border border-dashed px-2.5 text-[12.5px] transition-colors ${
                          asked ? "border-safety/50 text-soft" : "border-divider text-muted hover:border-dim hover:text-soft"
                        }`}
                      >
                        {x.name}
                        <span className={`font-mono text-[12px] ${asked ? "text-safety" : "text-dim"}`} aria-hidden="true">
                          {asked ? "✓" : "+"}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </Card>
          </div>

          <Card className="relative flex flex-col">
            <Marker n={3} />
            <CardHeader
              title={shown.length === 2 ? `${runName(shown[0], W.tech)} and ${runName(shown[1], W.tech)}, side by side` : "Compare"}
              sub={shown.length < 2 ? (runs.length ? `Pick ${shown.length ? "one more" : "two"} on the left.` : "Save two tests to compare them.") : undefined}
            />
            {shown.length > 0 && <Compare runs={shown} />}
          </Card>
        </div>
      </div>

      <StepFooter status={runs.length ? `${runs.length} saved. They stay in this project.` : "Nothing saved yet."}>
        {canTest && runs.length > 0 && (
          <Button variant="secondary" onClick={onTest}>
            Run another test
          </Button>
        )}
      </StepFooter>
    </>
  );
}

/** `better` scores a run (higher is better); `gap` is the smallest difference that isn't normal variation */
type Row = { label: string; value: (r: Run) => ReactNode; better?: (r: Run) => number; gap?: number };

function Compare({ runs }: { runs: Run[] }) {
  const W = useWords();
  const { time, day } = clock(useBrowser());
  const rows: Row[] = [
    { label: "Targets reached", value: (r) => `${r.hits} of ${r.targets}`, better: (r) => r.hits, gap: 2 },
    { label: "Commands toward the target", value: (r) => `${r.toward} of ${r.sent}`, better: (r) => (r.sent ? r.toward / r.sent : 0), gap: 0.1 },
    { label: "Ignored, not sure enough", value: (r) => r.ignored, better: (r) => -r.ignored, gap: 4 },
    { label: "Reached by hand", value: (r) => r.byHand, better: (r) => -r.byHand, gap: 2 },
    { label: W.w("Average delay", "Mean latency"), value: (r) => secs(r.delay), better: (r) => -r.delay, gap: 50 },
    { label: W.w("Slowest delay", "Max latency"), value: (r) => secs(r.worst), better: (r) => -r.worst, gap: 50 },
    {
      label: W.Profile,
      value: (r) => (
        <>
          v{r.model} · <Score accuracy={r.accuracy} short />
        </>
      ),
    },
    { label: "Only act when sure", value: (r) => <Minimum threshold={r.threshold}>{Math.round(r.threshold * 100)}%</Minimum> },
    { label: `Training ${W.tries}`, value: (r) => r.tries },
    { label: "Date", value: (r) => `${day(r.at)}, ${time(r.at)}` },
    { label: "Wearer", value: (r) => <span className="font-mono">{r.wearer}</span> },
  ];
  const two = runs.length === 2;
  return (
    <table className="w-full text-[14px]">
      <thead>
        <tr className="border-b border-raised text-left text-[12.5px] text-muted">
          <th className="px-5 py-2 font-normal" />
          {runs.map((r) => (
            <th key={r.n} className="px-5 py-2 font-medium text-bone">
              {runName(r, W.tech)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const scores = row.better ? runs.map(row.better) : null;
          const best = scores && two && Math.abs(scores[0] - scores[1]) >= (row.gap ?? 0) ? Math.max(...scores) : null;
          return (
            <tr key={row.label} className="border-b border-raised last:border-b-0">
              <th scope="row" className="px-5 py-[6px] text-left text-[13.5px] font-normal text-muted">
                {row.label}
              </th>
              {runs.map((r, i) => (
                <td key={r.n} className="px-5 py-[6px] text-soft">
                  {row.value(r)}
                  {best !== null && scores![i] === best && (
                    <span className="ml-1.5 font-semibold text-bone" aria-label="(clearly better)">
                      ✓
                    </span>
                  )}
                </td>
              ))}
            </tr>
          );
        })}
      </tbody>
      {two && (
        <tfoot>
          <tr>
            <td colSpan={3} className="px-5 py-2.5 text-[12.5px] leading-[18px] text-muted">
              ✓ marks a clearly better value; smaller differences are normal between tests. Each test stores every command (time, target, guess, how
              sure, ignored or not), the {W.profile} version, the safety minimum, what each command does, the dot speed and the headset.
            </td>
          </tr>
        </tfoot>
      )}
    </table>
  );
}

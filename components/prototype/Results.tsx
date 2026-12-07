"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { chanceText, runName, type Run } from "./model";
import { ArrowIcon, Button, Card, CardHeader, CheckIcon, StepFooter, StepHeader } from "./ui";
import { ExportMenu, type ExportData } from "./Export";
import { Marker } from "./notes";
import { Hint, Minimum, Score, useWords } from "./words";

/**
 * Point 14 · TEST RESULTS (ITERATION_3_DECISIONS.md), open any time from the menu.
 * Iteration 4:
 * - RUN-03: every saved test in one list you can sort; tick any number of tests to compare them.
 *   Iteration 5: a list on the left and the comparison on the right (it was a table above two cards).
 * - RUN-01: the comparison shows each test's setup (settings, noisy tries, headset and sensors,
 *   notes) next to its results, and marks the rows where the setup differs.
 * - RES-06 / D3: Export was a disabled button with "Coming later". Iteration 5: it works (Export.tsx).
 * - NAV-04: no eyebrow text above the title.
 * Every profile version stays; an older one can be used again (the data scientist review, finding 11).
 */

/** times are shown in the browser only: the server's clock and locale may differ (no hydration mismatch) */
const useBrowser = () => useSyncExternalStore(() => () => {}, () => true, () => false);
const clock = (on: boolean) => ({
  time: (d: Date) => (on ? d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""),
  day: (d: Date) => (on ? d.toLocaleDateString([], { day: "numeric", month: "short" }) : ""),
});
const secs = (ms: number) => `${(ms / 1000).toFixed(2)} s`;


export function Results({
  runs,
  exportData,
  onOpen,
  canTest,
  onTest,
}: {
  runs: Run[];
  /** what Export puts in its files */
  exportData: ExportData;
  /** iteration 5: open a version's own page */
  onOpen: (version: number) => void;
  canTest: boolean;
  onTest: () => void;
}) {
  const W = useWords();
  const { time, day } = clock(useBrowser());
  // the two newest are compared first
  const [picked, setPicked] = useState<number[]>(() => runs.slice(-2).map((r) => r.n));
  const [sort, setSort] = useState<SortKey>("new");
  const toggle = (n: number) => setPicked((p) => (p.includes(n) ? p.filter((x) => x !== n) : [...p, n]));
  // compared in test order, oldest first, so they read left to right like the list
  const shown = runs.filter((r) => picked.includes(r.n)).sort((a, b) => a.n - b.n);
  const title = W.w("Test results", "Runs");
  const sorted = runs.slice().sort(SORTS[sort].by);

  return (
    <>
      <div className="flex flex-1 flex-col gap-6 short:gap-5">
        <StepHeader
          n={7}
          title={title}
          lead={W.w(
            "Every test you saved. Tick two or more to compare them side by side.",
            "Every saved run with its model version and setup. Select runs to compare.",
          )}
          right={
            // iteration 5: Export works (it was disabled since iteration 4, D3 / RES-06): test results as CSV and
            // the whole project as JSON, both marked simulated. The same shape, size and type as "Technical details" beside it
            <span className="relative">
              <Marker n={4} className="-left-3 -top-3" />
              <ExportMenu data={exportData} />
            </span>
          }
        />

        {/* iteration 5 (three boxes that didn't hang together): one layout. On the left, what you have: the saved
            tests (tick to compare) and, once there are two, the profile versions. On the right, the comparison of the ticked
            tests. Both columns are the same height; the list scrolls inside its card. */}
        <div className="grid grid-cols-1 items-stretch gap-6 xl:grid-cols-[400px_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-6">
            {/* iteration 5: built for many tests and versions. Each list shows three rows at least and scrolls the
                rest inside its card, so the screen never grows with them */}
            <Card className="relative flex flex-1 flex-col">
              <Marker n={1} />
              {/* note 2: each test's model version is a link */}
              <Marker n={2} className="-right-3 top-16" />
              <CardHeader
                title={`Saved ${W.w("tests", "runs")}${runs.length ? ` · ${runs.length}` : ""}`}
                right={
                  runs.length > 1 && (
                    <span role="group" aria-label="Sort" className="flex shrink-0 gap-0.5 rounded-md border border-raised p-0.5">
                      {(Object.keys(SORTS) as SortKey[]).map((k) => (
                        <button
                          key={k}
                          type="button"
                          aria-pressed={sort === k}
                          onClick={() => setSort(k)}
                          className={`rounded px-2 py-0.5 text-[13px] transition-colors ${sort === k ? "bg-raised text-bone" : "text-muted hover:text-soft"}`}
                        >
                          {SORTS[k].label}
                        </button>
                      ))}
                    </span>
                  )
                }
              />
              {runs.length === 0 ? (
                <div className="flex flex-col items-start gap-3 px-5 py-4">
                  <p className="text-[16px] leading-[1.5] text-soft">No {W.results} yet. Run a test in Test and improve, then save it.</p>
                  {canTest ? (
                    <Button size="sm" onClick={onTest}>
                      Go to Test and improve <ArrowIcon />
                    </Button>
                  ) : (
                    <p className="text-[15px] text-muted">Finish the steps up to Test and improve first.</p>
                  )}
                </div>
              ) : (
                <div className={`relative flex-1 ${ROWS3_TESTS}`}>
                  <ul className="absolute inset-0 overflow-y-auto" data-lenis-prevent>
                    {sorted.map((r) => {
                      const on = picked.includes(r.n);
                      const rate = r.targets ? r.hits / r.targets : 0;
                      return (
                        <li key={r.n} className="border-b border-raised last:border-b-0">
                          <label
                            className={`flex h-[68px] cursor-pointer items-center gap-3.5 px-5 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-pulse ${
                              on ? "bg-neural/[0.06]" : "hover:bg-raised/30"
                            }`}
                          >
                            <input type="checkbox" checked={on} onChange={() => toggle(r.n)} className="sr-only" aria-label={`Compare ${runName(r, W.tech)}`} />
                            <span aria-hidden="true" className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${on ? "border-neural bg-neural text-white" : "border-divider"}`}>
                              {on && <CheckIcon className="h-3.5 w-3.5" />}
                            </span>
                            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                              <span className="flex items-center gap-3">
                                <span className="w-[72px] shrink-0 text-[16px] font-medium text-bone">{runName(r, W.tech)}</span>
                                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-raised">
                                  <span className={`block h-full rounded-full ${rate >= 0.8 ? "bg-pulse" : "bg-warn"}`} style={{ width: `${rate * 100}%` }} />
                                </span>
                                <span className="whitespace-nowrap text-[15px] text-soft">
                                  {r.hits} of {r.targets}
                                  {r.stopped && <span className="text-warn"> · stopped</span>}
                                </span>
                              </span>
                              <span className="truncate text-[14px] text-muted">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    onOpen(r.model);
                                  }}
                                  className="text-pulse hover:underline"
                                  title={`Open ${W.profile} v${r.model}`}
                                >
                                  {W.Profile} v{r.model}
                                </button>{" "}
                                · {Math.round(r.threshold * 100)}% sure · {day(r.at)} {time(r.at)}
                              </span>
                            </span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </Card>

            {/* iteration 5: model versions moved to Models (side menu); each test links to its version */}
          </div>

          <Card className="relative flex min-w-0 flex-col">
            <Marker n={3} />
            <CardHeader title={shown.length >= 2 ? `Comparing ${shown.map((r) => runName(r, W.tech)).join(", ").replace(/, ([^,]*)$/, " and $1")}` : "Compare"} />
            {shown.length >= 2 ? (
              <Compare runs={shown} />
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center gap-2 px-8 py-10 text-center">
                <span className="text-[17px] font-medium text-bone">
                  {runs.length > 1 ? `Tick ${shown.length ? "one more test" : "two or more tests"} on the left` : runs.length === 1 ? "Save another test to compare" : "Save two tests to compare them"}
                </span>
                <span className="max-w-[46ch] text-[15px] leading-[1.5] text-muted">
                  {W.w("Their results show here side by side, with what was different in how each one was set up.", "Results side by side, with the setup rows that differ marked.")}
                </span>
              </div>
            )}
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

/** iteration 5: both lists are 68 px a row; the tests show three at least, the versions three at most, and the rest scroll */
const ROWS3_TESTS = "min-h-[204px]";

/** iteration 5: the list's order (it was a table sortable by every column; these are the orders worth having) */
type SortKey = "new" | "reached" | "toward";
const SORTS: Record<SortKey, { label: string; by: (a: Run, b: Run) => number }> = {
  new: { label: "Newest", by: (a, b) => b.n - a.n },
  reached: { label: "Reached", by: (a, b) => (b.targets ? b.hits / b.targets : 0) - (a.targets ? a.hits / a.targets : 0) || b.n - a.n },
  toward: { label: "Right way", by: (a, b) => (b.sent ? b.toward / b.sent : 0) - (a.sent ? a.toward / a.sent : 0) || b.n - a.n },
};

/** `better` scores a run (higher is better); `gap` is the smallest difference that isn't normal variation; `setup` rows are flagged when they differ */
type Row = { label: string; value: (r: Run) => ReactNode; better?: (r: Run) => number; gap?: number; setup?: (r: Run) => string; bar?: (r: Run) => number };

function Compare({ runs }: { runs: Run[] }) {
  const W = useWords();
  // results and setup as two tabs, so the comparison fits the screen without scrolling
  const [tab, setTab] = useState<"results" | "setup">("results");
  const { time, day } = clock(useBrowser());
  const results: Row[] = [
    {
      label: "Targets reached",
      value: (r) => `${r.hits} of ${r.targets}${r.stopped ? ", stopped early" : ""}`,
      better: (r) => (r.targets ? r.hits / r.targets : 0),
      gap: 0.2,
      bar: (r) => (r.targets ? r.hits / r.targets : 0),
    },
    {
      label: W.w("Commands toward the target", "Command accuracy"),
      value: (r) => `${r.toward} of ${r.sent}`,
      better: (r) => (r.sent ? r.toward / r.sent : 0),
      gap: 0.1,
      bar: (r) => (r.sent ? r.toward / r.sent : 0),
    },
    {
      label: W.w(`${W.Profile} on recorded ${W.tries}`, "Offline accuracy"),
      value: (r) => (
        <>
          v{r.model} · <Score accuracy={r.accuracy} short />
        </>
      ),
      bar: (r) => r.accuracy,
    },
    { label: W.w("Ignored, not sure enough", "Gated (below θ)"), value: (r) => r.ignored, better: (r) => -r.ignored, gap: 4 },
    { label: W.w("Reached by hand", "Manual (operator)"), value: (r) => r.byHand, better: (r) => -r.byHand, gap: 2 },
    { label: W.w("Average delay", "Mean latency"), value: (r) => secs(r.delay), better: (r) => -r.delay, gap: 50 },
  ];
  // RUN-01: each test's setup, next to its results. Iteration 5: fewer rows, so both tabs take the same room
  const setup: Row[] = [
    { label: W.Profile, value: (r) => `v${r.model}`, setup: (r) => String(r.model) },
    { label: "Only act when sure", value: (r) => <Minimum threshold={r.threshold}>{Math.round(r.threshold * 100)}%</Minimum>, setup: (r) => String(r.threshold) },
    { label: `Training ${W.tries}`, value: (r) => r.tries, setup: (r) => String(r.tries) },
    {
      label: `Noisy ${W.tries}`,
      value: (r) => (r.setup ? (r.setup.noisyUsed ? `${r.setup.noisyUsed} of ${r.setup.noisyTotal} included` : `left out (${r.setup.noisyTotal})`) : "—"),
      setup: (r) => (r.setup ? `${r.setup.noisyUsed}/${r.setup.noisyTotal}` : ""),
    },
    { label: "Dot speed", value: (r) => r.setup?.speed ?? "—", setup: (r) => r.setup?.speed ?? "" },
    { label: "Headset", value: (r) => (r.setup ? `${r.setup.headset.replace("Simulated headset", "Simulated")} · ${r.setup.sensors}` : "—"), setup: (r) => (r.setup ? `${r.setup.headset}${r.setup.sensors}` : "") },
    {
      label: "Notes",
      value: (r) => (r.setup?.cap || r.setup?.felt ? [r.setup?.cap, r.setup?.felt].filter(Boolean).join(" · ") : <span className="text-dim">—</span>),
      setup: (r) => `${r.setup?.cap ?? ""}${r.setup?.felt ?? ""}`,
    },
    {
      label: "Wearer, when",
      value: (r) => (
        <>
          <span className="font-mono">{r.wearer}</span> · {day(r.at)}, {time(r.at)}
        </>
      ),
      setup: (r) => r.wearer,
    },
  ];
  const section = (name: string, rows: Row[]) => (
    <>
      {name && (
      <tr>
        <th colSpan={runs.length + 1} scope="colgroup" className="bg-void/30 px-5 py-1.5 text-left text-[14px] font-medium uppercase tracking-[0.08em] text-muted">
          {name}
        </th>
      </tr>
      )}
      {rows.map((row) => {
        const scores = row.better ? runs.map(row.better) : null;
        const ranked = scores ? scores.slice().sort((a, b) => b - a) : null;
        const best = ranked && ranked[0] - ranked[1] >= (row.gap ?? 0) ? ranked[0] : null;
        const differs = row.setup ? new Set(runs.map(row.setup)).size > 1 : false;
        return (
          <tr key={row.label} className="border-b border-raised last:border-b-0">
            <th scope="row" className="px-5 py-2.5 text-left text-[15px] font-normal text-muted">
              {row.label}
              {differs && <span className="ml-2 rounded border border-warn/50 px-1 text-[13px] text-warn">differs</span>}
            </th>
            {runs.map((r, i) => (
              <td key={r.n} className="px-4 py-2.5 text-soft">
                <span className="flex flex-col gap-1.5">
                  <span>
                    {row.value(r)}
                    {best !== null && scores![i] === best && (
                      <span className="ml-1.5 font-semibold text-bone" aria-label="(clearly better)">
                        ✓
                      </span>
                    )}
                  </span>
                  {/* iteration 5: the rates as bars, so the difference shows at a glance */}
                  {row.bar && (
                    <span className="h-1.5 max-w-[220px] overflow-hidden rounded-full bg-raised" aria-hidden="true">
                      <span className="block h-full rounded-full bg-pulse" style={{ width: `${row.bar(r) * 100}%` }} />
                    </span>
                  )}
                </span>
              </td>
            ))}
          </tr>
        );
      })}
    </>
  );
  const differing = setup.filter((row) => row.setup && new Set(runs.map(row.setup)).size > 1).length;
  return (
    <div className="flex flex-1 flex-col overflow-x-auto">
      <div role="tablist" aria-label="Compare" className="flex gap-1 border-b border-raised px-5 pt-2">
        {(
          [
            ["results", "Results"],
            ["setup", differing ? `Setup · ${differing} differ` : "Setup"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`-mb-px border-b-2 px-3 py-2 text-[15px] transition-colors ${tab === id ? "border-pulse text-bone" : "border-transparent text-muted hover:text-soft"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {/* iteration 5: a fixed label column, so the tests share the rest of the width evenly. Both tabs are laid out in one
          place (the one not shown is hidden), so switching tabs never changes the card's height */}
      <div className="grid flex-1 grid-cols-[minmax(0,1fr)]">
        {(["results", "setup"] as const).map((id) => (
          <div key={id} role="tabpanel" aria-hidden={tab !== id || undefined} inert={tab !== id} className={`col-start-1 row-start-1 flex min-w-0 flex-col ${tab === id ? "" : "invisible"}`}>
            <table className="w-full min-w-[520px] table-fixed text-[16px]">
              <thead>
                <tr className="border-b border-raised text-left text-[15px] text-muted">
                  <th className="w-[210px] px-5 py-2 font-normal" />
                  {runs.map((r) => (
                    <th key={r.n} className="px-4 py-2 font-medium text-bone">
                      {runName(r, W.tech)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>{section("", id === "results" ? results : setup)}</tbody>
            </table>
            {/* iteration 5: one note per tab, the one that explains what's on screen, at the card's bottom */}
            <p className="mt-auto px-5 py-3 text-[15px] leading-[1.5] text-muted">
              {id === "results" ? (
                <>
                  {W.w("Random commands would reach", "Chance:")} {chanceText(runs[0].targets).replace("guessing: ", "")} of {runs[0].targets}. ✓ marks a clearly better value.{" "}
                  <Hint as="span" className="">Small differences are normal between tests.</Hint>
                </>
              ) : (
                <>&ldquo;Differs&rdquo; marks a setup that changed, which may explain a different result.</>
              )}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

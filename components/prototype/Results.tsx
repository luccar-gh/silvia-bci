"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { chanceText, runName, type Model, type Run } from "./model";
import { ArrowIcon, Badge, Button, Card, CardHeader, CheckIcon, StepFooter, StepHeader } from "./ui";
import { Marker } from "./notes";
import { Hint, Minimum, Score, useWords } from "./words";

/**
 * Point 14 · TEST RESULTS (ITERATION_3_DECISIONS.md), open any time from the menu.
 * Iteration 4:
 * - RUN-03: every saved test in one table you can sort by any column; tick any number of tests
 *   to compare them, instead of one column per test.
 * - RUN-01: the comparison shows each test's setup (settings, noisy tries, headset and sensors,
 *   notes) next to its results, and marks the rows where the setup differs.
 * - RES-06 / D3: Export is a disabled button with "Coming later" until it works.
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

type Col = { key: string; label: string; value: (r: Run) => number; show: (r: Run) => ReactNode };

export function Results({
  runs,
  profiles,
  model,
  onUse,
  canTest,
  onTest,
}: {
  runs: Run[];
  profiles: Model[];
  /** the profile in use */
  model: Model | null;
  /** use an older version again */
  onUse: (version: number) => void;
  canTest: boolean;
  onTest: () => void;
}) {
  const W = useWords();
  const { time, day } = clock(useBrowser());
  // the two newest are compared first
  const [picked, setPicked] = useState<number[]>(() => runs.slice(-2).map((r) => r.n));
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 }>({ key: "n", dir: -1 });
  const toggle = (n: number) => setPicked((p) => (p.includes(n) ? p.filter((x) => x !== n) : [...p, n]));
  const shown = runs.filter((r) => picked.includes(r.n));
  const title = W.w("Test results", "Runs");

  const cols: Col[] = [
    { key: "n", label: W.w("Test", "Run"), value: (r) => r.n, show: (r) => runName(r, W.tech) },
    { key: "hits", label: "Reached", value: (r) => (r.targets ? r.hits / r.targets : 0), show: (r) => `${r.hits} of ${r.targets}${r.stopped ? " (stopped)" : ""}` },
    { key: "toward", label: "Toward target", value: (r) => (r.sent ? r.toward / r.sent : 0), show: (r) => `${r.toward} of ${r.sent}` },
    { key: "ignored", label: "Ignored", value: (r) => r.ignored, show: (r) => r.ignored },
    { key: "delay", label: W.w("Delay", "Latency"), value: (r) => r.delay, show: (r) => secs(r.delay) },
    { key: "model", label: W.Profile, value: (r) => r.model, show: (r) => `v${r.model}` },
    { key: "threshold", label: "Min. sure", value: (r) => r.threshold, show: (r) => `${Math.round(r.threshold * 100)}%` },
    { key: "tries", label: W.Tries, value: (r) => r.tries, show: (r) => r.tries },
    { key: "at", label: "When", value: (r) => r.at.getTime(), show: (r) => `${day(r.at)} ${time(r.at)}` },
  ];
  const col = cols.find((c) => c.key === sort.key) ?? cols[0];
  const sorted = runs.slice().sort((a, b) => (col.value(a) - col.value(b)) * sort.dir);

  return (
    <>
      <div className="flex flex-1 flex-col gap-6 short:gap-5">
        <StepHeader
          n={7}
          title={title}
          lead={W.w(
            "Every test you saved, with the setup it used. Sort by any column, and tick tests to compare them.",
            "Every saved run with its model version and setup. Sort, and select runs to compare.",
          )}
          right={
            // RES-06 / D3: disabled until it works
            <span title="Coming later" className="relative">
              <Marker n={4} className="-left-3 -top-3" />
              <Button variant="secondary" disabled aria-disabled="true">
                Export · coming later
              </Button>
            </span>
          }
        />

        <Card className="relative flex flex-col">
          <Marker n={1} />
          <CardHeader title={`Saved ${W.w("tests", "runs")}`} sub={runs.length > 1 ? `Click a column to sort it. Tick ${W.w("tests", "runs")} to compare them below.` : undefined} />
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
            <div className="max-h-[230px] overflow-auto">
              <table className="w-full text-[16px]">
                <thead className="sticky top-0 z-[1] bg-surface">
                  <tr className="border-b border-raised text-left">
                    <th className="w-12 px-5 py-2 font-normal">
                      <span className="sr-only">Compare</span>
                    </th>
                    {cols.map((c) => {
                      const on = sort.key === c.key;
                      return (
                        <th key={c.key} aria-sort={on ? (sort.dir === 1 ? "ascending" : "descending") : "none"} className="whitespace-nowrap px-2 py-2 font-normal">
                          <button
                            type="button"
                            onClick={() => setSort((s) => ({ key: c.key, dir: s.key === c.key ? ((-s.dir) as 1 | -1) : -1 }))}
                            className={`inline-flex items-center gap-1 rounded px-1 text-[15px] hover:text-bone ${on ? "text-bone" : "text-muted"}`}
                          >
                            {c.label}
                            <span aria-hidden="true" className={on ? "text-pulse" : "text-dim"}>
                              {on ? (sort.dir === 1 ? "↑" : "↓") : "↕"}
                            </span>
                          </button>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((r) => {
                    const on = picked.includes(r.n);
                    return (
                      <tr key={r.n} className={`border-b border-raised last:border-b-0 ${on ? "bg-neural/[0.06]" : "hover:bg-raised/30"}`}>
                        <td className="px-5 py-2">
                          <label className="flex cursor-pointer items-center has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-pulse">
                            <input type="checkbox" checked={on} onChange={() => toggle(r.n)} className="sr-only" aria-label={`Compare ${runName(r, W.tech)}`} />
                            <span aria-hidden="true" className={`flex h-5 w-5 items-center justify-center rounded-md border ${on ? "border-neural bg-neural text-white" : "border-divider"}`}>
                              {on && <CheckIcon className="h-3.5 w-3.5" />}
                            </span>
                          </label>
                        </td>
                        {cols.map((c) => (
                          <td key={c.key} className={`whitespace-nowrap px-3 py-2 ${c.key === "n" ? "font-medium text-bone" : "text-soft"}`}>
                            {c.show(r)}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* iteration 4: the profile versions show only once there's a choice (two or more); with one, the comparison takes the width.
            The fold on what Export will include is gone: the button already says "coming later" */}
        <div className={`grid grid-cols-1 items-start gap-6 ${profiles.length > 1 ? "xl:grid-cols-[minmax(0,1fr)_340px]" : ""}`}>
          <Card className="relative flex min-w-0 flex-col">
            <Marker n={3} />
            <CardHeader
              title={shown.length >= 2 ? `Comparing ${shown.length} ${W.w("tests", "runs")}` : "Compare"}
              sub={shown.length < 2 ? (runs.length > 1 ? `Tick ${shown.length ? "one more test" : "two or more tests"} above.` : "Save two tests to compare them.") : undefined}
            />
            {shown.length >= 2 && <Compare runs={shown} />}
          </Card>

          {profiles.length > 1 && (
            <Card className="relative flex flex-col">
              <Marker n={2} />
              <CardHeader title={`${W.Profile} versions`} />
              <ul className="flex flex-col">
                {profiles
                  .slice()
                  .sort((a, b) => b.version - a.version)
                  .map((p) => {
                    const inUse = model?.version === p.version;
                    return (
                      <li key={p.version} className="flex items-center gap-3 border-b border-raised px-5 py-2.5 text-[16px] last:border-b-0">
                        <span className="w-8 font-mono text-[16px] text-bone">v{p.version}</span>
                        <span className="flex min-w-0 flex-1 flex-col">
                          <Score accuracy={p.accuracy} short />
                          <span className="truncate text-[14px] text-muted">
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
            </Card>
          )}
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

/** `better` scores a run (higher is better); `gap` is the smallest difference that isn't normal variation; `setup` rows are flagged when they differ */
type Row = { label: string; value: (r: Run) => ReactNode; better?: (r: Run) => number; gap?: number; setup?: (r: Run) => string };

function Compare({ runs }: { runs: Run[] }) {
  const W = useWords();
  // results and setup as two tabs, so the comparison fits the screen without scrolling
  const [tab, setTab] = useState<"results" | "setup">("results");
  const { time, day } = clock(useBrowser());
  const results: Row[] = [
    { label: "Targets reached", value: (r) => `${r.hits} of ${r.targets} (${chanceText(r.targets)})${r.stopped ? ", stopped early" : ""}`, better: (r) => (r.targets ? r.hits / r.targets : 0), gap: 0.2 },
    { label: "Commands toward the target", value: (r) => `${r.toward} of ${r.sent}`, better: (r) => (r.sent ? r.toward / r.sent : 0), gap: 0.1 },
    { label: "Ignored, not sure enough", value: (r) => r.ignored, better: (r) => -r.ignored, gap: 4 },
    { label: "Reached by hand", value: (r) => r.byHand, better: (r) => -r.byHand, gap: 2 },
    { label: W.w("Average delay", "Mean latency"), value: (r) => secs(r.delay), better: (r) => -r.delay, gap: 50 },
  ];
  // RUN-01: each test's setup, next to its results
  const setup: Row[] = [
    {
      label: W.Profile,
      value: (r) => (
        <>
          v{r.model} · <Score accuracy={r.accuracy} short />
        </>
      ),
      setup: (r) => String(r.model),
    },
    { label: "Only act when sure", value: (r) => <Minimum threshold={r.threshold}>{Math.round(r.threshold * 100)}%</Minimum>, setup: (r) => String(r.threshold) },
    { label: `Training ${W.tries}`, value: (r) => r.tries, setup: (r) => String(r.tries) },
    {
      label: `Noisy ${W.tries}`,
      value: (r) => (r.setup ? (r.setup.noisyUsed ? `${r.setup.noisyUsed} of ${r.setup.noisyTotal} included` : `left out (${r.setup.noisyTotal})`) : "—"),
      setup: (r) => (r.setup ? `${r.setup.noisyUsed}/${r.setup.noisyTotal}` : ""),
    },
    { label: "Dot speed", value: (r) => r.setup?.speed ?? "—", setup: (r) => r.setup?.speed ?? "" },
    { label: "Headset and sensors", value: (r) => (r.setup ? `${r.setup.headset} · ${r.setup.sensors}` : "—"), setup: (r) => (r.setup ? `${r.setup.headset}${r.setup.sensors}` : "") },
    { label: "Cap placement", value: (r) => r.setup?.cap ?? <span className="text-dim">—</span>, setup: (r) => r.setup?.cap ?? "" },
    { label: "How the wearer felt", value: (r) => r.setup?.felt ?? <span className="text-dim">—</span>, setup: (r) => r.setup?.felt ?? "" },
    { label: "When", value: (r) => `${day(r.at)}, ${time(r.at)}` },
    { label: "Wearer", value: (r) => <span className="font-mono">{r.wearer}</span>, setup: (r) => r.wearer },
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
            <th scope="row" className="whitespace-nowrap px-5 py-[7px] text-left text-[15px] font-normal text-muted">
              {row.label}
              {differs && <span className="ml-2 rounded border border-warn/50 px-1 text-[13px] text-warn">differs</span>}
            </th>
            {runs.map((r, i) => (
              <td key={r.n} className="px-4 py-[7px] text-soft">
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
    </>
  );
  const differing = setup.filter((row) => row.setup && new Set(runs.map(row.setup)).size > 1).length;
  return (
    <div className="overflow-x-auto">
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
      <table className="w-full min-w-[520px] text-[16px]">
        <thead>
          <tr className="border-b border-raised text-left text-[15px] text-muted">
            <th className="px-5 py-2 font-normal" />
            {runs.map((r) => (
              <th key={r.n} className="px-4 py-2 font-medium text-bone">
                {runName(r, W.tech)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{tab === "results" ? section("", results) : section("", setup)}</tbody>
        <tfoot>
          <tr>
            <td colSpan={runs.length + 1} className="px-5 py-2.5 text-[15px] leading-[1.5] text-muted">
              ✓ marks a clearly better value; smaller differences are normal between tests. <Hint as="span" className="">&ldquo;Differs&rdquo; marks a setup that changed, which may explain a different result.</Hint>
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

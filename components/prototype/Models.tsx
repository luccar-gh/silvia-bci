"use client";

import { ALGOS, DEFAULT_SETTINGS, SETTING_OPTIONS, type Model, type Run } from "./model";
import { ArrowIcon, Button, Card, StepFooter, StepHeader, UseButton } from "./ui";
import { Marker } from "./notes";
import { Score, useWords } from "./words";

/**
 * Iteration 5: every trained model version in one list, as a model registry is in data-science tools: how each
 * was trained, how it scored, its best live test, and which one is in use. A row opens the version's own page (its tests,
 * tune and retrain). Test results lists the tests.
 */
export function Models({
  profiles,
  runs,
  inUse,
  wearer,
  onOpen,
  onUse,
  onTrain,
}: {
  profiles: Model[];
  runs: Run[];
  inUse: number | null;
  /** the recording's wearer, for versions saved before models kept theirs */
  wearer?: string;
  onOpen: (version: number) => void;
  onUse: (version: number) => void;
  onTrain: () => void;
}) {
  const W = useWords();
  const versions = profiles.slice().sort((a, b) => b.version - a.version);
  const band = (m: Model) => SETTING_OPTIONS.band.find((o) => o.value === (m.settings ?? DEFAULT_SETTINGS).band)?.label;
  const settings = (m: Model) => {
    const s = m.settings ?? DEFAULT_SETTINGS;
    return `${band(m)} · ${s.filters} filters · ${s.window} s`;
  };
  const best = (m: Model) => {
    const tests = runs.filter((r) => r.model === m.version);
    if (!tests.length) return null;
    const top = tests.reduce((a, b) => (b.hits / Math.max(b.targets, 1) > a.hits / Math.max(a.targets, 1) ? b : a));
    return { top, count: tests.length };
  };
  const cols = "grid grid-cols-[64px_72px_minmax(0,1.1fr)_minmax(0,1.5fr)_64px_minmax(0,1fr)_minmax(0,1.1fr)_104px] items-center gap-4";

  return (
    <>
      <div className="flex flex-1 flex-col gap-6 short:gap-5">
        <StepHeader
          title="Models"
          lead="Every model version you've trained, and the wearer it's for. Open one to see its tests, tune it or retrain it."
        />
        {versions.length ? (
          <Card className="relative flex min-h-0 flex-1 flex-col">
            <Marker n={1} />
            <div className={`${cols} border-b border-raised px-5 py-3 text-[14px] text-muted`}>
              <span>Version</span>
              <span>Wearer</span>
              <span>Method</span>
              <span>Settings</span>
              <span>{W.Tries}</span>
              <span>Accuracy</span>
              <span>Best live test</span>
              <span className="sr-only">In use</span>
            </div>
            <ul className="flex flex-col overflow-y-auto" data-lenis-prevent>
              {versions.map((m) => {
                const b = best(m);
                return (
                  <li key={m.version} className={`${cols} border-b border-raised px-5 py-3 text-[15px] last:border-b-0 hover:bg-raised/30`}>
                    <button type="button" onClick={() => onOpen(m.version)} className="w-fit font-mono text-[16px] text-pulse hover:underline" title={`Open v${m.version}`}>
                      v{m.version}
                    </button>
                    <span className="font-mono text-[14px] text-soft">{m.wearer ?? wearer ?? "—"}</span>
                    <span className="truncate text-bone">{ALGOS[m.algo ?? "csp"].name}</span>
                    <span className="truncate text-soft">{settings(m)}</span>
                    <span className="text-soft">{m.used}</span>
                    <Score accuracy={m.accuracy} short />
                    <span className="truncate text-soft">
                      {b ? (
                        <>
                          {b.top.hits} of {b.top.targets} reached
                          {b.count > 1 && <span className="text-muted"> · {b.count} tests</span>}
                        </>
                      ) : (
                        <span className="text-muted">Not tested</span>
                      )}
                    </span>
                    <UseButton inUse={inUse === m.version} onClick={() => onUse(m.version)} />
                  </li>
                );
              })}
            </ul>
          </Card>
        ) : (
          <Card className="flex flex-col items-start gap-3 p-5">
            <p className="text-[16px] text-soft">No model yet. Train one from your recording; every version you train shows here.</p>
            <Button size="sm" onClick={onTrain}>
              Go to Train model <ArrowIcon />
            </Button>
          </Card>
        )}
      </div>

      <StepFooter status={versions.length ? `${versions.length} ${versions.length === 1 ? "version" : "versions"}${inUse ? ` · v${inUse} in use` : ""}. Click a version to open it.` : "Models you train are kept here."}>
        <Button variant="secondary" onClick={onTrain}>
          Train model
        </Button>
      </StepFooter>
    </>
  );
}

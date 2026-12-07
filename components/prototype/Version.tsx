"use client";

import { useEffect, useRef, useState } from "react";
import { ALGOS, ALGO_IDS, DEFAULT_SETTINGS, RECOMMENDED_TRIES, SETTING_OPTIONS, runName, sameSettings, type Algo, type Model, type Run, type TrainSettings } from "./model";
import { AlertIcon, ArrowIcon, Button, Card, CardHeader, CheckIcon, StepFooter, StepHeader, TILES, UseButton } from "./ui";
import { Marker } from "./notes";
import { useWords } from "./words";

/**
 * Iteration 5: one model version on its own. See how it did without comparing it to anything, then improve it:
 * add data and retrain, or tune its settings and retrain. Each retrain is a new version that keeps its settings, so the
 * difference stays visible; comparing is still one click away (Test results).
 */

const pct = (v: number) => `${Math.round(v * 100)}%`;
const bandLabel = (b: TrainSettings["band"]) => SETTING_OPTIONS.band.find((o) => o.value === b)?.label ?? b;
const windowLabel = (w: TrainSettings["window"]) => SETTING_OPTIONS.window.find((o) => o.value === w)?.label ?? `${w} s`;

export function Version({
  model,
  inUse,
  runs,
  nextVersion,
  canTrain,
  onUse,
  onTune,
  onSave,
  onAddData,
  onTest,
  onCompare,
  onBack,
}: {
  model: Model;
  /** whether this version is the one in use */
  inUse: boolean;
  /** every saved test; this page shows the ones that used this version */
  runs: Run[];
  nextVersion: number;
  /** a recording to retrain on is still there */
  canTrain: boolean;
  onUse: () => void;
  /** train a candidate from the same trials with these settings, not saved */
  onTune: (algo: Algo, settings: TrainSettings) => Model | null;
  /** save a candidate as the next version */
  onSave: (candidate: Model) => void;
  onAddData: () => void;
  onTest: () => void;
  onCompare: () => void;
  onBack: () => void;
}) {
  const W = useWords();
  const algo = model.algo ?? "csp";
  const settings = model.settings ?? DEFAULT_SETTINGS;
  const [draftAlgo, setDraftAlgo] = useState<Algo>(algo);
  const [draft, setDraft] = useState<TrainSettings>(settings);
  const [training, setTraining] = useState(false);
  // iteration 5: a tuned model is a candidate until you save it
  const [candidate, setCandidate] = useState<Model | null>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const changed = draftAlgo !== algo || !sameSettings(draft, settings);
  const tests = runs.filter((r) => r.model === model.version).sort((a, b) => b.n - a.n);
  const at = new Date(model.at);

  const tune = () => {
    setTraining(true);
    // simulated: a short job, then the new version opens
    timer.current = window.setTimeout(() => {
      setTraining(false);
      setCandidate(onTune(draftAlgo, draft));
    }, 1800);
  };

  const row = (k: string, v: React.ReactNode) => (
    <div key={k} className="flex items-baseline justify-between gap-4 py-1.5 short:py-1">
      <dt className="text-muted">{k}</dt>
      <dd className="text-right text-bone">{v}</dd>
    </div>
  );

  const field = <K extends keyof TrainSettings>(key: K, label: string) => (
    <label className="flex flex-col gap-1.5">
      <span className="text-[14px] text-muted">{label}</span>
      <select
        id={`tune-${key}`}
        value={String(draft[key])}
        disabled={training}
        onChange={(e) => {
          const raw = e.target.value;
          setDraft((d) => ({ ...d, [key]: typeof d[key] === "number" ? Number(raw) : raw }));
          setCandidate(null);
        }}
        className="h-10 rounded-lg border border-divider bg-surface px-3 text-[15px] text-bone outline-none focus:border-pulse"
      >
        {SETTING_OPTIONS[key].map((o) => (
          <option key={String(o.value)} value={String(o.value)}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <>
      <div className="flex flex-1 flex-col gap-6 short:gap-5">
        <div className="flex flex-col gap-2">
          <StepHeader
            title={`${W.Profile} v${model.version}`}
            lead={`${ALGOS[algo].name} · ${model.wearer ? `wearer ${model.wearer} · ` : ""}trained on ${W.count(model.used)} · ${model.kind === "update" && model.from ? `updated from v${model.from}` : "new"} · ${at.toLocaleDateString([], { day: "numeric", month: "short" })}, ${at.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`}
            right={<UseButton inUse={inUse} onClick={onUse} />}
          />
        </div>

        {/* what it is and how it did, on its own */}
        <div className={TILES}>
          <Card className="relative flex flex-col">
            <Marker n={1} />
            <CardHeader title="Results" sub="On trials it didn't learn from" />
            <div className="flex flex-1 flex-col gap-3 px-5 py-4 short:py-3">
              <span className="text-[30px] font-semibold leading-[1.1] tracking-[-0.02em] text-pulse">
                {pct(model.accuracy)} <span className="text-[18px] font-medium text-muted">accuracy</span>
              </span>
              <dl className="flex flex-col divide-y divide-raised border-y border-raised text-[15px]">
                {row("Likely between", `${pct(model.low)} and ${pct(model.high)}`)}
                {row("Left hand", `${model.per.LEFT.ok} of ${model.per.LEFT.total}`)}
                {row("Right hand", `${model.per.RIGHT.ok} of ${model.per.RIGHT.total}`)}
                {row("Guessing would get", "50%")}
              </dl>
              <p className={`mt-auto flex items-center gap-2 text-[15px] ${model.ready ? "text-pulse" : "text-warn"}`}>
                {model.ready ? <CheckIcon className="h-4 w-4" /> : <AlertIcon className="h-4 w-4" />}
                {model.ready ? (model.used < RECOMMENDED_TRIES ? "Ready to test" : "Ready to use") : "Not ready yet"}
              </p>
            </div>
          </Card>

          <Card className="relative flex flex-col">
            <Marker n={2} />
            <CardHeader title="How it was trained" />
            <dl className="flex flex-col divide-y divide-raised px-5 py-2 text-[15px]">
              {row("Method", ALGOS[algo].name)}
              {row("Frequency band", bandLabel(settings.band))}
              {row("Spatial filters", String(settings.filters))}
              {row("Regularisation", settings.shrinkage === "auto" ? "Automatic" : "None")}
              {row("Window per decision", windowLabel(settings.window))}
              {row("Trials", `${model.used} (${model.per.LEFT.total} LEFT · ${model.per.RIGHT.total} RIGHT)`)}
            </dl>
          </Card>

          <Card className="relative flex flex-col">
            <Marker n={3} />
            <CardHeader title="Live tests" sub={tests.length ? `${tests.length} with this version` : undefined} />
            {tests.length ? (
              <ul className="flex flex-col divide-y divide-raised">
                {tests.slice(0, 4).map((r) => (
                  <li key={r.n}>
                    {/* iteration 5: each test opens Test results, where tests are compared */}
                    <button type="button" onClick={onCompare} title="Open in Test results" className="group flex w-full items-center justify-between gap-3 px-5 py-2.5 text-left text-[15px] hover:bg-raised/30">
                      <span className="text-pulse group-hover:underline">{runName(r)}</span>
                      <span className="text-soft">
                        {r.hits} of {r.targets} reached
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="flex flex-1 flex-col items-start gap-3 px-5 py-4">
                <p className="text-[15px] leading-[1.5] text-muted">Not tested live yet. A live test shows how it does with the wearer, beyond the recorded trials.</p>
                <Button size="sm" variant="secondary" onClick={onTest} disabled={!inUse} title={inUse ? undefined : "Use this version first"}>
                  Test it live
                </Button>
              </div>
            )}
          </Card>
        </div>

        {/* improve it: more data, or other settings; either way a new version */}
        <Card className="relative flex flex-col">
          <Marker n={4} />
          <CardHeader title="Improve it" sub={`A retrain you save becomes v${nextVersion}; this version stays saved.`} />
          <div className="grid grid-cols-1 gap-6 px-5 py-4 short:py-3 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,2fr)] xl:gap-0 xl:divide-x xl:divide-raised">
            <div className="flex flex-col items-start gap-2 xl:pr-6">
              <span className="text-[16px] font-medium text-bone">Add data and retrain</span>
              <p className="text-[15px] leading-[1.5] text-muted">
                Record more {W.tries}, then train v{nextVersion} on them too. Usually the biggest gain.
              </p>
              <Button size="sm" variant="secondary" onClick={onAddData} className="mt-auto">
                Record more <ArrowIcon />
              </Button>
            </div>
            <div className="flex flex-col gap-3 xl:pl-6">
              <span className="text-[16px] font-medium text-bone">Tune and retrain</span>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
                <label className="flex flex-col gap-1.5">
                  <span className="text-[14px] text-muted">Method</span>
                  <select
                    id="tune-algo"
                    value={draftAlgo}
                    disabled={training}
                    onChange={(e) => {
                      setDraftAlgo(e.target.value as Algo);
                      setCandidate(null);
                    }}
                    className="h-10 rounded-lg border border-divider bg-surface px-3 text-[15px] text-bone outline-none focus:border-pulse"
                  >
                    {ALGO_IDS.map((a) => (
                      <option key={a} value={a}>
                        {ALGOS[a].name}
                      </option>
                    ))}
                  </select>
                </label>
                {field("band", "Frequency band")}
                {field("filters", "Spatial filters")}
                {field("shrinkage", "Regularisation")}
                {field("window", "Window")}
              </div>
              {candidate ? (
                // the candidate's result next to this version's; saved only on "Save as vN"
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-neural/40 bg-neural/[0.06] px-4 py-2.5" role="status">
                  <span className="text-[15px] text-soft">
                    With these settings: <span className="font-medium text-pulse">{pct(candidate.accuracy)}</span>{" "}
                    <span className="text-muted">
                      ({pct(candidate.low)}–{pct(candidate.high)}) · v{model.version}: {pct(model.accuracy)}
                    </span>
                  </span>
                  <span className="ml-auto flex items-center gap-2">
                    <Button size="sm" variant="secondary" onClick={() => setCandidate(null)}>
                      Discard
                    </Button>
                    <Button size="sm" onClick={() => onSave(candidate)}>
                      Save as v{nextVersion}
                    </Button>
                  </span>
                </div>
              ) : (
              <div className="flex flex-wrap items-center gap-3">
                <Button size="sm" onClick={tune} disabled={!changed || !canTrain} loading={training}>
                  {training ? "Training…" : "Train with these settings"}
                </Button>
                <span className="text-[14px] text-muted">
                  {!canTrain
                    ? "The recording it learned from isn't here any more."
                    : changed
                      ? `Same ${W.count(model.used)}, new settings. You'll see the result before saving.`
                      : "Change a setting, train, then save it if it's better. Defaults: CSP + LDA, 8–30 Hz, 4 filters, automatic, 1 s."}
                </span>
              </div>
              )}
            </div>
          </div>
        </Card>
      </div>

      <StepFooter status={inUse ? `v${model.version} is the version in use.` : `v${model.version} is saved, not in use.`}>
        <Button variant="secondary" onClick={onBack}>
          Back
        </Button>
        <Button variant="secondary" onClick={onCompare}>
          Compare in Test results
        </Button>
      </StepFooter>
    </>
  );
}

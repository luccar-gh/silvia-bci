"use client";

import { useEffect, useState, type ReactNode } from "react";
import { READY, trainModel, type Cue, type Model, type Session } from "./model";
import { AlertIcon, ArrowIcon, Badge, Button, Card, CheckIcon, Spinner, StepFooter, StepHeader } from "./ui";
import { CardHeader, HALVES, Stat, TILES, WORK_SIDE } from "./ui";
import { Marker } from "./notes";

/**
 * Step 4 · TRAIN MODEL (story map v2)
 * - Choose which recordings to train on.
 * - [Silvia] See the training progress until the model is ready.
 * - See how accurate and fast the model is so I know if it's ready.
 * - See where the model is unsure so I can retrain before going live.
 */

const STAGES = [
  { name: "Cleaning the signal", text: "Filtering out noise and blinks.", ms: 1600 },
  { name: "Finding patterns", text: "Learning what LEFT and RIGHT look like for this person.", ms: 2600 },
  { name: "Checking accuracy", text: "Testing the model on trials it hasn't seen.", ms: 1800 },
];
const TOTAL = STAGES.reduce((s, x) => s + x.ms, 0);
/** when each stage ends, in ms from the start */
const ENDS = STAGES.map((_, i) => STAGES.slice(0, i + 1).reduce((s, x) => s + x.ms, 0));
type Phase = "choose" | "training" | "result";

const pct = (v: number) => `${Math.round(v * 100)}%`;

export function Train({
  session,
  model,
  nextVersion,
  onModel,
  onNext,
  onRecordMore,
}: {
  session: Session | null;
  model: Model | null;
  /** versions keep counting up, also after new trials make a model out of date */
  nextVersion: number;
  onModel: (m: Model) => void;
  onNext: () => void;
  onRecordMore: () => void;
}) {
  const [phase, setPhase] = useState<Phase>(model ? "result" : "choose");
  const [include, setInclude] = useState(true);
  const [elapsed, setElapsed] = useState(0);

  const trials = session?.trials ?? [];
  const used = trials.filter((t) => t.use);
  const per: Record<Cue, number> = { LEFT: used.filter((t) => t.cue === "LEFT").length, RIGHT: used.filter((t) => t.cue === "RIGHT").length };
  const enough = include && per.LEFT >= 2 && per.RIGHT >= 2;

  // the training job: queued → running (three stages) → done
  useEffect(() => {
    if (phase !== "training" || !session) return;
    const t0 = performance.now();
    const id = window.setInterval(() => {
      const e = performance.now() - t0;
      if (e < TOTAL) return setElapsed(e);
      window.clearInterval(id);
      setElapsed(TOTAL);
      onModel(trainModel(session.trials, nextVersion));
      setPhase("result");
    }, 100);
    return () => window.clearInterval(id);
  }, [phase, session, nextVersion, onModel]);

  const start = () => {
    setElapsed(0);
    setPhase("training");
  };

  // where the training is now
  const stage = ENDS.findIndex((end) => end > elapsed);
  const left = Math.max(0, Math.ceil((TOTAL - elapsed) / 1000));

  return (
    <>
      <div className="flex flex-1 flex-col gap-8 short:gap-6">
        <StepHeader
          n={4}
          title="Train model"
          lead="Silvia learns what this person's LEFT and RIGHT look like, then tells you how well it works before you use it."
        />

        {phase === "choose" && (
          <div className={HALVES}>
            <Card className="flex flex-col">
              <CardHeader title="Recordings to train on" />
              {session ? (
                <label className="flex cursor-pointer items-start gap-4 px-5 py-4 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-pulse">
                  <input type="checkbox" checked={include} onChange={(e) => setInclude(e.target.checked)} className="sr-only" />
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                      include ? "border-neural bg-neural text-white" : "border-divider"
                    }`}
                  >
                    {include && <CheckIcon className="h-3.5 w-3.5" />}
                  </span>
                  <span className="flex flex-1 flex-col gap-1">
                    <span className="text-[15px] text-bone">Session 1 · {session.participant}</span>
                    <span className="text-[13.5px] text-muted">
                      Today · {used.length} of {trials.length} trials used
                      {trials.length > used.length && ` (${trials.length - used.length} left out)`}
                    </span>
                    <span className="mt-1 flex gap-2">
                      <Badge tone="blue">{per.LEFT} LEFT</Badge>
                      <Badge tone="blue">{per.RIGHT} RIGHT</Badge>
                    </span>
                  </span>
                </label>
              ) : (
                <p className="px-5 py-4 text-[14px] text-muted">No recordings yet.</p>
              )}
            </Card>

            <Card className="flex flex-col">
              <CardHeader title="How it learns" />
              <div className="flex flex-col gap-4 px-5 py-4">
                <p className="text-[14.5px] leading-[23px] text-soft">
                  From your template: <span className="text-bone">Left or right hand</span>. No settings to choose.
                </p>
                <ol className="flex flex-wrap items-center gap-2 text-[13.5px] text-soft">
                  {STAGES.map((s, i) => (
                    <li key={s.name} className="flex items-center gap-2">
                      <span className="rounded-md border border-raised px-2.5 py-1">{s.name}</span>
                      {i < STAGES.length - 1 && <ArrowIcon className="h-3.5 w-3.5 text-dim" />}
                    </li>
                  ))}
                </ol>
                <Details>
                  Band-pass filter 8–30 Hz · common spatial patterns (4 filters) · linear discriminant analysis (LDA) · accuracy from 5-fold
                  cross-validation.
                </Details>
              </div>
            </Card>
          </div>
        )}

        {phase === "training" && (
          <div className={WORK_SIDE}>
          <Card className="relative flex flex-col">
            <Marker n={1} />
            <div className="flex min-h-[52px] items-center gap-3 border-b border-raised px-5 py-2.5">
              <Spinner className="h-4 w-4 text-pulse" />
              <h2 className="text-[15px] font-semibold text-bone">Training model v{nextVersion}</h2>
              <span className="ml-auto font-mono text-[12.5px] text-muted">about {left} s left</span>
            </div>
            <div className="flex flex-col gap-5 p-5">
              <div className="flex items-center gap-4">
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-raised">
                  <span className="block h-full rounded-full bg-pulse transition-[width] duration-100" style={{ width: `${(elapsed / TOTAL) * 100}%` }} />
                </span>
                <span className="w-11 text-right font-mono text-[13px] text-bone">{Math.round((elapsed / TOTAL) * 100)}%</span>
              </div>
              <ol className="relative flex flex-col gap-3" aria-live="polite">
                <Marker n={2} className="-left-[34px] top-0" />
                {STAGES.map((s, i) => {
                  const done = i < stage || stage === -1;
                  const now = i === stage;
                  return (
                    <li key={s.name} className="flex items-start gap-3">
                      <span
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                          done ? "border-neural bg-neural text-white" : now ? "border-pulse text-pulse" : "border-divider text-dim"
                        }`}
                      >
                        {done ? <CheckIcon className="h-3.5 w-3.5" /> : now ? <Spinner className="h-3.5 w-3.5" /> : <span className="font-mono text-[11px]">{i + 1}</span>}
                      </span>
                      <span className="flex flex-col">
                        <span className={`text-[15px] ${done || now ? "text-bone" : "text-muted"}`}>{s.name}</span>
                        <span className="text-[13.5px] text-muted">{s.text}</span>
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          </Card>
          <Card className="flex flex-col">
            <CardHeader title="Training on" />
            <div className="flex flex-col gap-3 p-5 text-[14px] leading-[21px] text-soft">
              <span className="text-bone">Session 1 · {session?.participant}</span>
              <span>
                {used.length} trials: {per.LEFT} LEFT and {per.RIGHT} RIGHT.
              </span>
              <span className="text-muted">Silvia keeps part of the trials aside to test itself, so the accuracy isn&apos;t flattering.</span>
            </div>
          </Card>
          </div>
        )}

        {phase === "result" && model && (
          <div className="flex flex-col gap-6 short:gap-5">
            <div className={TILES}>
              <Stat label="Accuracy" value={pct(model.accuracy)} note={`Gets it right about ${Math.round(model.accuracy * 10)} times out of 10.`}>
                <Marker n={3} />
              </Stat>
              <Stat label="Speed" value={model.latency} unit="ms" note="Fast enough to move a cursor or play a simple game." />
              <Card className={`relative flex flex-col gap-1 p-5 ${model.ready ? "border-neural/50 bg-neural/[0.07]" : "border-warn/40 bg-warn/[0.06]"}`}>
                <Marker n={4} />
                <Marker n={6} className="-right-3 -top-3" />
                <span className="text-[13.5px] text-muted">Model v{model.version}</span>
                <span className={`flex items-center gap-2 text-[30px] font-semibold leading-[1.47] tracking-[-0.02em] ${model.ready ? "text-pulse" : "text-warn"}`}>
                  {model.ready ? <CheckIcon className="h-7 w-7" /> : <AlertIcon className="h-7 w-7" />}
                  {model.ready ? "Ready to use" : "Not ready yet"}
                </span>
                <span className="text-[14px] text-soft">
                  {model.ready
                    ? `Above ${pct(READY)}, it's good enough to try live. Trained on ${model.used} trials.`
                    : `It needs to be above ${pct(READY)}. Record more trials and retrain.`}
                </span>
              </Card>
            </div>

            <Card className="relative flex flex-col">
              <Marker n={5} />
              <CardHeader title="Where it's unsure" />
              <div className="grid grid-cols-1 gap-6 p-5 xl:grid-cols-2">
                <div className="flex flex-col gap-3">
                  {(["LEFT", "RIGHT"] as Cue[]).map((c) => {
                    const p = model.per[c];
                    return (
                      <div key={c} className="grid grid-cols-[176px_1fr] items-center gap-4">
                        <span className="whitespace-nowrap text-[14px] text-soft">
                          When you imagined <span className="font-mono text-bone">{c}</span>
                        </span>
                        <span className="flex items-center gap-3">
                          <span className="h-2 flex-1 overflow-hidden rounded-full bg-raised">
                            <span className={`block h-full rounded-full ${p.ok === p.total ? "bg-pulse" : "bg-warn"}`} style={{ width: `${(p.ok / Math.max(p.total, 1)) * 100}%` }} />
                          </span>
                          <span className="w-[112px] text-[13.5px] text-muted">
                            right {p.ok} of {p.total} times
                          </span>
                        </span>
                      </div>
                    );
                  })}
                  <p className="mt-1 text-[14px] leading-[22px] text-muted">
                    Recording a few more trials, especially{" "}
                    <span className="font-mono text-soft">{model.per.RIGHT.ok / Math.max(model.per.RIGHT.total, 1) <= model.per.LEFT.ok / Math.max(model.per.LEFT.total, 1) ? "RIGHT" : "LEFT"}</span>, should
                    make it surer.
                  </p>
                </div>
                <ul className="flex flex-col gap-2">
                  {model.unsure.map((u) => (
                    <li key={u.n} className="flex items-center gap-3 rounded-lg border border-raised px-3.5 py-2.5 text-[13.5px]">
                      {u.wrong ? <AlertIcon className="h-4 w-4 text-warn" /> : <span className="h-4 w-4 rounded-full border border-dim" aria-hidden="true" />}
                      <span className="w-16 font-mono text-[12.5px] text-muted">Trial {u.n}</span>
                      <span className="text-soft">
                        {u.wrong ? `Was ${u.cue}, it guessed ${u.cue === "LEFT" ? "RIGHT" : "LEFT"}` : `Right, but only just`}
                      </span>
                      <span className="ml-auto font-mono text-[12.5px] text-muted">{pct(u.conf)} sure</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex flex-wrap items-center gap-2 border-t border-raised px-5 py-3">
                <Button size="sm" variant="secondary" onClick={onRecordMore}>
                  Record more trials
                </Button>
                <div className="ml-auto">
                  <Details>
                    {pct(model.accuracy)} from 5-fold cross-validation on {model.used} trials. LEFT {model.per.LEFT.ok}/{model.per.LEFT.total} correct,
                    RIGHT {model.per.RIGHT.ok}/{model.per.RIGHT.total} correct. Speed is the time from the brain signal to a command.
                  </Details>
                </div>
              </div>
            </Card>
          </div>
        )}
      </div>

      {phase === "choose" && (
        <StepFooter
          status={
            enough
              ? `Training takes about ${Math.round(TOTAL / 1000)} seconds.`
              : "Choose recordings with at least 2 clean trials of each command."
          }
        >
          <Button onClick={start} disabled={!enough} className="relative">
            <Marker n={1} className="-right-3 -top-3" />
            Train model <ArrowIcon />
          </Button>
        </StepFooter>
      )}
      {phase === "training" && (
        <StepFooter status="Training. You can wait here.">
          <Button
            variant="secondary"
            onClick={() => {
              setPhase(model ? "result" : "choose");
              setElapsed(0);
            }}
          >
            Cancel
          </Button>
        </StepFooter>
      )}
      {phase === "result" && model && (
        <StepFooter
          status={
            model.ready ? (
              <span className="flex items-center gap-2 text-pulse">
                <CheckIcon /> Model v{model.version} is ready to use.
              </span>
            ) : (
              "The model isn't accurate enough yet."
            )
          }
        >
          {!model.ready && (
            <Button variant="ghost" onClick={onNext}>
              Use it anyway
            </Button>
          )}
          <Button onClick={onNext} disabled={!model.ready}>
            Next: Send to an app <ArrowIcon />
          </Button>
        </StepFooter>
      )}
    </>
  );
}

/** plain words first; the technical version for those who want it */
function Details({ children }: { children: ReactNode }) {
  return (
    <details className="group text-[13.5px]">
      <summary className="cursor-pointer list-none text-pulse hover:underline [&::-webkit-details-marker]:hidden">
        <span className="group-open:hidden">Technical details</span>
        <span className="hidden group-open:inline">Hide technical details</span>
      </summary>
      <p className="mt-2 max-w-[60ch] leading-[21px] text-muted">{children}</p>
    </details>
  );
}

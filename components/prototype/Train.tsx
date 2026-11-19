"use client";

import { useEffect, useState, type ReactNode } from "react";
import { WINDOW_MS, checkOn, trainModel, type Cue, type Model, type Session, type Trial } from "./model";
import { AlertIcon, ArrowIcon, Badge, Button, Card, CheckIcon, Spinner, StepFooter, StepHeader } from "./ui";
import { CardHeader, HALVES, Stat, TILES, WORK_SIDE } from "./ui";
import { Marker } from "./notes";
import { Sure, outOf10, useWords } from "./words";

/**
 * Step 4 · TRAIN PROFILE (story map v2; "model" in Technical words)
 * - Choose which recordings to train on, and whether to update the profile or start a new one.
 * - [Silvia] See the training progress until the profile is ready.
 * - See how often it's right, how sure that is, and its delay, so I know if it's ready.
 * - See where it's unsure so I can record more before going live.
 * From the data scientist review (iterations/03/audits/data-scientist.md):
 * - ready only when the likely range is above guessing;
 * - new tries don't make a profile out of date: check it on them, then update it or keep it;
 * - the delay is 1 s of signal plus processing, the same for every version.
 */

const STAGES = [
  { name: "Keeping the brain rhythms that matter", tech: "Band-pass 8–30 Hz", text: "Removing what isn't brain activity, like slow drifts and mains hum.", ms: 1600 },
  { name: "Checking how often it's right", tech: "Cross-validating (5-fold)", text: "Each try is tested by a version that didn't learn from it.", ms: 2600 },
  { name: "Learning the final profile", tech: "Fitting CSP + LDA on all trials", text: "From all the tries you chose.", ms: 1800 },
];
const TOTAL = STAGES.reduce((s, x) => s + x.ms, 0);
/** when each stage ends, in ms from the start */
const ENDS = STAGES.map((_, i) => STAGES.slice(0, i + 1).reduce((s, x) => s + x.ms, 0));
type Phase = "choose" | "training" | "result";

const pct = (v: number) => `${Math.round(v * 100)}%`;
/** below this many tries a profile that passes the bar is only "ready to test" */
const ENOUGH = 20;

export function Train({
  session,
  model,
  unseen,
  nextVersion,
  onModel,
  onNext,
  onRecordMore,
}: {
  session: Session | null;
  /** the profile in use */
  model: Model | null;
  /** tries recorded since it was trained: it has never seen them */
  unseen: Trial[];
  /** versions keep counting up */
  nextVersion: number;
  onModel: (m: Model) => void;
  onNext: () => void;
  onRecordMore: () => void;
}) {
  const W = useWords();
  const [phase, setPhase] = useState<Phase>(model ? "result" : "choose");
  const [include, setInclude] = useState(true);
  const [kind, setKind] = useState<Model["kind"]>(model ? "update" : "new");
  const [elapsed, setElapsed] = useState(0);
  const [check, setCheck] = useState<{ n: number; ok: number } | null>(null);

  const trials = session?.trials ?? [];
  const used = trials.filter((t) => t.use);
  const per: Record<Cue, number> = { LEFT: used.filter((t) => t.cue === "LEFT").length, RIGHT: used.filter((t) => t.cue === "RIGHT").length };
  const enough = include && per.LEFT >= 2 && per.RIGHT >= 2;
  const newCount = unseen.filter((t) => t.use).length;

  // the training job: queued → running (three stages) → done
  useEffect(() => {
    if (phase !== "training" || !session) return;
    const t0 = performance.now();
    const id = window.setInterval(() => {
      const e = performance.now() - t0;
      if (e < TOTAL) return setElapsed(e);
      window.clearInterval(id);
      setElapsed(TOTAL);
      setCheck(null);
      onModel(trainModel(session.trials, nextVersion, model && kind === "update" ? "update" : "new", model && kind === "update" ? model.version : undefined));
      setPhase("result");
    }, 100);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one run per start
  }, [phase]);

  const start = () => {
    setElapsed(0);
    setPhase("training");
  };

  // where the training is now
  const stage = ENDS.findIndex((end) => end > elapsed);
  const left = Math.max(0, Math.ceil((TOTAL - elapsed) / 1000));
  const tooFew = !!model && !model.ready && model.accuracy >= 0.7;

  return (
    <>
      <div className="flex flex-1 flex-col gap-7 short:gap-5">
        <StepHeader
          n={4}
          title={W.w("Train profile", "Train model")}
          lead={W.w(
            "Silvia learns what this wearer's LEFT and RIGHT look like (that's their profile), then tells you how often it gets them right before you use it.",
            "Silvia fits a classifier to this wearer's trials, then reports its cross-validated accuracy and latency before you use it.",
          )}
        />

        {phase === "choose" && (
          <div className={HALVES}>
            <Card className="relative flex flex-col">
              <Marker n={1} />
              <CardHeader title={`${W.Recording}s to train on`} />
              {session ? (
                <label className="flex cursor-pointer items-start gap-4 px-5 py-4 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-pulse">
                  <input type="checkbox" checked={include} onChange={(e) => setInclude(e.target.checked)} className="sr-only" />
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${include ? "border-neural bg-neural text-white" : "border-divider"}`}
                  >
                    {include && <CheckIcon className="h-3.5 w-3.5" />}
                  </span>
                  <span className="flex flex-1 flex-col gap-1">
                    <span className="text-[15px] text-bone">
                      {W.Recording} 1 · {session.wearer}
                    </span>
                    <span className="text-[13.5px] text-muted">
                      Today · {used.length} of {W.count(trials.length)} used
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
              {/* point 2 of the second round: update the profile, or start a new one */}
              {model && (
                <fieldset className="flex flex-col gap-2 border-t border-raised px-5 py-4">
                  <legend className="sr-only">What to make</legend>
                  {(
                    [
                      ["update", `Update v${model.version}`, `Learns from v${model.version}'s ${W.count(model.used)} and the ${newCount} new ones. For more ${W.tries} on the same day, with the same fit.`],
                      ["new", `New ${W.profile}`, `Learns from these ${W.tries} only. For a different wearer, headset or task.`],
                    ] as const
                  ).map(([id, name, text]) => (
                    <label
                      key={id}
                      className={`flex cursor-pointer items-start gap-3 rounded-lg border px-3.5 py-2.5 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-pulse ${
                        kind === id ? "border-neural bg-neural/[0.07]" : "border-raised hover:border-divider"
                      }`}
                    >
                      <input type="radio" name="kind" checked={kind === id} onChange={() => setKind(id)} className="sr-only" />
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${kind === id ? "border-neural bg-neural" : "border-divider"}`}
                      >
                        {kind === id && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                      </span>
                      <span className="flex flex-col">
                        <span className="text-[14.5px] text-bone">{name}</span>
                        <span className="text-[13px] leading-[19px] text-muted">{text}</span>
                      </span>
                    </label>
                  ))}
                </fieldset>
              )}
            </Card>

            <Card className="relative flex flex-col">
              <Marker n={7} />
              <CardHeader title={`When to train, update or reuse a ${W.profile}`} />
              <ul className="flex flex-col gap-2.5 px-5 py-4 text-[14px] leading-[21px] text-soft">
                {[
                  ["First time, or another wearer, headset or task:", `train a new ${W.profile}.`],
                  [`Same day, more ${W.tries}:`, `update it. The old version is kept.`],
                  ["Another day:", `check it on 20 new ${W.tries} without training. Reuse it if it's right at least 7 of 10 times; if not, update it.`],
                  ["Comparing versions:", `only on the same ${W.tries}.`],
                ].map(([k, v]) => (
                  <li key={k} className="flex gap-2">
                    <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-dim" aria-hidden="true" />
                    <span>
                      <span className="text-bone">{k}</span> {v}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-auto border-t border-raised px-5 py-3">
                <Details>
                  Band-pass 8–30 Hz · common spatial patterns (4 filters) · linear discriminant analysis (LDA). Accuracy from stratified 5-fold
                  cross-validation (leave-one-out under 10 trials), with CSP and LDA refit inside each fold; the final model is then fit on all
                  used trials. An update refits on the earlier trials plus the new ones.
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
                <h2 className="text-[15px] font-semibold text-bone">
                  Training {W.profile} v{nextVersion}
                </h2>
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
                          <span className={`text-[15px] ${done || now ? "text-bone" : "text-muted"}`}>{W.w(s.name, s.tech)}</span>
                          <span className="text-[13.5px] text-muted">{s.text.replace("tries", W.tries).replace("try", W.try)}</span>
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
                <span className="text-bone">
                  {W.Recording} 1 · {session?.wearer}
                </span>
                <span>
                  {W.count(used.length)}: {per.LEFT} LEFT and {per.RIGHT} RIGHT.
                </span>
                <span className="text-muted">
                  {model && kind === "update" ? `Updating v${model.version}: it keeps learning from its ${W.tries} and adds the new ones.` : `A new ${W.profile}, from these ${W.tries} only.`}
                </span>
              </div>
            </Card>
          </div>
        )}

        {phase === "result" && model && (
          <div className="flex flex-col gap-5 short:gap-4">
            {/* new tries since this version: check it on them, then keep it or update it (finding 3) */}
            {newCount > 0 && (
              <div className="relative flex items-center gap-4 rounded-xl border border-warn/40 bg-warn/[0.07] px-5 py-3" role="status">
                <Marker n={8} className="-left-3 -top-3" />
                <AlertIcon className="h-5 w-5 shrink-0 text-warn" />
                <p className="min-w-0 flex-1 text-[14px] leading-[21px] text-bone">
                  {check ? (
                    <>
                      v{model.version} was right on {check.ok} of {check.n} new {W.tries} it had never seen.{" "}
                      <span className="text-soft">
                        {check.ok / check.n >= 0.7 ? `Keep using it, or update it to learn from them too.` : `It dropped: update it.`}
                      </span>
                    </>
                  ) : (
                    <>
                      {W.count(newCount)} recorded since v{model.version}. <span className="text-soft">It hasn&apos;t been checked on them yet.</span>
                    </>
                  )}
                </p>
                {!check && (
                  <Button size="sm" variant="secondary" onClick={() => setCheck(checkOn(model, unseen))}>
                    Check v{model.version} on them
                  </Button>
                )}
                <Button
                  size="sm"
                  onClick={() => {
                    setKind("update");
                    setPhase("choose");
                  }}
                >
                  Update to v{nextVersion}
                </Button>
              </div>
            )}

            <div className={TILES}>
              {/* point 3: the profile's score is always blue */}
              <Stat
                label={W.w("How often it's right", "Accuracy")}
                value={<span className="text-pulse">{W.tech ? pct(model.accuracy) : `About ${outOf10(model.accuracy)} of 10`}</span>}
                note={W.w(
                  `Right on ${Math.round(model.accuracy * model.used)} of your ${W.count(model.used)}, each checked while kept aside. The real score could be anywhere from about ${outOf10(model.low)} to ${outOf10(model.high)} of 10. Guessing gets 5 of 10.`,
                  `${model.used} trials; 95% interval ${pct(model.low)}–${pct(model.high)}. Chance is 50%.`,
                )}
              >
                <Marker n={3} />
              </Stat>
              <Stat
                label={W.w("Delay", "Latency")}
                value={(WINDOW_MS / 1000 + model.latency / 1000).toFixed(1)}
                unit="s"
                note={W.w(
                  `Each command reads the last second of signal; working it out adds about ${model.latency} ms.`,
                  `${WINDOW_MS} ms window + ${model.latency} ms processing. Wireless transfer not included.`,
                )}
              />
              <Card className={`relative flex flex-col gap-1 p-5 ${model.ready ? "border-neural/50 bg-neural/[0.07]" : "border-warn/40 bg-warn/[0.06]"}`}>
                <Marker n={4} />
                <Marker n={6} className="-right-3 -top-3" />
                <span className="text-[13.5px] text-muted">
                  {W.Profile} v{model.version} · {model.kind === "update" ? `updated from v${model.from}` : "new"}
                </span>
                <span className={`flex items-center gap-2 text-[30px] font-semibold leading-[1.47] tracking-[-0.02em] ${model.ready ? "text-pulse" : "text-warn"}`}>
                  {model.ready ? <CheckIcon className="h-7 w-7" /> : <AlertIcon className="h-7 w-7" />}
                  {model.ready ? (model.used < ENOUGH ? "Ready to test" : "Ready to use") : tooFew ? "Can't tell yet" : "Not ready yet"}
                </span>
                <span className="text-[14px] text-soft">
                  {!model.ready
                    ? tooFew
                      ? `Often right, but from too few ${W.tries} to be sure it beats guessing. Record another batch and update it.`
                      : W.w(`It needs to be right at least 7 of 10 times. Record another batch and update it.`, `It needs at least ${pct(0.7)}. Record more trials and update it.`)
                    : model.used < ENOUGH
                      ? W.w(
                          `Right at least 7 of 10 times, clearly better than guessing. With ${ENOUGH - model.used} more ${W.tries} it's ready to use.`,
                          `At least 70%, interval above chance. ${ENOUGH - model.used} more trials before regular use.`,
                        )
                      : W.w(`Right at least 7 of 10 times, from ${model.used} ${W.tries}: ready to use.`, `At least 70%, interval above chance, ${model.used} trials.`)}
                  {model.version > 1 && ` Earlier versions stay in ${W.w("Test results", "Runs")}.`}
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
                      <div key={c} className="grid grid-cols-[232px_1fr] items-center gap-4">
                        <span className="whitespace-nowrap text-[14px] text-soft">
                          When the wearer imagined <span className="font-mono text-bone">{c}</span>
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
                    Another batch (half LEFT, half RIGHT) usually makes it surer. Keep the two even.
                  </p>
                </div>
                <ul className="flex flex-col gap-2">
                  {model.unsure.map((u) => (
                    <li key={u.n} className="flex items-center gap-3 rounded-lg border border-raised px-3.5 py-2.5 text-[13.5px]">
                      {u.wrong ? <AlertIcon className="h-4 w-4 text-warn" /> : <span className="h-4 w-4 rounded-full border border-dim" aria-hidden="true" />}
                      <span className="w-16 font-mono text-[12.5px] text-muted">
                        {W.Try} {u.n}
                      </span>
                      <span className="text-soft">{u.wrong ? `Was ${u.cue}, it guessed ${u.cue === "LEFT" ? "RIGHT" : "LEFT"}` : `Correct, but only just`}</span>
                      <Sure conf={u.conf} className="ml-auto text-[12.5px]" />
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex flex-wrap items-center gap-2 border-t border-raised px-5 py-3">
                <Button size="sm" variant="secondary" onClick={onRecordMore}>
                  Record another batch
                </Button>
                <div className="ml-auto">
                  <Details>
                    {pct(model.accuracy)} accuracy from stratified 5-fold cross-validation on {model.used} trials (95% interval {pct(model.low)}–{pct(model.high)}).
                    LEFT {model.per.LEFT.ok}/{model.per.LEFT.total}, RIGHT {model.per.RIGHT.ok}/{model.per.RIGHT.total}. &ldquo;Sure&rdquo; is the LDA
                    probability, not calibrated. Silvia chooses the preprocessing, model and settings for you; an advanced mode to change them is
                    planned. In Plain words, the model is the wearer&apos;s profile.
                  </Details>
                </div>
              </div>
            </Card>
          </div>
        )}
      </div>

      {phase === "choose" && (
        <StepFooter
          status={enough ? `Training takes about ${Math.round(TOTAL / 1000)} seconds.` : `Choose ${W.recording}s with at least 2 clean ${W.tries} of each command.`}
        >
          {model && (
            <Button variant="ghost" onClick={() => setPhase("result")}>
              Cancel
            </Button>
          )}
          <Button onClick={start} disabled={!enough} className="relative">
            <Marker n={1} className="-right-3 -top-3" />
            {model ? (kind === "update" ? `Update to v${nextVersion}` : `Train ${W.profile} v${nextVersion}`) : W.w("Train profile", "Train model")} <ArrowIcon />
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
                <CheckIcon /> {W.Profile} v{model.version} is ready to {model.used < ENOUGH ? "test" : "use"}.
              </span>
            ) : tooFew ? (
              `Not enough ${W.tries} yet to be sure.`
            ) : (
              W.w("The profile isn't right often enough yet.", "The model isn't accurate enough yet.")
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

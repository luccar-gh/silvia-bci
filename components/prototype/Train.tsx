"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ALGOS, MIN_PER_HAND, RECOMMENDED_TRIES, checkOn, trainModel, type Cue, type Model, type Session, type Trial } from "./model";
import { AlertIcon, ArrowIcon, Badge, Button, Card, CheckIcon, InfoIcon, MoreDetails, Spinner, StepFooter, StepHeader } from "./ui";
import { CardHeader, HALVES, WORK_SIDE } from "./ui";
import { Marker } from "./notes";
import { Hint, outOf10, useWords } from "./words";

/**
 * Step 4 · TRAIN PROFILE (story map v2; "model" in Technical words)
 * - Choose which recordings to train on, and whether to update the profile or start a new one.
 * - [Silvia] See the training progress until the profile is ready.
 * - See how often it's right, how sure that is, and its delay, so I know if it's ready.
 * - See where it's unsure so I can record more before going live.
 * Iteration 4 (the results screen was the hardest step, median ease 5):
 * - RES-01: first what was trained, then what the numbers mean, next to what guessing scores,
 *   and what "Can't tell yet" means; it says plainly that a score isn't proof it works live.
 * - RES-03: when it isn't ready, 2–3 concrete next steps, each with its button.
 * - RES-05: a link to each try's signal, to check the data before trusting the number.
 * - TRN-01: "profile" is defined where it first appears (Plain wording).
 * - RUN-02: training takes a slightly different time each run.
 */

// iteration 5: a realistic time, about 15 s: filtering, 5-fold cross-validation and the final fit run as a job
// on the server (it was about 6 s)
const STAGES = [
  { name: "Keeping the brain rhythms that matter", tech: "Band-pass 8–30 Hz", text: "Removing what isn't brain activity, like slow drifts and mains hum.", ms: 4000 },
  { name: "Checking how often it's right", tech: "Cross-validating (5-fold)", text: "Each trial is tested by a version that didn't learn from it.", ms: 7000 },
  { name: "Learning the final model", tech: "Fitting CSP + LDA on all trials", text: "From all the trials you chose.", ms: 4000 },
];
type Phase = "choose" | "training" | "result";

const pct = (v: number) => `${Math.round(v * 100)}%`;

export function Train({
  session,
  model,
  unseen,
  nextVersion,
  onModel,
  onNext,
  onRecordMore,
  onOpen,
  onConnect,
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
  /** Record data: record more, or review the tries and their signals */
  onRecordMore: () => void;
  /** iteration 5: open this version's own page */
  onOpen: (version: number) => void;
  /** Connect headset: check the sensors */
  onConnect: () => void;
}) {
  const W = useWords();
  const [phase, setPhase] = useState<Phase>(model ? "result" : "choose");
  const [include, setInclude] = useState(true);
  const [kind, setKind] = useState<Model["kind"]>(model ? "update" : "new");
  const [elapsed, setElapsed] = useState(0);
  const [check, setCheck] = useState<{ n: number; ok: number } | null>(null);
  // RUN-02: each training takes a slightly different time
  const [scale, setScale] = useState(1);
  const ms = STAGES.map((s) => s.ms * scale);
  const TOTAL = ms.reduce((a, b) => a + b, 0);
  const ENDS = ms.map((_, i) => ms.slice(0, i + 1).reduce((a, b) => a + b, 0));

  const trials = session?.trials ?? [];
  const used = trials.filter((t) => t.use);
  const per: Record<Cue, number> = { LEFT: used.filter((t) => t.cue === "LEFT").length, RIGHT: used.filter((t) => t.cue === "RIGHT").length };
  // the same minimum as Record data: clean tries of each hand (a noisy try switched back on is used, but doesn't count toward it)
  const clean = used.filter((t) => !t.noisy);
  const enough = include && clean.filter((t) => t.cue === "LEFT").length >= MIN_PER_HAND && clean.filter((t) => t.cue === "RIGHT").length >= MIN_PER_HAND;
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
    setScale(0.85 + Math.random() * 0.35);
    setElapsed(0);
    setPhase("training");
  };

  // where the training is now
  const stage = ENDS.findIndex((end) => end > elapsed);
  const left = Math.max(0, Math.ceil((TOTAL - elapsed) / 1000));
  const tooFew = !!model && !model.ready && model.accuracy >= 0.7;

  return (
    <>
      <div className="flex flex-1 flex-col gap-6 short:gap-5">
        <StepHeader
          n={4}
          title={W.w("Train model", "Train model")}
          lead={W.w(
            // iteration 4: in everyday words
            "Silvia learns how this wearer's brain signal changes for each hand, then tests how often it can tell the two apart.",
            "Silvia fits a classifier to this wearer's trials, then reports its cross-validated accuracy and latency.",
          )}
        />
        {/* TRN-01: what a profile is, where the word first appears */}
        <Hint className="-mt-2 text-[15px] text-muted">A model is what Silvia has learned about one wearer. It only works for that person.</Hint>

        {phase === "choose" && (
          // iteration 5: the recordings (with "new, update or reuse" folded), and what training does as three small pictures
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
                    <span className="text-[16px] text-bone">
                      {W.Recording} 1 · {session.wearer}
                    </span>
                    <span className="text-[15px] text-muted">
                      Today · {used.length} of {W.count(trials.length)} used
                      {trials.length > used.length && ` (${trials.length - used.length} set aside)`}
                    </span>
                    <span className="mt-1 flex gap-2">
                      <Badge tone="blue">{per.LEFT} LEFT</Badge>
                      <Badge tone="blue">{per.RIGHT} RIGHT</Badge>
                    </span>
                  </span>
                </label>
              ) : (
                <p className="px-5 py-4 text-[15px] text-muted">No recordings yet.</p>
              )}
              {/* point 2 of the second round: update the profile, or start a new one */}
              {model && (
                <fieldset className="flex flex-col gap-2 border-t border-raised px-5 py-4">
                  <legend className="sr-only">What to make</legend>
                  {(
                    [
                      ["update", `Update v${model.version}`, `Learns from v${model.version}'s ${W.count(model.used)} and the ${newCount} new ones. For more ${W.tries} on the same day.`],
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
                        className={`mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${kind === id ? "border-neural bg-neural" : "border-divider"}`}
                      >
                        {kind === id && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                      </span>
                      <span className="flex flex-col">
                        <span className="text-[16px] text-bone">{name}</span>
                        <span className="text-[15px] leading-[1.45] text-muted">{text}</span>
                      </span>
                    </label>
                  ))}
                </fieldset>
              )}
              <div className="relative flex flex-col gap-2 border-t border-raised px-5 py-3">
              <Marker n={7} className="-left-3 top-2" />
              {/* iteration 4: three situations as plain questions, each with what to do */}
              <MoreDetails label={`New ${W.profile}, update or reuse?`}>
              <ul className="flex flex-col gap-3 pt-1 text-[16px] leading-[1.5] text-soft">
                {[
                  ["A new person, headset or task?", `Train a new ${W.profile}.`],
                  [`Same person, same day, more ${W.tries}?`, `Update the ${W.profile}. The old version stays saved.`],
                  [
                    "Same person, another day?",
                    W.w(
                      `Record ${RECOMMENDED_TRIES} trials to check it. Still right 7 or more times out of 10? Keep using it. If not, update it.`,
                      `Validate it on ${RECOMMENDED_TRIES} new trials. Reuse it at 70% accuracy or more; otherwise update it.`,
                    ),
                  ],
                ].map(([q, a]) => (
                  <li key={q} className="flex gap-2.5">
                    <span className="mt-[10px] h-1 w-1 shrink-0 rounded-full bg-pulse" aria-hidden="true" />
                    <span className="flex flex-col">
                      <span className="text-bone">{q}</span>
                      <span>{a}</span>
                    </span>
                  </li>
                ))}
              </ul>
              </MoreDetails>
              </div>
            </Card>
            <HowItLearns />
          </div>
        )}

        {phase === "training" && (
          <div className={WORK_SIDE}>
            <Card className="relative flex flex-col">
              <Marker n={1} />
              <div className="flex min-h-[56px] items-center gap-3 border-b border-raised px-5 py-2.5">
                <Spinner className="h-4 w-4 text-pulse" />
                <h2 className="text-[17px] font-semibold text-bone">
                  Training {W.profile} v{nextVersion}
                </h2>
                <span className="ml-auto font-mono text-[15px] text-muted">about {left} s left</span>
              </div>
              <div className="flex flex-col gap-5 p-5">
                <div className="flex items-center gap-4">
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-raised">
                    <span className="block h-full rounded-full bg-pulse transition-[width] duration-100" style={{ width: `${(elapsed / TOTAL) * 100}%` }} />
                  </span>
                  <span className="w-12 text-right font-mono text-[16px] text-bone">{Math.round((elapsed / TOTAL) * 100)}%</span>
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
                          {done ? <CheckIcon className="h-3.5 w-3.5" /> : now ? <Spinner className="h-3.5 w-3.5" /> : <span className="font-mono text-[14px]">{i + 1}</span>}
                        </span>
                        <span className="flex flex-col">
                          <span className={`text-[15px] ${done || now ? "text-bone" : "text-muted"}`}>{W.w(s.name, s.tech)}</span>
                          <Hint as="span" className="text-[15px] text-muted">
                            {s.text.replace("tries", W.tries).replace("try", W.try)}
                          </Hint>
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </Card>
            <Card className="flex flex-col">
              <CardHeader title="Training on" />
              <div className="flex flex-col gap-3 p-5 text-[16px] leading-[1.5] text-soft">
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
                <p className="min-w-0 flex-1 text-[16px] leading-[1.5] text-bone">
                  {check ? (
                    <>
                      v{model.version} was right on {check.ok} of {check.n} new {W.tries} it had never seen.{" "}
                      <span className="text-soft">{check.ok / check.n >= 0.7 ? `Keep using it, or update it to learn from them too.` : `It dropped: update it.`}</span>
                    </>
                  ) : (
                    <>
                      {W.count(newCount)} added since v{model.version}. <span className="text-soft">It hasn&apos;t been checked on them yet.</span>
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

            {/* RES-01: what was trained, before any number; iteration 5: one quiet line (the lead already says what it learns) */}
            <p className="text-[15px] text-muted">
              {W.Profile} v{model.version} · {model.kind === "update" ? `updated from v${model.from}` : "new"} · trained on {W.count(model.used)}
              {model.algo && model.algo !== "csp" ? ` · ${ALGOS[model.algo].name}` : ""}
              {" · "}
              {/* iteration 5: its own page: results, settings, tune and retrain */}
              <button type="button" onClick={() => onOpen(model.version)} className="text-pulse hover:underline">
                Open v{model.version}: tune or retrain
              </button>
            </p>

            {/* the score, each hand and "can you use it" side by side, so the result fits one screen.
                iteration 4: built to scan: a big number or verdict, then short label-value rows and checks, not paragraphs */}
            {/* the score, each hand and "can you use it" side by side, so the result fits one screen.
                iteration 4: built to scan: a big number or verdict, then short label-value rows and checks, not paragraphs */}
            <div className="grid grid-cols-1 items-stretch gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_minmax(0,1fr)]">
              {/* point 3: the profile's score is always blue; LIVE-02 / RES-01: guessing beside it, the same size */}
              <Card className="relative flex flex-col gap-4 p-5">
                <Marker n={3} />
                <span className="text-[15px] font-medium text-bone">Accuracy</span>
                {/* iteration 4: the score alone up top; guessing is a row below, as the baseline it's compared with */}
                <span className="flex flex-col">
                  <span className="whitespace-nowrap text-[30px] font-semibold leading-[1.1] tracking-[-0.02em] text-pulse">
                    {/* iteration 5: one wording: the percentage, then the same in tens */}
                    {pct(model.accuracy)} <span className="text-[18px] font-medium text-muted">· about {outOf10(model.accuracy)} of 10</span>
                  </span>
                  <span className="text-[15px] text-muted">
                    likely between {pct(model.low)} and {pct(model.high)}
                  </span>
                </span>
                <dl className="flex flex-col divide-y divide-raised border-y border-raised text-[15px]">
                  {(
                    [
                      [W.w("Got right", "Correct (5-fold CV)"), `${Math.round(model.accuracy * model.used)} of ${model.used}`],
                      ["Guessing would get", "50%"],
                    ] as [string, string][]
                  ).map(([k, v]) => (
                    <div key={k} className="flex items-baseline justify-between gap-4 py-1.5">
                      <dt className="text-muted">{k}</dt>
                      <dd className="text-right text-bone">{v}</dd>
                    </div>
                  ))}
                </dl>
                <Hint className="mt-auto text-[14px] leading-[1.45] text-muted">Tested on recorded {W.tries}. Step 6 tests it live.</Hint>
              </Card>

              <Card className="relative flex flex-col gap-4 p-5">
                <Marker n={5} />
                <span className="text-[15px] font-medium text-bone">{W.w("Is it as good for both hands?", "Per-class accuracy")}</span>
                {(["LEFT", "RIGHT"] as Cue[]).map((c) => {
                  const p = model.per[c];
                  return (
                    <div key={c} className="flex flex-col gap-1.5">
                      <span className="flex items-baseline justify-between gap-3 text-[16px] text-soft">
                        <span className="whitespace-nowrap">
                          {W.w(
                            <span className="text-bone">{c === "LEFT" ? "Left hand" : "Right hand"}</span>,
                            <>
                              Imagined <span className="font-mono text-bone">{c}</span>
                            </>,
                          )}
                        </span>
                        <span className="whitespace-nowrap">
                          {W.w(`right ${p.ok} of ${p.total}`, `${p.ok}/${p.total} (${Math.round((p.ok / Math.max(p.total, 1)) * 100)}%)`)}
                        </span>
                      </span>
                      <span className="h-2 overflow-hidden rounded-full bg-raised">
                        <span className={`block h-full rounded-full ${p.ok / Math.max(p.total, 1) >= 0.7 ? "bg-pulse" : "bg-warn"}`} style={{ width: `${(p.ok / Math.max(p.total, 1)) * 100}%` }} />
                      </span>
                    </div>
                  );
                })}
                {/* one verdict line for this profile */}
                {(() => {
                  const rate = (c: Cue) => model.per[c].ok / Math.max(model.per[c].total, 1);
                  const weak: Cue | null = Math.abs(rate("LEFT") - rate("RIGHT")) <= 0.15 && Math.min(rate("LEFT"), rate("RIGHT")) >= 0.7 ? null : rate("LEFT") < rate("RIGHT") ? "LEFT" : "RIGHT";
                  return weak ? (
                    <p className="flex items-start gap-2 text-[15px] leading-[1.45] text-warn">
                      <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>
                        {weak === "LEFT" ? "Left" : "Right"} hand is weaker. <span className="text-soft">Record more {W.tries} of it.</span>
                      </span>
                    </p>
                  ) : (
                    <p className="flex items-center gap-2 text-[15px] text-pulse">
                      <CheckIcon className="h-4 w-4" /> <span className="text-soft">{W.w("Both hands about equally good", "Balanced across classes")}</span>
                    </p>
                  );
                })()}
                <div className="mt-auto flex flex-col items-start gap-2">
                  {/* RES-05: check the data yourself */}
                  <button type="button" onClick={onRecordMore} className="inline-flex items-center gap-1.5 text-[15px] text-pulse hover:underline">
                    See each {W.try}&apos;s signal <ArrowIcon className="h-3.5 w-3.5" />
                  </button>
                </div>
              </Card>

              <Card className={`relative flex flex-col gap-3 p-5 ${model.ready ? "border-neural/50 bg-neural/[0.07]" : "border-warn/40 bg-warn/[0.06]"}`}>
                <Marker n={4} />
                <Marker n={6} className="-right-3 -top-3" />
                <span className="text-[15px] font-medium text-bone">{W.w("Can you use it?", "Verdict")}</span>
                <span className={`flex items-center gap-2 text-[26px] font-semibold leading-[1.3] tracking-[-0.02em] ${model.ready ? "text-pulse" : "text-warn"}`}>
                  {model.ready ? <CheckIcon className="h-7 w-7" /> : <AlertIcon className="h-7 w-7" />}
                  {model.ready ? (model.used < RECOMMENDED_TRIES ? "Ready to test" : "Ready to use") : tooFew ? "Can't tell yet" : "Not ready yet"}
                </span>
                {/* the checks behind the verdict: a check when met, an amber warning when not */}
                <ul className="flex flex-col gap-2 text-[15px] leading-[1.4]">
                  {(
                    [
                      [model.accuracy >= 0.7, W.w("Right at least 7 of 10 times", `Accuracy ${pct(0.7)} or more`)],
                      [model.low > 0.5, W.w("Clearly better than guessing", "Interval above chance")],
                      ...(model.used >= RECOMMENDED_TRIES ? [[true, W.w(`Enough ${W.tries} for everyday use`, `${RECOMMENDED_TRIES}+ trials for regular use`)]] : []),
                    ] as [boolean, string][]
                  ).map(([ok, text]) => (
                    <li key={text} className={`flex items-start gap-2 ${ok ? "text-soft" : "text-warn"}`}>
                      {ok ? <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-pulse" /> : <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />}
                      <span>{text}</span>
                    </li>
                  ))}
                </ul>
                {/* iteration 4: the way to everyday use is a hint under the checks, not one of them */}
                {model.used < RECOMMENDED_TRIES && (
                  <p className="flex items-start gap-2 text-[15px] leading-[1.4] text-muted">
                    <InfoIcon className="mt-0.5 h-4 w-4 shrink-0" />
                    {W.w(
                      `Everyday use: ${RECOMMENDED_TRIES - model.used} more ${W.tries} (${model.used} of ${RECOMMENDED_TRIES})`,
                      `Regular use: ${RECOMMENDED_TRIES - model.used} more trials (${model.used}/${RECOMMENDED_TRIES})`,
                    )}
                  </p>
                )}
              </Card>
            </div>

            {/* RES-03: when it isn't ready, what to do, each with its button */}
            {!model.ready && (
              <Card className="flex flex-col">
                <CardHeader title="How to improve it" />
                <ol className="flex flex-col divide-y divide-raised">
                  {(
                    [
                      [`Record more ${W.tries}`, `Another batch of 10 to 20, half LEFT and half RIGHT. This helps most.`, `Record more`, onRecordMore],
                      [`Leave out noisy ${W.tries}`, `Check that the ${W.tries} with a blink or a movement are switched off.`, `Review the ${W.tries}`, onRecordMore],
                      ["Check the sensors", "A loose sensor makes every trial noisier. Re-check the contact.", "Check the sensors", onConnect],
                    ] as [string, string, string, () => void][]
                  ).map(([title, text, action, fn], i) => (
                    <li key={title} className="flex items-center gap-4 px-5 py-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-divider text-[14px] text-muted">{i + 1}</span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="text-[16px] text-bone">{title}</span>
                        <span className="text-[15px] text-muted">{text}</span>
                      </span>
                      <Button size="sm" variant={i === 0 ? "primary" : "secondary"} onClick={fn}>
                        {action}
                      </Button>
                    </li>
                  ))}
                </ol>
              </Card>
            )}

          </div>
        )}
      </div>

      {phase === "choose" && (
        <StepFooter
          status={enough ? `Training takes about ${Math.round(TOTAL / 1000)} seconds.` : `Choose ${W.recording}s with at least ${MIN_PER_HAND} clean ${W.tries} of each hand.`}
        >
          {model && (
            <Button variant="ghost" onClick={() => setPhase("result")}>
              Cancel
            </Button>
          )}
          <Button onClick={start} disabled={!enough} className="relative">
            <Marker n={1} className="-right-3 -top-3" />
            {model ? (kind === "update" ? `Update to v${nextVersion}` : `Train ${W.profile} v${nextVersion}`) : "Train model"} <ArrowIcon />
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
                <CheckIcon /> {W.Profile} v{model.version} is ready to {model.used < RECOMMENDED_TRIES ? "test" : "use"}.
              </span>
            ) : tooFew ? (
              `Not enough ${W.tries} yet to be sure.`
            ) : (
              W.w("The model isn't right often enough yet.", "The model isn't accurate enough yet.")
            )
          }
        >
          <Button variant="secondary" onClick={() => setPhase("choose")}>
            Train again
          </Button>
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

/**
 * Iteration 5: what training does, as three small pictures with one line each (it was a paragraph in a
 * fold, and before that a card of text). Plain says it in everyday words; Technical names the methods.
 */
function HowItLearns() {
  const W = useWords();
  const steps: { pic: ReactNode; plain: [string, string]; tech: [string, string] }[] = [
    {
      pic: (
        <svg viewBox="0 0 72 40" className="h-10 w-[72px]" aria-hidden="true">
          <path d="M2 14 L6 8 L9 18 L12 4 L15 16 L18 9 L21 19 L24 6 L27 15 L30 10" fill="none" stroke="var(--color-dim)" strokeWidth="1.4" />
          <path d="M34 12 h4 M36 10 l2 2 -2 2" fill="none" stroke="var(--color-dim)" strokeWidth="1.2" />
          <path d="M42 12 C45 6, 48 6, 51 12 S57 18, 60 12 S66 6, 70 12" fill="none" stroke="var(--color-pulse)" strokeWidth="1.8" />
          <path d="M2 32 h68" stroke="var(--color-raised)" strokeWidth="1" />
          <rect x="16" y="29" width="40" height="6" rx="3" fill="var(--color-neural)" opacity="0.35" />
        </svg>
      ),
      plain: ["Keeps the rhythms that matter", "The ones that change when someone imagines moving a hand."],
      tech: ["Band-pass 8–30 Hz", "Mu and beta rhythms; drift, mains hum and broadband noise removed."],
    },
    {
      pic: (
        <svg viewBox="0 0 72 40" className="h-10 w-[72px]" aria-hidden="true">
          <circle cx="36" cy="21" r="16" fill="none" stroke="var(--color-divider)" strokeWidth="1.4" />
          <path d="M32 6 L36 1 L40 6" fill="none" stroke="var(--color-divider)" strokeWidth="1.4" />
          <circle cx="27" cy="21" r="6" fill="var(--color-pulse)" opacity="0.35" />
          <circle cx="45" cy="21" r="6" fill="var(--color-violet)" opacity="0.35" />
          <circle cx="27" cy="21" r="2" fill="var(--color-pulse)" />
          <circle cx="36" cy="21" r="1.6" fill="var(--color-dim)" />
          <circle cx="45" cy="21" r="2" fill="var(--color-violet)" />
        </svg>
      ),
      plain: ["Finds where left and right differ", "The sensors that best tell the two hands apart."],
      tech: ["Common spatial patterns", "4 spatial filters that maximise the variance difference between the classes."],
    },
    {
      pic: (
        <svg viewBox="0 0 72 40" className="h-10 w-[72px]" aria-hidden="true">
          <path d="M14 38 L58 2" stroke="var(--color-muted)" strokeWidth="1.2" strokeDasharray="3 3" />
          {[
            [12, 12],
            [20, 8],
            [16, 20],
            [26, 14],
            [8, 26],
          ].map(([x, y]) => (
            <circle key={`l${x}${y}`} cx={x} cy={y} r="2.6" fill="var(--color-pulse)" />
          ))}
          {[
            [48, 30],
            [56, 22],
            [44, 36],
            [62, 32],
            [54, 12],
          ].map(([x, y]) => (
            <circle key={`r${x}${y}`} cx={x} cy={y} r="2.6" fill="var(--color-violet)" />
          ))}
        </svg>
      ),
      plain: ["Draws the line, then checks itself", "On trials it didn't learn from, for an honest score."],
      tech: ["Shrinkage LDA, 5-fold CV", "Accuracy from held-out trials; the final model is fit on all of them."],
    },
  ];
  return (
    <Card className="relative flex flex-col">
      <CardHeader title={W.w("What training does", "The default pipeline")} sub={`About ${Math.round(STAGES.reduce((a, st) => a + st.ms, 0) / 1000)} seconds`} />
      <ol className="flex flex-1 flex-col justify-center gap-5 px-5 py-5">
        {steps.map((st, i) => {
          const [t, d] = W.tech ? st.tech : st.plain;
          return (
            <li key={t} className="flex items-center gap-4">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-divider font-mono text-[13px] text-muted">{i + 1}</span>
              <span className="flex h-12 w-[84px] shrink-0 items-center justify-center rounded-lg border border-raised bg-void/40">{st.pic}</span>
              <span className="flex min-w-0 flex-col">
                <span className="text-[16px] font-medium text-bone">{t}</span>
                <span className="text-[15px] leading-[1.45] text-muted">{d}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

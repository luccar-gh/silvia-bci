"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { EegCanvas } from "@/components/product/EegCanvas";
import { CUE_ORDER as ORDER, NOISE_AT as NOISE, type Cue, type Headset, type Session, type Trial } from "./model";
import { AlertIcon, ArrowIcon, Badge, Button, Card, CardHeader, CheckIcon, Dot, StepFooter, StepHeader, WORK_SIDE } from "./ui";
import { Marker } from "./notes";

/**
 * Step 3 · RECORD DATA (story map v2)
 * - Set the participant code, task and permissions before I start.
 * - Follow cues like "imagine moving left" so each trial gets the right label.
 * - See which trials are noisy so I can leave them out.
 * Scripted for testing: trials 3 and 6 of each batch are noisy (a blink, a movement).
 */

const COUNTS = [
  { n: 8, time: "about 30 seconds" },
  { n: 20, time: "about 1 minute" },
  { n: 40, time: "about 2½ minutes" },
];
/** one trial: get ready → cue → rest */
const DUR = { ready: 700, cue: 2200, rest: 1000 } as const;
type Rec = { i: number; of: number; start: number; phase: keyof typeof DUR };
type Phase = "form" | "recording" | "review";

const hand = (c: Cue) => (c === "LEFT" ? "left" : "right");

/** a small, fixed squiggle per trial: calm when clean, jagged in the middle when noisy */
function spark(n: number, noisy: boolean) {
  let d = "";
  for (let x = 0; x <= 96; x += 2) {
    const burst = noisy && x > 34 && x < 62 ? 1 : 0.12;
    const y = 12 + Math.sin(x * 0.32 + n) * 3.5 + Math.sin(x * 0.9 + n * 2) * 1.6 + (noisy ? Math.sin(x * 2.4 + n) * 7 * burst : 0);
    d += `${x ? "L" : "M"}${x} ${y.toFixed(1)}`;
  }
  return d;
}

export function Record({
  headset,
  session,
  onSession,
  onBusy,
  onNext,
  onConnect,
}: {
  headset: Headset | null;
  session: Session | null;
  onSession: (s: Session) => void;
  /** true while a recording runs (the app asks before you leave) */
  onBusy: (busy: boolean) => void;
  onNext: () => void;
  onConnect: () => void;
}) {
  const [phase, setPhase] = useState<Phase>(session ? "review" : "form");
  const [code, setCode] = useState(session?.participant ?? "P-01");
  const [access, setAccess] = useState<Session["access"]>(session?.access ?? "me");
  const [count, setCount] = useState(8);
  const [consent, setConsent] = useState(!!session);
  const [touched, setTouched] = useState(false);
  const [trials, setTrials] = useState<Trial[]>(session?.trials ?? []);
  const [rec, setRec] = useState<Rec | null>(null);

  // every change is saved at once (a new batch, a switch), so leaving through the menu loses nothing
  const latest = useRef({ code, access, trials, onSession });
  useEffect(() => {
    latest.current = { code, access, trials, onSession };
  });
  const save = (t: Trial[]) => {
    const l = latest.current;
    l.onSession({ participant: l.code.trim(), access: l.access, trials: t });
  };

  // L8: the app knows a recording is running; leaving mid-batch keeps the trials so far
  const recording = rec !== null;
  useEffect(() => onBusy(recording), [recording, onBusy]);
  const recRef = useRef(rec);
  useEffect(() => {
    recRef.current = rec;
  });
  useEffect(
    () => () => {
      onBusy(false);
      if (recRef.current && latest.current.trials.length) save(latest.current.trials);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- on unmount only
    [],
  );

  // the trial loop: get ready → cue → rest, then the next trial
  useEffect(() => {
    if (!rec) return;
    const id = window.setTimeout(() => {
      if (rec.phase === "ready") setRec({ ...rec, phase: "cue" });
      else if (rec.phase === "cue") {
        const noisy = NOISE[rec.i] ?? false;
        setTrials((t) => [...t, { n: rec.start + rec.i + 1, cue: ORDER[rec.i % ORDER.length], noisy, use: !noisy }]);
        setRec({ ...rec, phase: "rest" });
      } else if (rec.i + 1 >= rec.of) {
        setRec(null);
        setPhase("review");
        save(latest.current.trials);
      } else setRec({ ...rec, i: rec.i + 1, phase: "ready" });
    }, DUR[rec.phase]);
    return () => window.clearTimeout(id);
  }, [rec]);

  const cue = rec ? ORDER[rec.i % ORDER.length] : null;
  const noisyNow = rec && rec.phase === "cue" ? NOISE[rec.i] : undefined;
  const mark = useMemo(
    () =>
      rec && rec.phase !== "ready"
        ? { id: (rec.start + rec.i) * 2 + (rec.phase === "rest" ? 1 : 0), label: rec.phase === "cue" ? ORDER[rec.i % ORDER.length] : "REST" }
        : undefined,
    [rec],
  );
  const noisyChannels = useMemo(() => {
    if (!noisyNow || !headset) return undefined;
    if (noisyNow === "Movement") return headset.sensors.map((_, i) => i);
    const front = headset.sensors.flatMap((s, i) => (s.startsWith("AF") || s.startsWith("FC") ? [i] : []));
    return front.length ? front : [0, 1];
  }, [noisyNow, headset]);

  const codeError = code.trim() ? "" : "Add a participant code.";
  const canStart = !codeError && consent;

  const start = (of: number) => {
    setTouched(true);
    if (!canStart) return;
    if (!headset) return onConnect();
    setPhase("recording");
    setRec({ i: 0, of, start: trials.length, phase: "ready" });
  };
  const stop = () => {
    setRec(null);
    setPhase(trials.length ? "review" : "form");
    if (trials.length) save(trials);
  };
  const toggle = (n: number) => {
    const next = trials.map((x) => (x.n === n ? { ...x, use: !x.use } : x));
    setTrials(next);
    save(next);
  };

  const used = trials.filter((t) => t.use);
  const usedPer = { LEFT: used.filter((t) => t.cue === "LEFT").length, RIGHT: used.filter((t) => t.cue === "RIGHT").length };
  const enough = usedPer.LEFT >= 2 && usedPer.RIGHT >= 2;
  const noisyCount = trials.filter((t) => t.noisy).length;

  if (!headset && phase !== "review")
    return (
      <>
        <div className="flex flex-1 flex-col gap-8 short:gap-6">
          <StepHeader n={3} title="Record data" lead="Record a short session while the person follows on-screen cues." />
          <Card className="flex max-w-[560px] flex-col items-start gap-4 p-6">
            <p className="text-[15px] text-soft">Connect a headset first. Recording needs a live signal.</p>
            <Button variant="secondary" onClick={onConnect}>
              Go to Connect headset
            </Button>
          </Card>
        </div>
        <StepFooter status="No headset connected.">{null}</StepFooter>
      </>
    );

  return (
    <>
      <div className="flex flex-1 flex-col gap-8 short:gap-5">
        <StepHeader
          n={3}
          title="Record data"
          lead="The person follows on-screen cues while Silvia records. Each trial is saved with the right label, and noisy ones are flagged."
        />

        {phase === "form" && (
          <div className={WORK_SIDE}>
            <Card className="relative flex flex-col gap-6 p-6 short:gap-5 short:p-5">
              <Marker n={1} />
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <Field label="Participant code" hint="Use a code, not a name." error={touched ? codeError : ""} id="participant">
                  <input
                    id="participant"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    onBlur={() => setTouched(true)}
                    aria-invalid={(touched && !!codeError) || undefined}
                    className={`h-11 w-full rounded-lg border bg-surface px-3.5 font-mono text-[15px] text-bone outline-none transition-colors focus:border-pulse ${
                      touched && codeError ? "border-bad" : "border-divider"
                    }`}
                  />
                </Field>
                <Field label="Who can see the recordings" id="access">
                  <select
                    id="access"
                    value={access}
                    onChange={(e) => setAccess(e.target.value as Session["access"])}
                    className="h-11 w-full rounded-lg border border-divider bg-surface px-3 text-[15px] text-bone outline-none focus:border-pulse"
                  >
                    <option value="me">Only me</option>
                    <option value="team">My lab team</option>
                  </select>
                </Field>
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-[14.5px] font-medium text-bone">Task</span>
                <p className="flex flex-wrap items-center gap-2 text-[14px] text-muted">
                  Left or right hand, from your template:
                  <Badge tone="blue">LEFT</Badge>
                  <Badge tone="blue">RIGHT</Badge>
                  with a short rest between trials.
                </p>
              </div>

              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-[14.5px] font-medium text-bone">Number of trials</legend>
                <div className="flex flex-wrap gap-2">
                  {COUNTS.map((c) => (
                    <label
                      key={c.n}
                      className={`flex cursor-pointer flex-col rounded-lg border px-4 py-2.5 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-pulse ${
                        count === c.n ? "border-neural bg-neural/[0.08]" : "border-raised hover:border-divider"
                      }`}
                    >
                      <input type="radio" name="count" checked={count === c.n} onChange={() => setCount(c.n)} className="sr-only" />
                      <span className="text-[15px] font-medium text-bone">{c.n} trials</span>
                      <span className="text-[12.5px] text-muted">{c.time}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-raised p-4 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-pulse">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="peer sr-only" />
                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                    consent ? "border-neural bg-neural text-white" : touched ? "border-bad" : "border-divider"
                  }`}
                >
                  {consent && <CheckIcon className="h-3.5 w-3.5" />}
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="text-[14.5px] text-bone">The participant agreed to this recording.</span>
                  <span className="text-[13px] text-muted">Required. The recordings stay in this project.</span>
                </span>
              </label>
            </Card>

            <Card className="flex flex-col">
              <CardHeader title="Before you start" />
              <div className="flex flex-1 flex-col gap-4 p-5">
              <p className="text-[15px] leading-[23px] text-soft">Read this to the participant:</p>
              <blockquote className="border-l-2 border-neural pl-4 text-[15px] leading-[24px] text-bone">
                “Keep still and look at the screen. When an arrow appears, imagine moving that hand, but don&apos;t move it.
                Relax when it says Rest.”
              </blockquote>
              <div className="mt-1 flex items-center justify-center gap-4 rounded-lg border border-raised bg-void/40 py-5">
                <BigArrow cue="LEFT" className="h-10 w-10" />
                <span className="text-[14px] text-muted">This is what they&apos;ll see.</span>
              </div>
              </div>
            </Card>
          </div>
        )}

        {phase === "recording" && rec && cue && (
          <div className={WORK_SIDE}>
            <Card className="flex flex-col overflow-hidden">
              <div className="flex min-h-[52px] items-center gap-4 border-b border-raised px-5 py-2.5">
                <Badge tone="bad">
                  <Dot tone="bad" pulse /> Recording
                </Badge>
                <span className="text-[14px] text-bone">
                  Trial {rec.start + rec.i + 1} of {rec.start + rec.of}
                </span>
                <span className="ml-auto h-1.5 w-40 overflow-hidden rounded-full bg-raised">
                  <span
                    className="block h-full rounded-full bg-pulse transition-[width] duration-500"
                    style={{ width: `${((rec.i + (rec.phase === "rest" ? 1 : 0)) / rec.of) * 100}%` }}
                  />
                </span>
              </div>

              {/* the cue the participant sees */}
              <div className="relative flex h-[260px] flex-col items-center justify-center gap-5 short:h-[210px]" aria-live="assertive">
                <Marker n={2} className="left-4 top-4" />
                {rec.phase === "ready" && (
                  <>
                    <span className="font-mono text-[13px] uppercase tracking-[0.16em] text-muted">Get ready</span>
                    <span className="text-[20px] text-soft">Next: {hand(cue)} hand</span>
                  </>
                )}
                {rec.phase === "cue" && (
                  <>
                    <BigArrow cue={cue} className="h-24 w-24 short:h-20 short:w-20" />
                    <span className="text-[26px] font-semibold tracking-[-0.01em] text-bone">Imagine moving your {cue} hand</span>
                    <span className="h-1.5 w-64 overflow-hidden rounded-full bg-raised">
                      <span key={`${rec.start}-${rec.i}`} className="block h-full rounded-full bg-pulse" style={{ animation: `proto-count ${DUR.cue}ms linear forwards` }} />
                    </span>
                  </>
                )}
                {rec.phase === "rest" && (
                  <>
                    <span className="text-[26px] font-semibold text-soft">Rest</span>
                    <span className="text-[15px] text-muted">Relax. The next cue comes in a moment.</span>
                  </>
                )}
              </div>

              <div className="border-t border-raised px-5 py-4 short:py-3">
                <div className="relative h-[150px] rounded-lg border border-raised bg-void/50 px-2 pb-2 pt-7 short:h-[124px]">
                  <Marker n={3} className="-left-3 -top-3" />
                  <span className="absolute left-3 top-2 text-[13px] font-medium text-bone">Live signal</span>
                  <span className="absolute right-3 top-2.5 font-mono text-[11.5px] text-dim">cues are marked on the signal</span>
                  <EegCanvas labels={headset!.sensors} mark={mark} noisy={noisyChannels} />
                </div>
              </div>
            </Card>

            <Card className="relative flex min-h-0 flex-col">
              <Marker n={4} />
              <CardHeader title="Trials" right={<span className="text-[13px] text-muted">{trials.length} recorded</span>} />
              <ol className="flex min-h-0 flex-1 flex-col overflow-y-auto xl:max-h-[calc(100%-52px)]">
                {trials
                  .slice()
                  .reverse()
                  .map((t) => (
                    <TrialRow key={t.n} t={t} />
                  ))}
                {trials.length === 0 && <li className="px-5 py-4 text-[13.5px] text-muted">The first trial is starting…</li>}
              </ol>
            </Card>
          </div>
        )}

        {phase === "review" && (
          <div className={WORK_SIDE}>
            <Card className="relative flex flex-col">
              <Marker n={4} />
              <CardHeader
                title={`Session 1 · ${code.trim() || "P-01"}`}
                sub={`${trials.length} trials · ${access === "me" ? "only you can see it" : "your lab team can see it"}`}
                right={
                  <span className="relative text-[13px] text-muted">
                    <Marker n={5} className="-left-8 -top-0.5" />
                    Use for training
                  </span>
                }
              />
              <ul className="flex max-h-[380px] flex-col overflow-y-auto short:max-h-[300px]">
                {trials.map((t) => (
                  <li key={t.n} className="flex items-center gap-4 border-b border-raised px-5 py-2.5 last:border-b-0">
                    <span className="w-16 font-mono text-[12.5px] text-muted">Trial {t.n}</span>
                    <Badge tone="blue" className="w-[58px] justify-center">
                      {t.cue}
                    </Badge>
                    <svg viewBox="0 0 96 24" className="h-6 w-24 shrink-0" aria-hidden="true">
                      <path d={spark(t.n, !!t.noisy)} fill="none" stroke={t.noisy ? "var(--color-warn)" : "var(--color-pulse)"} strokeWidth="1.3" />
                    </svg>
                    <span className={`flex flex-1 items-center gap-1.5 text-[13.5px] ${t.noisy ? "text-warn" : "text-soft"}`}>
                      {t.noisy ? (
                        <>
                          <AlertIcon className="h-3.5 w-3.5" /> Noisy: {t.noisy === "Blink" ? "a blink" : "movement"}
                        </>
                      ) : (
                        <>
                          <CheckIcon className="h-3.5 w-3.5 text-pulse" /> Clean
                        </>
                      )}
                    </span>
                    <Toggle on={t.use} label={`Use trial ${t.n} for training`} onClick={() => toggle(t.n)} />
                  </li>
                ))}
              </ul>
            </Card>

            <Card className="flex flex-col">
              <CardHeader title="This session" />
              <div className="flex flex-col gap-5 p-5">
              <div className="grid grid-cols-3 gap-3">
                <Figure value={trials.length} label="recorded" />
                <Figure value={trials.length - noisyCount} label="clean" />
                <Figure value={trials.length - used.length} label="left out" />
              </div>
              <p className="text-[14px] leading-[22px] text-muted">
                Noisy trials are left out automatically, because blinks and movement confuse the model. You can add one back with
                its switch.
              </p>
              <p className="flex flex-wrap gap-2 text-[13.5px] text-soft">
                For training: <Badge tone="blue">{usedPer.LEFT} LEFT</Badge>
                <Badge tone="blue">{usedPer.RIGHT} RIGHT</Badge>
              </p>
              </div>
            </Card>
          </div>
        )}
      </div>

      {phase === "form" && (
        <StepFooter
          status={
            touched && !canStart ? (
              <span className="text-bad">{codeError || "Confirm the participant agreed to the recording."}</span>
            ) : (
              `${count} trials take ${COUNTS.find((c) => c.n === count)?.time}.`
            )
          }
        >
          <Button onClick={() => start(count)}>
            Start recording <ArrowIcon />
          </Button>
        </StepFooter>
      )}
      {phase === "recording" && (
        <StepFooter status="Recording. Keep the participant still.">
          <Button variant="secondary" onClick={stop}>
            Stop recording
          </Button>
        </StepFooter>
      )}
      {phase === "review" && (
        <StepFooter
          status={
            enough ? (
              <span className="flex items-center gap-2 text-pulse">
                <CheckIcon /> {used.length} clean trials ready for training.
              </span>
            ) : (
              "You need at least 2 clean trials of each command. Record a few more."
            )
          }
        >
          <Button variant="secondary" onClick={() => start(8)}>
            Record 8 more trials
          </Button>
          <Button
            onClick={() => {
              onSession({ participant: code.trim(), access, trials });
              onNext();
            }}
            disabled={!enough}
          >
            Next: Train model <ArrowIcon />
          </Button>
        </StepFooter>
      )}
    </>
  );
}

function Field({ label, hint, error, id, children }: { label: string; hint?: string; error?: string; id: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-[14.5px] font-medium text-bone">
        {label}
      </label>
      {children}
      {error ? <p className="text-[13px] text-bad">{error}</p> : hint && <p className="text-[13px] text-muted">{hint}</p>}
    </div>
  );
}

function BigArrow({ cue, className }: { cue: Cue; className: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="var(--color-pulse)"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${className} drop-shadow-[0_0_24px_rgba(96,165,250,0.45)]`}
      style={{ transform: cue === "RIGHT" ? "scaleX(-1)" : undefined }}
      aria-label={cue === "LEFT" ? "Arrow pointing left" : "Arrow pointing right"}
      role="img"
    >
      <path d="M40 24H9M20 12L8 24l12 12" />
    </svg>
  );
}

function TrialRow({ t }: { t: Trial }) {
  return (
    <li className="proto-in flex items-center gap-3 border-b border-raised px-5 py-2.5 last:border-b-0">
      <span className="w-14 font-mono text-[12px] text-muted">#{t.n}</span>
      <span className="w-12 font-mono text-[12px] text-soft">{t.cue}</span>
      <span className={`ml-auto flex items-center gap-1.5 text-[13px] ${t.noisy ? "text-warn" : "text-pulse"}`}>
        {t.noisy ? <AlertIcon className="h-3.5 w-3.5" /> : <CheckIcon className="h-3.5 w-3.5" />}
        {t.noisy ? `Noisy · ${t.noisy.toLowerCase()}` : "Clean"}
      </span>
    </li>
  );
}

function Toggle({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onClick}
      className={`relative h-6 w-10 shrink-0 rounded-full border transition-colors ${on ? "border-neural bg-neural" : "border-divider bg-raised"}`}
    >
      <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-[left] duration-200 ${on ? "left-[20px]" : "left-0.5"}`} />
    </button>
  );
}

/** a number in the session summary, on the same type scale as the stat tiles */
function Figure({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-start">
      <span className="text-[40px] font-semibold leading-[1.1] tracking-[-0.02em] text-bone">{value}</span>
      <span className="text-[13.5px] text-muted">{label}</span>
    </div>
  );
}

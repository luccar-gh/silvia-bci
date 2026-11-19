"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { EegCanvas } from "@/components/product/EegCanvas";
import {
  CUE_ORDER as ORDER,
  NOISE_AT as NOISE,
  type Cue,
  type Fault,
  type Headset,
  type Session,
  type Signal,
  type Trial,
} from "./model";
import {
  AlertIcon,
  ArrowIcon,
  Badge,
  Button,
  Card,
  CardHeader,
  CheckIcon,
  Dot,
  StepFooter,
  StepHeader,
  WORK_SIDE,
} from "./ui";
import { Marker } from "./notes";
import { useSignalNames, useWords } from "./words";

/**
 * Step 3 · RECORD DATA (story map v2, ITERATION_3_DECISIONS.md points 9 and 12)
 * - Set the wearer's code, the task and permission before I start.
 * - One practice try that doesn't count, then "Ready? Recording starts".
 * - The wearer follows cues like "Imagine squeezing your left hand", on this screen or full screen.
 * - See which tries are noisy so I can leave them out.
 * Scripted for testing: tries 3 and 6 of each batch are noisy (a blink, a movement).
 * The facilitator can make the headset disconnect, or make a batch too noisy (point 12).
 */

const COUNTS = [
  { n: 8, time: "about 30 seconds" },
  { n: 20, time: "about 1½ minutes" },
  { n: 40, time: "about 2½ minutes" },
];
/** one try: get ready → cue → rest */
const DUR = { ready: 700, cue: 2200, rest: 1000 } as const;
/** "Ready? Recording starts" after the practice try */
const COUNTDOWN = 3;
type Rec = {
  i: number;
  of: number;
  start: number;
  phase: keyof typeof DUR;
  practice: boolean;
};
type Phase = "form" | "recording" | "countdown" | "review";
/** point 12: in a batch made too noisy on purpose, only the first LEFT and the first RIGHT are clean, whatever its size */
const few = (i: number): Trial["noisy"] => (i === 0 || i === 4 ? false : i % 2 ? "Movement" : "Blink");
/** point 12: the headset disconnects after this many tries of the batch */
const LOST_AFTER = 3;

const hand = (c: Cue) => (c === "LEFT" ? "left" : "right");

/** a small, fixed squiggle per try: calm when clean, jagged in the middle when noisy */
function spark(n: number, noisy: boolean) {
  let d = "";
  for (let x = 0; x <= 96; x += 2) {
    const burst = noisy && x > 34 && x < 62 ? 1 : 0.12;
    const y =
      12 +
      Math.sin(x * 0.32 + n) * 3.5 +
      Math.sin(x * 0.9 + n * 2) * 1.6 +
      (noisy ? Math.sin(x * 2.4 + n) * 7 * burst : 0);
    d += `${x ? "L" : "M"}${x} ${y.toFixed(1)}`;
  }
  return d;
}

export function Record({
  headset,
  onDisconnect,
  signal,
  session,
  onSession,
  onBusy,
  onLost,
  faults,
  onFault,
  onNext,
  onConnect,
  wearer = "W-01",
}: {
  headset: Headset | null;
  /** stopping while the headset is disconnected leaves it disconnected (the consistency review, finding 4) */
  onDisconnect: () => void;
  /** "issue" when the operator continued with a loose sensor: the warning stays here */
  signal: Signal;
  session: Session | null;
  onSession: (s: Session) => void;
  /** true while a recording runs (the app asks before you leave) */
  onBusy: (busy: boolean) => void;
  /** the headset disconnected during the recording (point 12) */
  onLost: (lost: boolean) => void;
  faults: Fault[];
  onFault: (f: Fault) => void;
  onNext: () => void;
  onConnect: () => void;
  /** the sample wearer code (`?story=rehab`: P-07) */
  wearer?: string;
}) {
  const W = useWords();
  const names = useSignalNames(headset?.sensors ?? []);
  const [phase, setPhase] = useState<Phase>(session ? "review" : "form");
  const [code, setCode] = useState(session?.wearer ?? wearer);
  const [access, setAccess] = useState<Session["access"]>(
    session?.access ?? "me",
  );
  // 20 by default: enough clean tries for a first profile whose likely score is clearly above guessing
  const [count, setCount] = useState(20);
  const [agreed, setAgreed] = useState(!!session);
  const [touched, setTouched] = useState(false);
  const [trials, setTrials] = useState<Trial[]>(session?.trials ?? []);
  const [rec, setRec] = useState<Rec | null>(null);
  const [left, setLeft] = useState(COUNTDOWN);
  const [batchOf, setBatchOf] = useState(8);
  // point 9: the same cue, full screen, for the wearer
  const [wearerView, setWearerView] = useState(false);
  // point 12: errors armed for this batch
  const [tooFew, setTooFew] = useState(false);
  const [dropAt, setDropAt] = useState<number | null>(null);
  const [lost, setLost] = useState<"lost" | "reconnecting" | null>(null);

  // every change is saved at once (a new batch, a switch), so leaving through the menu loses nothing
  const latest = useRef({ code, access, trials, onSession });
  useEffect(() => {
    latest.current = { code, access, trials, onSession };
  });
  const save = (t: Trial[]) => {
    const l = latest.current;
    l.onSession({ wearer: l.code.trim(), access: l.access, trials: t });
  };

  // L8: the app knows a recording is running; leaving mid-batch keeps the tries so far
  const recording = rec !== null || phase === "countdown";
  useEffect(() => onBusy(recording), [recording, onBusy]);
  const recRef = useRef(rec);
  useEffect(() => {
    recRef.current = rec;
  });
  useEffect(
    () => () => {
      onBusy(false);
      onLost(false);
      if (recRef.current && latest.current.trials.length)
        save(latest.current.trials);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- on unmount only
    [],
  );

  const begin = useCallback((start: number, of: number) => {
    setPhase("recording");
    setRec({ i: 0, of, start, phase: "ready", practice: false });
  }, []);

  // the try loop: get ready → cue → rest, then the next try (paused while the headset is lost)
  useEffect(() => {
    if (!rec || lost) return;
    const id = window.setTimeout(() => {
      if (rec.phase === "ready") return setRec({ ...rec, phase: "cue" });
      if (rec.phase === "cue") {
        if (!rec.practice) {
          const noisy = (tooFew ? few(rec.i) : NOISE[rec.i]) ?? false;
          setTrials((t) => [
            ...t,
            {
              n: rec.start + rec.i + 1,
              cue: ORDER[rec.i % ORDER.length],
              noisy,
              use: !noisy,
            },
          ]);
        }
        return setRec({ ...rec, phase: "rest" });
      }
      // after the rest
      if (rec.practice) {
        setRec(null);
        setLeft(COUNTDOWN);
        return setPhase("countdown");
      }
      if (dropAt !== null && rec.i + 1 === dropAt) {
        setDropAt(null);
        setLost("lost");
        onLost(true);
        return setRec({ ...rec, i: rec.i + 1, phase: "ready" });
      }
      if (rec.i + 1 >= rec.of) {
        setRec(null);
        setTooFew(false);
        setPhase("review");
        setWearerView(false);
        return save(latest.current.trials);
      }
      setRec({ ...rec, i: rec.i + 1, phase: "ready" });
    }, DUR[rec.phase]);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one step per state of the loop
  }, [rec, lost]);

  // "Ready? Recording starts in 3, 2, 1"
  useEffect(() => {
    if (phase !== "countdown") return;
    const id = window.setTimeout(
      () => (left > 1 ? setLeft(left - 1) : begin(trials.length, batchOf)),
      1000,
    );
    return () => window.clearTimeout(id);
  }, [phase, left, begin, trials.length, batchOf]);

  // Esc takes the wearer's full-screen view back to the operator's
  useEffect(() => {
    if (!wearerView) return;
    const onKey = (e: KeyboardEvent) =>
      e.key === "Escape" && setWearerView(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [wearerView]);

  const cue = rec ? ORDER[rec.i % ORDER.length] : null;
  const noisyNow =
    rec && rec.phase === "cue" && !rec.practice
      ? ((tooFew ? few(rec.i) || undefined : NOISE[rec.i]) ?? undefined)
      : undefined;
  const mark = useMemo(
    () =>
      rec && rec.phase !== "ready"
        ? {
            id:
              (rec.start + rec.i) * 2 +
              (rec.phase === "rest" ? 1 : 0) +
              (rec.practice ? 10_000 : 0),
            label: rec.phase === "cue" ? ORDER[rec.i % ORDER.length] : "REST",
          }
        : undefined,
    [rec],
  );
  const noisyChannels = useMemo(() => {
    if (!noisyNow || !headset) return undefined;
    if (noisyNow === "Movement") return headset.sensors.map((_, i) => i);
    const front = headset.sensors.flatMap((s, i) =>
      s.startsWith("AF") || s.startsWith("FC") ? [i] : [],
    );
    return front.length ? front : [0, 1];
  }, [noisyNow, headset]);

  const codeError = code.trim() ? "" : "Add a code for the wearer.";
  const canStart = !codeError && agreed;

  const start = (of: number) => {
    setTouched(true);
    if (!canStart) return;
    if (!headset) return onConnect();
    setBatchOf(of);
    // point 12: the facilitator's errors take effect in this batch
    setTooFew(faults.includes("few"));
    if (faults.includes("few")) onFault("few");
    setDropAt(faults.includes("lost") ? LOST_AFTER : null);
    if (faults.includes("lost")) onFault("lost");
    // point 9: the very first recording opens with a practice try that doesn't count
    if (trials.length === 0) {
      setPhase("recording");
      setRec({ i: 0, of: 1, start: 0, phase: "ready", practice: true });
    } else begin(trials.length, of);
  };
  const stop = () => {
    if (lost) onDisconnect();
    setRec(null);
    setLost(null);
    onLost(false);
    setTooFew(false);
    setWearerView(false);
    setPhase(trials.length ? "review" : "form");
    if (trials.length) save(trials);
  };
  const reconnect = () => {
    setLost("reconnecting");
    window.setTimeout(() => {
      setLost(null);
      onLost(false);
    }, 1500);
  };
  const toggle = (n: number) => {
    const next = trials.map((x) => (x.n === n ? { ...x, use: !x.use } : x));
    setTrials(next);
    save(next);
  };

  const used = trials.filter((t) => t.use);
  const usedPer = {
    LEFT: used.filter((t) => t.cue === "LEFT").length,
    RIGHT: used.filter((t) => t.cue === "RIGHT").length,
  };
  const enough = usedPer.LEFT >= 2 && usedPer.RIGHT >= 2;
  const noisyCount = trials.filter((t) => t.noisy).length;

  if (!headset && phase !== "review")
    return (
      <>
        <div className="flex flex-1 flex-col gap-8 short:gap-6">
          <StepHeader
            n={3}
            title="Record data"
            lead="Record a few tries while the wearer follows on-screen cues."
          />
          <Card className="flex max-w-[560px] flex-col items-start gap-4 p-6">
            <p className="text-[15px] text-soft">
              Connect a headset first. Recording needs a live signal.
            </p>
            <Button variant="secondary" onClick={onConnect}>
              Go to Connect headset
            </Button>
          </Card>
        </div>
        <StepFooter status="No headset connected.">{null}</StepFooter>
      </>
    );

  /** what the wearer sees: the same in the card and full screen */
  const cueView = (big: boolean) =>
    rec &&
    cue && (
      <>
        {rec.phase === "ready" && (
          <>
            <span
              className={`font-mono uppercase tracking-[0.16em] text-muted ${big ? "text-[18px]" : "text-[13px]"}`}
            >
              {rec.practice ? "Practice · get ready" : "Get ready"}
            </span>
            <span
              className={`text-soft ${big ? "text-[34px]" : "text-[20px]"}`}
            >
              Next: {hand(cue)} hand
            </span>
          </>
        )}
        {rec.phase === "cue" && (
          <>
            <BigArrow
              cue={cue}
              className={big ? "h-48 w-48" : "h-24 w-24 short:h-20 short:w-20"}
            />
            <span
              className={`font-semibold tracking-[-0.01em] text-bone ${big ? "text-[48px]" : "text-[26px]"}`}
            >
              Imagine squeezing your {hand(cue)} hand
            </span>
            <span
              className={`overflow-hidden rounded-full bg-raised ${big ? "h-2 w-[28rem]" : "h-1.5 w-64"}`}
            >
              <span
                key={`${rec.start}-${rec.i}-${rec.practice}`}
                className="block h-full rounded-full bg-pulse"
                style={{
                  animation: `proto-count ${DUR.cue}ms linear forwards`,
                }}
              />
            </span>
          </>
        )}
        {rec.phase === "rest" && (
          <>
            <span
              className={`font-semibold text-soft ${big ? "text-[48px]" : "text-[26px]"}`}
            >
              Rest
            </span>
            <span
              className={`text-muted ${big ? "text-[22px]" : "text-[15px]"}`}
            >
              {rec.practice
                ? "That was the practice. Recording starts next."
                : "Relax. The next cue comes in a moment."}
            </span>
          </>
        )}
      </>
    );

  return (
    <>
      <div className="flex flex-1 flex-col gap-8 short:gap-5">
        <StepHeader
          n={3}
          title="Record data"
          lead={W.w(
            "The wearer follows on-screen cues while Silvia records. Each try is saved as LEFT or RIGHT; tries spoiled by a blink or a movement are set aside.",
            "The wearer follows cues while Silvia records. Each trial is labelled from the cue markers, and trials with artifacts are flagged.",
          )}
        />

        {signal === "issue" && phase !== "review" && (
          <div
            role="alert"
            className="flex items-center gap-4 rounded-lg border border-warn/40 bg-warn/[0.07] px-4 py-2.5"
          >
            <AlertIcon className="h-5 w-5 shrink-0 text-warn" />
            <p className="min-w-0 flex-1 text-[14px] text-soft">
              <span className="font-medium text-bone">
                A sensor still has poor contact.
              </span>{" "}
              You continued anyway, so some {W.tries} may be noisy.
            </p>
            <Button size="sm" variant="secondary" onClick={onConnect}>
              Fix it
            </Button>
          </div>
        )}

        {phase === "form" && (
          <div className={WORK_SIDE}>
            <Card className="relative flex flex-col gap-5 p-6 short:gap-4 short:p-5">
              <Marker n={1} />
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <Field
                  label="Wearer code"
                  hint="A code, not a name, so recordings don't show who it is."
                  error={touched ? codeError : ""}
                  id="wearer"
                >
                  <input
                    id="wearer"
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
                    onChange={(e) =>
                      setAccess(e.target.value as Session["access"])
                    }
                    className="h-11 w-full rounded-lg border border-divider bg-surface px-3 text-[15px] text-bone outline-none focus:border-pulse"
                  >
                    <option value="me">Only me</option>
                    <option value="team">My team</option>
                  </select>
                </Field>
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-[14.5px] font-medium text-bone">
                  Task
                </span>
                <p className="flex flex-wrap items-center gap-2 text-[14px] text-muted">
                  Left or right hand, from your {W.setup}:
                  <Badge tone="blue">LEFT</Badge>
                  <Badge tone="blue">RIGHT</Badge>
                  with a short rest between {W.tries}.
                </p>
              </div>

              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-[14.5px] font-medium text-bone">
                  Number of {W.tries}
                </legend>
                <div className="flex flex-wrap gap-2">
                  {COUNTS.map((c) => (
                    <label
                      key={c.n}
                      className={`flex cursor-pointer flex-col rounded-lg border px-4 py-2.5 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-pulse ${
                        count === c.n
                          ? "border-neural bg-neural/[0.08]"
                          : "border-raised hover:border-divider"
                      }`}
                    >
                      <input
                        type="radio"
                        name="count"
                        checked={count === c.n}
                        onChange={() => setCount(c.n)}
                        className="sr-only"
                      />
                      <span className="text-[15px] font-medium text-bone">
                        {W.count(c.n)}
                      </span>
                      <span className="text-[12.5px] text-muted">{c.time}</span>
                    </label>
                  ))}
                </div>
                <p className="text-[13px] text-muted">
                  About 20 clean {W.tries} make a first {W.profile}; 40 make it surer.
                </p>
              </fieldset>

              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-raised p-4 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-pulse">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="peer sr-only"
                />
                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                    agreed
                      ? "border-neural bg-neural text-white"
                      : touched
                        ? "border-bad"
                        : "border-divider"
                  }`}
                >
                  {agreed && <CheckIcon className="h-3.5 w-3.5" />}
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="text-[14.5px] text-bone">
                    The wearer agreed to this recording.
                  </span>
                  <span className="text-[13px] text-muted">
                    Required, ticked by you. The recordings stay in this
                    project.
                  </span>
                </span>
              </label>
            </Card>

            <Card className="flex flex-col">
              <CardHeader title="Before you start" />
              <div className="flex flex-1 flex-col gap-4 p-5">
                <p className="text-[15px] leading-[23px] text-soft">
                  Read this to the wearer:
                </p>
                <blockquote className="border-l-2 border-neural pl-4 text-[15px] leading-[24px] text-bone">
                  “Keep still and look at the screen. When an arrow appears,
                  imagine squeezing that hand, but don&apos;t move it. Relax
                  when it says Rest. The first one is practice.”
                </blockquote>
                <div className="mt-1 flex items-center justify-center gap-4 rounded-lg border border-raised bg-void/40 py-5">
                  <BigArrow cue="LEFT" className="h-10 w-10" />
                  <span className="text-[14px] leading-[20px] text-muted">
                    This is what they&apos;ll see.
                    <br />
                    You can show it full screen.
                  </span>
                </div>
              </div>
            </Card>
          </div>
        )}

        {(phase === "recording" || phase === "countdown") && (
          <div className={WORK_SIDE}>
            <Card className="flex flex-col overflow-hidden">
              <div className="flex min-h-[52px] items-center gap-4 border-b border-raised px-5 py-2">
                {rec?.practice ? (
                  <Badge tone="blue">Practice · doesn&apos;t count</Badge>
                ) : (
                  <Badge tone={lost ? "warn" : "bad"}>
                    <Dot tone={lost ? "warn" : "bad"} pulse={!lost} />{" "}
                    {lost ? "Paused" : "Recording"}
                  </Badge>
                )}
                <span className="text-[14px] text-bone">
                  {phase === "countdown"
                    ? "Practice done"
                    : rec &&
                      !rec.practice &&
                      `${W.Try} ${rec.start + rec.i + 1} of ${rec.start + rec.of}`}
                </span>
                <Button
                  size="sm"
                  variant="secondary"
                  className="relative ml-auto"
                  onClick={() => setWearerView(true)}
                  disabled={!!lost}
                >
                  <Marker n={3} className="-left-3 -top-3" />
                  <ExpandIcon /> Show to the wearer
                </Button>
              </div>

              {/* the cue the wearer sees */}
              <div
                className="relative flex h-[260px] flex-col items-center justify-center gap-5 text-center short:h-[210px]"
                aria-live="assertive"
              >
                <Marker n={2} className="left-4 top-4" />
                {phase === "countdown" ? (
                  <>
                    <span className="text-[26px] font-semibold text-bone">
                      Ready? Recording starts
                    </span>
                    <span className="font-mono text-[44px] font-semibold leading-none text-pulse">
                      {left}
                    </span>
                  </>
                ) : lost ? (
                  // point 12: the headset disconnected mid-recording
                  <div
                    role="alert"
                    className="flex max-w-[520px] flex-col items-start gap-4 rounded-xl border border-warn/40 bg-warn/[0.07] px-6 py-5 text-left"
                  >
                    <span className="flex items-start gap-2.5 text-[17px] font-semibold leading-[24px] text-bone">
                      <AlertIcon className="mt-0.5 h-5 w-5 shrink-0 text-warn" />{" "}
                      The headset disconnected. {W.Tries} so far are saved.
                    </span>
                    <div className="flex gap-2 pl-[30px]">
                      <Button
                        size="sm"
                        onClick={reconnect}
                        loading={lost === "reconnecting"}
                      >
                        {lost === "reconnecting"
                          ? "Reconnecting…"
                          : "Reconnect"}
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={stop}
                        disabled={lost === "reconnecting"}
                      >
                        Stop
                      </Button>
                    </div>
                  </div>
                ) : (
                  cueView(false)
                )}
                <span className="absolute inset-x-0 bottom-2.5 text-center text-[12.5px] text-dim">
                  In this prototype a pretend wearer follows the cues. You just
                  watch.
                </span>
              </div>

              <div className="border-t border-raised px-5 py-4 short:py-3">
                <div className="relative h-[150px] rounded-lg border border-raised bg-void/50 px-2 pb-2 pt-7 short:h-[124px]">
                  <Marker n={4} className="-left-3 -top-3" />
                  <span className="absolute left-3 top-2 text-[13px] font-medium text-bone">
                    Live signal
                  </span>
                  <span className="absolute right-3 top-2.5 font-mono text-[11.5px] text-dim">
                    {lost
                      ? "no signal: the headset is disconnected"
                      : "cues are marked on the signal"}
                  </span>
                  {!lost && (
                    <EegCanvas
                      labels={headset!.sensors}
                      names={names}
                      mark={mark}
                      noisy={noisyChannels}
                      artifact={W.w("BLINK", "ARTIFACT")}
                    />
                  )}
                </div>
              </div>
            </Card>

            <Card className="relative flex min-h-0 flex-col">
              <Marker n={5} />
              <CardHeader
                title={W.Tries}
                right={
                  <span className="text-[13px] text-muted">
                    {trials.length} recorded
                  </span>
                }
              />
              <ol className="flex min-h-0 flex-1 flex-col overflow-y-auto xl:max-h-[calc(100%-52px)]">
                {trials
                  .slice()
                  .reverse()
                  .map((t) => (
                    <TrialRow key={t.n} t={t} label={W.Try} leftOut={W.w("left out", "excluded")} />
                  ))}
                {trials.length === 0 && (
                  <li className="px-5 py-4 text-[13.5px] text-muted">
                    {rec?.practice
                      ? `The practice ${W.try} isn't saved.`
                      : `The first ${W.try} is starting…`}
                  </li>
                )}
              </ol>
            </Card>
          </div>
        )}

        {phase === "review" && (
          <div className={WORK_SIDE}>
            <Card className="relative flex flex-col">
              <Marker n={5} />
              <CardHeader
                title={`${W.Recording} 1 · ${code.trim() || wearer}`}
                sub={`${W.count(trials.length)} · ${access === "me" ? "only you can see it" : "your team can see it"}`}
                right={
                  <span className="relative text-[13px] text-muted">
                    <Marker n={6} className="-left-8 -top-0.5" />
                    Use for training
                  </span>
                }
              />
              <ul className="flex max-h-[380px] flex-col overflow-y-auto short:max-h-[300px]">
                {trials.map((t) => (
                  <li
                    key={t.n}
                    className="flex items-center gap-4 border-b border-raised px-5 py-2.5 last:border-b-0"
                  >
                    <span className="w-16 font-mono text-[12.5px] text-muted">
                      {W.Try} {t.n}
                    </span>
                    <Badge tone="blue" className="w-[58px] justify-center">
                      {t.cue}
                    </Badge>
                    <svg
                      viewBox="0 0 96 24"
                      className="h-6 w-24 shrink-0"
                      aria-hidden="true"
                    >
                      <path
                        d={spark(t.n, !!t.noisy)}
                        fill="none"
                        stroke={
                          t.noisy ? "var(--color-warn)" : "var(--color-pulse)"
                        }
                        strokeWidth="1.3"
                      />
                    </svg>
                    <span
                      className={`flex flex-1 items-center gap-1.5 text-[13.5px] ${t.noisy ? "text-warn" : "text-soft"}`}
                    >
                      {t.noisy ? (
                        <>
                          <AlertIcon className="h-3.5 w-3.5" />{" "}
                          {W.w(
                            `Noisy: ${t.noisy}`,
                            `Artifact: ${t.noisy.toLowerCase()}`,
                          )}
                        </>
                      ) : (
                        <>
                          <CheckIcon className="h-3.5 w-3.5 text-pulse" /> Clean
                        </>
                      )}
                    </span>
                    <Toggle
                      on={t.use}
                      label={`Use ${W.try} ${t.n} for training`}
                      onClick={() => toggle(t.n)}
                    />
                  </li>
                ))}
              </ul>
            </Card>

            <Card className="flex flex-col">
              <CardHeader title={`This ${W.recording}`} />
              <div className="flex flex-col gap-5 p-5">
                <div className="grid grid-cols-3 gap-3">
                  <Figure value={trials.length} label="recorded" />
                  <Figure value={trials.length - noisyCount} label="clean" />
                  <Figure
                    value={trials.length - used.length}
                    label="left out"
                  />
                </div>
                {enough ? (
                  <p className="text-[14px] leading-[22px] text-muted">
                    {W.w(
                      "A try is set aside when the signal jumps, usually from a blink or a movement. You can add one back with its switch.",
                      "A trial is excluded when a channel exceeds ±100 µV or muscle (EMG) power is high during the cue. Switch it back on to include it.",
                    )}
                  </p>
                ) : (
                  // point 12: too few clean tries
                  <div
                    role="alert"
                    className="flex flex-col items-start gap-3 rounded-lg border border-warn/40 bg-warn/[0.07] p-4"
                  >
                    <p className="flex items-start gap-2 text-[14px] font-medium leading-[21px] text-bone">
                      <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-warn" />{" "}
                      You need at least 2 clean {W.tries} of each command.
                    </p>
                    <Button size="sm" onClick={() => start(8)}>
                      Record more
                    </Button>
                  </div>
                )}
                <p className="flex flex-wrap gap-2 text-[13.5px] text-soft">
                  For training: <Badge tone="blue">{usedPer.LEFT} LEFT</Badge>
                  <Badge tone="blue">{usedPer.RIGHT} RIGHT</Badge>
                </p>
                {/* uneven commands make a profile favour one (the data scientist review, finding 15) */}
                {used.length > 0 && Math.max(usedPer.LEFT, usedPer.RIGHT) / used.length > 0.6 && (
                  <p className="flex items-start gap-2 text-[13px] leading-[19px] text-warn">
                    <AlertIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" /> LEFT and RIGHT are uneven, so the {W.profile} may favour one. Turn{" "}
                    {W.tries} back on, or record another batch.
                  </p>
                )}
              </div>
            </Card>
          </div>
        )}
      </div>

      {phase === "form" && (
        <StepFooter
          status={
            touched && !canStart ? (
              <span className="text-bad">
                {codeError || "Tick that the wearer agreed to the recording."}
              </span>
            ) : (
              `${W.count(count)} take ${COUNTS.find((c) => c.n === count)?.time}, after one practice ${W.try}.`
            )
          }
        >
          <Button onClick={() => start(count)}>
            Start recording <ArrowIcon />
          </Button>
        </StepFooter>
      )}
      {(phase === "recording" || phase === "countdown") && (
        <StepFooter
          status={
            lost
              ? "The recording is paused until the headset is back."
              : rec?.practice
                ? `A practice ${W.try}: it isn't saved.`
                : "Recording. Keep the wearer still."
          }
        >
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
                <CheckIcon /> {used.length} clean {W.tries} ready for training.
              </span>
            ) : (
              `You need at least 2 clean ${W.tries} of each command. Record a few more.`
            )
          }
        >
          <Button variant="secondary" onClick={() => start(8)}>
            Record {W.count(8).replace("8", "8 more")}
          </Button>
          <Button
            onClick={() => {
              onSession({ wearer: code.trim(), access, trials });
              onNext();
            }}
            disabled={!enough}
          >
            Next: {W.w("Train profile", "Train model")} <ArrowIcon />
          </Button>
        </StepFooter>
      )}

      {/* point 9: the wearer's full-screen view; Esc goes back */}
      {/* rendered at the app's root: the screen's entrance animation would otherwise keep it inside the main area */}
      {wearerView &&
        (phase === "recording" || phase === "countdown") &&
        createPortal(
          <div
            className="fixed inset-0 z-[70] flex flex-col items-center justify-center gap-8 bg-carbon text-center"
            role="dialog"
            aria-modal="true"
            aria-label="Cue for the wearer"
          >
            {phase === "countdown" ? (
              <>
                <span className="text-[44px] font-semibold text-bone">
                  Ready? Recording starts
                </span>
                <span className="font-mono text-[80px] font-semibold leading-none text-pulse">
                  {left}
                </span>
              </>
            ) : (
              cueView(true)
            )}
            <button
              type="button"
              onClick={() => setWearerView(false)}
              className="absolute bottom-6 right-6 rounded-lg border border-raised px-3 py-1.5 text-[13px] text-muted hover:text-bone"
            >
              <kbd className="mr-2 font-mono text-[12px]">Esc</kbd> Back to the
              operator view
            </button>
          </div>,
          document.querySelector(".proto-root") ?? document.body,
        )}
    </>
  );
}

function Field({
  label,
  hint,
  error,
  id,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  id: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-[14.5px] font-medium text-bone">
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-[13px] text-bad">{error}</p>
      ) : (
        hint && <p className="text-[13px] text-muted">{hint}</p>
      )}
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
      aria-label={
        cue === "LEFT" ? "Arrow pointing left" : "Arrow pointing right"
      }
      role="img"
    >
      <path d="M40 24H9M20 12L8 24l12 12" />
    </svg>
  );
}

function ExpandIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3.5 w-3.5"
      aria-hidden="true"
    >
      <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
    </svg>
  );
}

/** a blink is normal, not a failure: grey and "left out", with no warning sign (the clarity review, finding 13) */
function TrialRow({ t, label, leftOut }: { t: Trial; label: string; leftOut: string }) {
  return (
    <li className="proto-in flex items-center gap-3 border-b border-raised px-5 py-2.5 last:border-b-0">
      <span className="w-16 font-mono text-[12px] text-muted">
        {label} {t.n}
      </span>
      <span className="w-12 font-mono text-[12px] text-soft">{t.cue}</span>
      <span className={`ml-auto flex items-center gap-1.5 text-[13px] ${t.noisy ? "text-muted" : "text-pulse"}`}>
        {!t.noisy && <CheckIcon className="h-3.5 w-3.5" />}
        {t.noisy ? `${t.noisy} · ${leftOut}` : "Clean"}
      </span>
    </li>
  );
}

function Toggle({
  on,
  label,
  onClick,
}: {
  on: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onClick}
      className={`relative h-6 w-10 shrink-0 rounded-full border transition-colors ${on ? "border-neural bg-neural" : "border-divider bg-raised"}`}
    >
      <span
        className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-[left] duration-200 ${on ? "left-[20px]" : "left-0.5"}`}
      />
    </button>
  );
}

/** a number in the recording summary, on the same type scale as the stat tiles */
function Figure({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-start">
      <span className="text-[40px] font-semibold leading-[1.1] tracking-[-0.02em] text-bone">
        {value}
      </span>
      <span className="text-[13.5px] text-muted">{label}</span>
    </div>
  );
}

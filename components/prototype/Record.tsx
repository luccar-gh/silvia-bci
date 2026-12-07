"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { EegCanvas } from "@/components/product/EegCanvas";
import {
  CUE_ORDER as ORDER,
  MIN_CLEAN,
  MIN_PER_HAND,
  NOISE_AT as NOISE,
  RECOMMENDED_TRIES,
  type Cue,
  type Fault,
  type Headset,
  type Session,
  type Signal,
  type Trial,
} from "./model";
import { AlertIcon, ArrowIcon, Badge, Button, Card, CardHeader, CheckIcon, Dot, InfoIcon, MoreDetails, StepFooter, StepHeader, Switch, WORK_SIDE, requiredLook } from "./ui";
import { Marker } from "./notes";
import { Hint, ShieldIcon, useSignalNames, useWords } from "./words";
import { PauseIcon } from "./Test";

/**
 * Step 3 · RECORD DATA (story map v2, ITERATION_3_DECISIONS.md points 9 and 12)
 * - Set the wearer's code, the number of tries and the access before I start.
 * - The wearer follows cues like "Imagine squeezing your left hand", on this screen or full screen.
 * - See which tries are noisy so I can leave them out.
 * Iteration 4:
 * - REC-01: slower tries with a clear "Imagine" phase and a separate "Rest" phase, each counting down.
 * - REC-02: an optional practice round of 2 tries that aren't saved.
 * - REC-03: Space or the Pause button pauses, and the hint is on the recording screen itself.
 * - REC-04: a custom number of tries, with its time estimate.
 * - REC-05 / D7: consent is a reminder to document it, with an optional reference, not a tick box.
 * - REC-06: the minimum for training is stated next to the number of tries, with a warning below it.
 * - REC-07: LEFT and RIGHT are the wearer's own hands.
 * - REC-08 / REC-09: "noisy" instead of "spoiled", and what switching a noisy try back on does.
 * - REC-10: the drawn signal only blinks on tries marked as a blink.
 * Scripted for testing: tries 3, 6 and 14 of each batch are noisy (a blink, a movement, a blink).
 * The facilitator can make the headset disconnect, or make a batch too noisy (point 12).
 */

/** one try: get ready → imagine (the cue) → rest */
const DUR = { ready: 1200, cue: 4000, rest: 2500 } as const;
const TRY_MS = DUR.ready + DUR.cue + DUR.rest;
/** "Ready? Recording starts" before the first try */
const COUNTDOWN = 3;
const PRESETS = [20, 30, 40];
const PRACTICE = 2;
/** a sensible range for one batch */
const MIN_TRIES = 4;
const MAX_TRIES = 100;

/** "about 2½ minutes" for n tries */
function estimate(n: number) {
  const s = (n * TRY_MS) / 1000 + COUNTDOWN;
  if (s < 60) return `about ${Math.round(s / 5) * 5} seconds`;
  const halves = Math.round(s / 30) / 2;
  const whole = Math.floor(halves);
  const text = halves % 1 ? (whole ? `${whole}½` : "½") : String(whole);
  return `about ${text} ${halves > 1 ? "minutes" : "minute"}`;
}

type Rec = { i: number; of: number; start: number; phase: keyof typeof DUR; practice: boolean };
/** iteration 4: "ready" is the break after the practice round, until the operator starts the recording */
type Phase = "form" | "recording" | "countdown" | "ready" | "review";
/** point 12: in a batch made too noisy on purpose, only the first LEFT and the first RIGHT are clean, whatever its size */
const few = (i: number): Trial["noisy"] => (i === 0 || i === 1 ? false : i % 2 ? "Movement" : "Blink");
/** point 12: the headset disconnects after this many tries of the batch */
const LOST_AFTER = 3;

const hand = (c: Cue) => (c === "LEFT" ? "left" : "right");

/** a small, fixed squiggle per try: calm when clean, jagged in the middle when noisy */
function spark(n: number, noisy: boolean) {
  let d = "";
  for (let x = 0; x <= 96; x += 2) {
    const burst = noisy && x > 34 && x < 62 ? 1 : 0;
    const y = 12 + Math.sin(x * 0.32 + n) * 3.5 + Math.sin(x * 0.9 + n * 2) * 1.6 + (noisy ? Math.sin(x * 2.4 + n) * 7 * burst : 0);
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
  hold = false,
}: {
  /** the app's "Stop the recording?" dialog is open */
  hold?: boolean;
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
  /** the sample wearer code (`?story=rehab`: P-07), shown as the placeholder */
  wearer?: string;
}) {
  const W = useWords();
  const names = useSignalNames(headset?.sensors ?? []);
  const [phase, setPhase] = useState<Phase>(session ? "review" : "form");
  // NAV-09: empty, with the sample code as the placeholder
  const [code, setCode] = useState(session?.wearer ?? "");
  const [access, setAccess] = useState<Session["access"]>(session?.access ?? "me");
  const [consentRef, setConsentRef] = useState(session?.consentRef ?? "");
  // 20 by default: enough clean tries for a first profile whose likely score is clearly above guessing
  const [count, setCount] = useState(RECOMMENDED_TRIES);
  const [custom, setCustom] = useState("");
  const [usingCustom, setUsingCustom] = useState(false);
  const [practice, setPractice] = useState(!session);
  const [touched, setTouched] = useState(false);
  const [trials, setTrials] = useState<Trial[]>(session?.trials ?? []);
  const [rec, setRec] = useState<Rec | null>(null);
  const [left, setLeft] = useState(COUNTDOWN);
  // iteration 4: what the 3-2-1 countdown leads into: the practice round, or the recording
  const [countFor, setCountFor] = useState<"practice" | "record">("record");
  const [batchOf, setBatchOf] = useState(RECOMMENDED_TRIES);
  // REC-03: paused by Space or the Pause button
  const [held, setHeld] = useState(false);
  // iteration 4: "Stop recording" asks first (the recording waits, paused), and a batch stopped
  // part-way can be resumed from the review: the tries it still had to record
  const [confirmStop, setConfirmStop] = useState(false);
  const [leftover, setLeftover] = useState(0);
  // point 9: the same cue, full screen, for the wearer, drawn into this app's own root
  const [wearerView, setWearerView] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const [portalTo, setPortalTo] = useState<Element | null>(null);
  const showWearer = () => {
    setPortalTo(rootRef.current?.closest(".proto-root") ?? document.body);
    setWearerView(true);
  };
  // point 12: errors armed for this batch
  const [tooFew, setTooFew] = useState(false);
  const [dropAt, setDropAt] = useState<number | null>(null);
  const [lost, setLost] = useState<"lost" | "reconnecting" | null>(null);
  // the seconds left in the current phase, for the visible countdown (REC-01)
  const [secs, setSecs] = useState(0);

  // every change is saved at once (a new batch, a switch), so leaving through the menu loses nothing
  const latest = useRef({ code, access, consentRef, trials, onSession });
  useEffect(() => {
    latest.current = { code, access, consentRef, trials, onSession };
  });
  const save = (t: Trial[]) => {
    const l = latest.current;
    l.onSession({ wearer: l.code.trim(), access: l.access, trials: t, consentRef: l.consentRef.trim() || undefined });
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
      if (recRef.current && latest.current.trials.length) save(latest.current.trials);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- on unmount only
    [],
  );

  const begin = useCallback((start: number, of: number) => {
    setPhase("recording");
    setRec({ i: 0, of, start, phase: "ready", practice: false });
  }, []);

  const noisyAt = (i: number) => (tooFew ? few(i) : NOISE[i]) ?? false;
  // each try is saved as soon as it's recorded, so a reload or a lost connection keeps it
  useEffect(() => {
    if (rec && !rec.practice && trials.length) save(trials);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per new try
  }, [trials.length]);
  // the leave dialog is open: hold the recording while the operator decides
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- follow the app's leave dialog
    if (hold && recording) setHeld(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the dialog opens
  }, [hold]);
  // a finished batch is saved after its last tries are in the list
  const [flush, setFlush] = useState(0);
  useEffect(() => {
    if (flush) save(trials);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per finished batch, with the tries as they are then
  }, [flush]);

  const finish = () => {
    setRec(null);
    setHeld(false);
    setTooFew(false);
    setPhase("review");
    setWearerView(false);
    // the newest tries haven't landed yet: save once they have (never during a render)
    setFlush((f) => f + 1);
  };


  // the try loop: get ready → imagine → rest, then the next try (paused while held or while the headset is lost)
  useEffect(() => {
    if (!rec || lost || held) return;
    const id = window.setTimeout(() => {
      if (rec.phase === "ready") return setRec({ ...rec, phase: "cue" });
      if (rec.phase === "cue") {
        if (!rec.practice) {
          const noisy = noisyAt(rec.i);
          setTrials((t) => [...t, { n: rec.start + rec.i + 1, cue: ORDER[rec.i % ORDER.length], noisy, use: !noisy }]);
        }
        return setRec({ ...rec, phase: "rest" });
      }
      // after the rest
      if (rec.practice) {
        if (rec.i + 1 < rec.of) return setRec({ ...rec, i: rec.i + 1, phase: "ready" });
        // iteration 4: a clear break; the operator starts the recording when the wearer is ready
        setRec(null);
        return setPhase("ready");
      }
      if (dropAt !== null && rec.i + 1 === dropAt) {
        setDropAt(null);
        setLost("lost");
        onLost(true);
        return setRec({ ...rec, i: rec.i + 1, phase: "ready" });
      }
      if (rec.i + 1 >= rec.of) return finish();
      setRec({ ...rec, i: rec.i + 1, phase: "ready" });
    }, DUR[rec.phase]);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one step per state of the loop
  }, [rec, lost, held]);

  // the visible countdown of the current phase
  useEffect(() => {
    if (!rec || rec.phase === "ready") return;
    const total = Math.round(DUR[rec.phase] / 1000);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restart the countdown with each phase
    setSecs(total);
    if (held || lost) return;
    const id = window.setInterval(() => setSecs((s) => Math.max(1, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [rec, held, lost]);

  // "Ready? Recording starts in 3, 2, 1"
  useEffect(() => {
    if (phase !== "countdown" || held) return;
    // numbering carries on from the highest try number, so two tries never share one
    const lastN = trials.reduce((m, t) => Math.max(m, t.n), 0);
    const id = window.setTimeout(() => {
      if (left > 1) return setLeft(left - 1);
      if (countFor === "practice") {
        setPhase("recording");
        return setRec({ i: 0, of: PRACTICE, start: 0, phase: "ready", practice: true });
      }
      begin(lastN, batchOf);
    }, 1000);
    return () => window.clearTimeout(id);
  }, [phase, left, begin, trials, batchOf, held, countFor]);
  /** the 3-2-1 countdown, into the practice round or the recording */
  const countdownTo = (to: "practice" | "record") => {
    setCountFor(to);
    setRec(null);
    setHeld(false);
    setLeft(COUNTDOWN);
    setPhase("countdown");
  };

  // Space pauses and resumes (REC-03); Esc takes the wearer's full-screen view back to the operator's
  useEffect(() => {
    if (!recording) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && wearerView) return setWearerView(false);
      if (e.code !== "Space") return;
      // the leave dialog's buttons answer Space themselves
      if (document.querySelector("[data-leave-dialog]")) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName))) return;
      e.preventDefault();
      // while "Stop recording?" is asked, the answer is one of its buttons
      if (!lost && !confirmStop) setHeld((h) => !h);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [recording, wearerView, lost, confirmStop]);

  /** the prototype only: the rest of this batch at once, so a test session doesn't wait (P01) */
  const skipAhead = () => {
    if (!rec || rec.practice) return;
    // the current try is in the list only once its Imagine phase has ended (during Rest)
    const from = rec.phase === "rest" ? rec.i + 1 : rec.i;
    const extra: Trial[] = [];
    for (let i = from; i < rec.of; i++) {
      const noisy = noisyAt(i);
      extra.push({ n: rec.start + i + 1, cue: ORDER[i % ORDER.length], noisy, use: !noisy });
    }
    setDropAt(null);
    setTrials((t) => [...t, ...extra]);
    finish();
  };

  const cue = rec ? ORDER[rec.i % ORDER.length] : null;
  const noisyNow = rec && rec.phase === "cue" && !rec.practice ? noisyAt(rec.i) || undefined : undefined;
  const mark = useMemo(
    () =>
      rec && rec.phase !== "ready"
        ? {
            id: (rec.start + rec.i) * 2 + (rec.phase === "rest" ? 1 : 0) + (rec.practice ? 10_000 : 0),
            label: rec.phase === "cue" ? ORDER[rec.i % ORDER.length] : "REST",
          }
        : undefined,
    [rec],
  );
  // REC-10: a movement makes every channel noisy; a blink shows as a blink, tagged on the signal
  const noisyChannels = useMemo(() => (noisyNow === "Movement" && headset ? headset.sensors.map((_, i) => i) : undefined), [noisyNow, headset]);
  const blinkKey = noisyNow === "Blink" && rec ? rec.start + rec.i + 1 : undefined;

  const customN = Number(custom);
  const customOk = Number.isInteger(customN) && customN >= MIN_TRIES && customN <= MAX_TRIES;
  const chosen = usingCustom ? (customOk ? customN : null) : count;
  const codeError = code.trim() ? "" : "Add a code for the wearer.";
  const countError = chosen === null ? `Enter a whole number from ${MIN_TRIES} to ${MAX_TRIES}.` : "";
  const canStart = !codeError && !countError;

  const start = (of: number) => {
    setTouched(true);
    if (!code.trim()) return;
    if (!headset) return onConnect();
    setBatchOf(of);
    setHeld(false);
    setConfirmStop(false);
    setLeftover(0);
    // point 12: the facilitator's errors take effect in this batch
    setTooFew(faults.includes("few"));
    if (faults.includes("few")) onFault("few");
    setDropAt(faults.includes("lost") ? LOST_AFTER : null);
    if (faults.includes("lost")) onFault("lost");
    // REC-02: the practice round is optional, and only before the first batch; both start with a countdown
    setPractice(false);
    countdownTo(practice ? "practice" : "record");
  };
  /** tries of this batch already in the list (the current one is in only once its Imagine phase has ended) */
  const doneInBatch = rec && !rec.practice ? (rec.phase === "rest" ? rec.i + 1 : rec.i) : 0;
  /** what stopping now would leave of the batch: all of it before the first try, else the rest */
  const leftIfStopped = rec && !rec.practice ? rec.of - doneInBatch : batchOf;
  const askStop = () => {
    if (!lost) setHeld(true);
    setConfirmStop(true);
  };
  /** pause or resume from any button; resuming also drops a pending "Stop recording?" */
  const togglePause = () => {
    if (held) setConfirmStop(false);
    setHeld((h) => !h);
  };
  const stop = () => {
    if (lost) onDisconnect();
    setLeftover(trials.length ? leftIfStopped : 0);
    setConfirmStop(false);
    setRec(null);
    setHeld(false);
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
  /** iteration 4: set every noisy try aside again, from the warning under the list */
  const setNoisyAside = () => {
    const next = trials.map((x) => (x.noisy ? { ...x, use: false } : x));
    setTrials(next);
    save(next);
  };

  const used = trials.filter((t) => t.use);
  const usedPer = { LEFT: used.filter((t) => t.cue === "LEFT").length, RIGHT: used.filter((t) => t.cue === "RIGHT").length };
  // the minimum counts clean tries only; a noisy try switched back on is used, but doesn't count toward it
  const cleanUsed = used.filter((t) => !t.noisy);
  const cleanPer = { LEFT: cleanUsed.filter((t) => t.cue === "LEFT").length, RIGHT: cleanUsed.filter((t) => t.cue === "RIGHT").length };
  const enough = cleanPer.LEFT >= MIN_PER_HAND && cleanPer.RIGHT >= MIN_PER_HAND;
  // iteration 4: exactly what's missing before training, said the same way in the card and the footer
  const missL = Math.max(0, MIN_PER_HAND - cleanPer.LEFT);
  const missR = Math.max(0, MIN_PER_HAND - cleanPer.RIGHT);
  const more = (k: number) => `${k} more clean ${k === 1 ? W.try : W.tries}`;
  const missing =
    missL === missR ? `${more(missL)} of each hand` : missL && missR ? `${more(missL)} for LEFT and ${more(missR)} for RIGHT` : missL ? `${more(missL)} for LEFT` : `${more(missR)} for RIGHT`;
  const noisyCount = trials.filter((t) => t.noisy).length;
  const noisyUsed = trials.filter((t) => t.noisy && t.use).length;
  /** how many more tries would likely reach the minimum (a few are usually set aside) */
  // a round batch of 10 (it covers a small gap with room for blinks, and 10 + 10 is the recommended 20);
  // more when the gap is bigger: twice the larger gap, plus the one in five usually set aside
  const moreNeeded = Math.max(10, Math.ceil((Math.max(MIN_PER_HAND - cleanPer.LEFT, MIN_PER_HAND - cleanPer.RIGHT, 0) * 2) / 0.8 / 2) * 2);

  if (!headset && phase !== "review")
    return (
      <>
        <div className="flex flex-1 flex-col gap-8 short:gap-6">
          <StepHeader n={3} title="Record data" lead="Record trials while the wearer follows cues on the screen." />
          <Card className="flex max-w-[560px] flex-col items-start gap-4 p-6">
            <p className="text-[16px] text-soft">Connect a headset first. Recording needs a live signal.</p>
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
            <span className={`font-mono uppercase tracking-[0.16em] text-muted ${big ? "text-[20px]" : "text-[15px]"}`}>
              {rec.practice ? `Practice ${rec.i + 1} of ${rec.of} · get ready` : "Get ready"}
            </span>
            <span className={`text-soft ${big ? "text-[36px]" : "text-[22px]"}`}>Next: {hand(cue)} hand</span>
          </>
        )}
        {rec.phase === "cue" && (
          <>
            <span className={`font-mono uppercase tracking-[0.16em] text-pulse ${big ? "text-[22px]" : "text-[16px]"}`}>
              Imagine <span aria-hidden="true">· {secs}</span>
            </span>
            <BigArrow cue={cue} className={big ? "h-44 w-44" : "h-20 w-20 short:h-16 short:w-16"} />
            <span className={`font-semibold tracking-[-0.01em] text-bone ${big ? "text-[48px]" : "text-[26px]"}`}>Imagine squeezing your {hand(cue)} hand</span>
            <span className={`overflow-hidden rounded-full bg-raised ${big ? "h-2 w-[28rem]" : "h-1.5 w-64"}`}>
              <span
                key={`${rec.start}-${rec.i}-${rec.practice}-${held}`}
                className="block h-full rounded-full bg-pulse"
                style={{ animation: held ? undefined : `proto-count ${DUR.cue}ms linear forwards` }}
              />
            </span>
          </>
        )}
        {rec.phase === "rest" && (
          <>
            <span className={`font-mono uppercase tracking-[0.16em] text-muted ${big ? "text-[22px]" : "text-[15px]"}`}>
              Rest <span aria-hidden="true">· {secs}</span>
            </span>
            <span className={`font-semibold text-soft ${big ? "text-[48px]" : "text-[28px]"}`}>Rest</span>
            <span className={`text-muted ${big ? "text-[22px]" : "text-[15px]"}`}>
              {rec.practice && rec.i + 1 >= rec.of ? "That was the practice." : "Relax your hands and look at the screen."}
            </span>
          </>
        )}
      </>
    );

  return (
    <>
      <div ref={rootRef} className="flex flex-1 flex-col gap-6 short:gap-4">
        <StepHeader
          n={3}
          title="Record data"
          // iteration 5: one line, so the recording gets the room; the noisy-tries part once there's something to
          // review (the form doesn't need it). The notice under the tries says why they're set aside.
          lead={
            <p className="step-lead text-[17px] leading-[1.5] text-soft">
              {phase === "form"
                ? W.w("The wearer follows cues on the screen while Silvia records.", "The wearer follows cues while Silvia records.")
                : W.w(
                    `The wearer follows cues on the screen while Silvia records. Noisy ${W.tries} are set aside.`,
                    "The wearer follows cues while Silvia records; trials with artifacts are flagged.",
                  )}
            </p>
          }
        />

        {signal === "issue" && phase !== "review" && (
          <div role="alert" className="flex items-center gap-4 rounded-lg border border-warn/40 bg-warn/[0.07] px-4 py-2.5">
            <AlertIcon className="h-5 w-5 shrink-0 text-warn" />
            <p className="min-w-0 flex-1 text-[16px] text-soft">
              <span className="font-medium text-bone">A sensor still has poor contact.</span> You continued anyway, so some {W.tries} may be noisy.
            </p>
            <Button size="sm" variant="secondary" onClick={onConnect}>
              Fix it
            </Button>
          </div>
        )}

        {phase === "form" && (
          // iteration 5: in reading order, "Before you start" first, then the settings. Lighter than two cards:
          // one card, two numbered sections, no boxes inside it, one short line per hint
          <Card className="relative flex flex-col">
            <Marker n={1} />
            {/* 1 · the operator's duty first, then what the wearer hears and sees */}
            <section aria-labelledby="rec-before" className="flex flex-col gap-4 px-6 py-5 short:gap-2.5 short:py-3.5">
              <SectionTitle n={1} id="rec-before">Before you start</SectionTitle>
              {/* REC-05 / D7: a reminder, not a confirmation the app pretends to record. Iteration 5: consent matters most,
                  so it's the first thing on the screen, in its own strip (the blue strip Set up uses for who's who), not a grey line */}
              <div role="note" className="flex items-center gap-3 rounded-xl border border-neural/40 bg-neural/[0.06] px-4 py-2.5 short:py-1.5">
                <ShieldIcon className="h-5 w-5 shrink-0 text-pulse" />
                <p className="text-[16px] leading-[1.5] text-soft">
                  <span className="font-medium text-bone">Get the wearer&apos;s consent first.</span> Document it as your study&apos;s ethics protocol requires.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] xl:gap-8">
                <div className="flex flex-col gap-1.5">
                  <p className="text-[15px] text-muted">Read this to the wearer:</p>
                  <blockquote className="border-l-2 border-neural pl-4 text-[16px] leading-[1.6] text-bone">
                    “Keep still and look at the screen. When an arrow appears, imagine squeezing that hand, but don&apos;t move it. Relax when it says Rest.”
                  </blockquote>
                </div>
                {/* iteration 5: level with the quote it explains, in the same size (16px), not with "Read this to the wearer" */}
                <p className="flex items-start gap-3 text-[16px] leading-[1.6] text-muted xl:pt-[28.5px]">
                  <BigArrow cue="LEFT" className="mt-0.5 h-6 w-6 shrink-0" />
                  <span>
                    {/* iteration 5: in plainer words */}
                    An arrow shows the wearer which hand to imagine, {DUR.cue / 1000}&nbsp;seconds at a time. You can show it full screen.
                  </span>
                </p>
              </div>
            </section>

            {/* 2 · the settings: who (required, first), then how many tries */}
            <section aria-labelledby="rec-settings" className="grid grid-cols-1 gap-6 border-t border-raised px-6 py-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] xl:gap-10 short:py-4">
              <div className="flex flex-col gap-4">
                <SectionTitle n={2} id="rec-settings">Recording settings</SectionTitle>
                <Field
                  label="Wearer code"
                  required
                  missing={!code.trim() && !touched}
                  hint={<Hint as="span">A code, never a name, so recordings stay anonymous.</Hint>}
                  error={touched ? codeError : ""}
                  id="wearer"
                >
                  <input
                    id="wearer"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    onBlur={() => setTouched(true)}
                    aria-invalid={(touched && !!codeError) || undefined}
                    aria-required="true"
                    autoComplete="off"
                    placeholder={`For example: ${wearer}`}
                    className={`h-12 w-full rounded-lg border px-3.5 font-mono text-[15px] text-bone outline-none transition-colors placeholder:font-sans placeholder:text-dim focus:border-pulse ${
                      // iteration 4: amber while it's still empty, so it's clear it has to be filled in; red once left empty
                      touched && codeError ? "border-bad bg-surface" : codeError ? "border-warn/70 bg-warn/[0.05]" : "border-divider bg-surface"
                    }`}
                  />
                </Field>
                {/* REC-02: a plain row, no box around it */}
                <div className="flex items-center justify-between gap-4">
                  <span className="flex flex-col">
                    <span className="text-[16px] text-bone">Start with a practice round</span>
                    <span className="text-[14px] text-muted">{PRACTICE} {W.tries} first, not saved</span>
                  </span>
                  <Switch on={practice} label="Start with a practice round" onClick={() => setPractice((p) => !p)} />
                </div>
              </div>

              <fieldset className="flex flex-col gap-2.5 xl:pt-[38px]">
                <legend className="sr-only">Number of {W.tries}</legend>
                <span aria-hidden="true" className="text-[16px] font-medium text-bone">
                  Number of {W.tries} <span className="font-normal text-muted">· {RECOMMENDED_TRIES} recommended</span>
                </span>
                <div className="grid grid-cols-2 items-stretch gap-2 lg:grid-cols-4">
                  {PRESETS.map((n) => {
                    const on = !usingCustom && count === n;
                    return (
                      <label
                        key={n}
                        className={`flex cursor-pointer flex-col rounded-lg border px-3.5 py-2.5 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-pulse ${
                          on ? "border-neural bg-neural/[0.08]" : "border-raised hover:border-divider"
                        }`}
                      >
                        <input
                          type="radio"
                          name="count"
                          checked={on}
                          onChange={() => {
                            setCount(n);
                            setUsingCustom(false);
                          }}
                          className="sr-only"
                        />
                        <span className="text-[16px] font-medium text-bone">{W.count(n)}</span>
                        <span className="text-[14px] text-muted">{estimate(n).replace("minutes", "min").replace("minute", "min")}</span>
                      </label>
                    );
                  })}
                  {/* REC-04: any number in range; the time it takes shows in the bar at the bottom */}
                  <label
                    className={`flex min-w-0 cursor-pointer flex-col gap-1 rounded-lg border px-3.5 py-2 transition-colors ${usingCustom ? "border-neural bg-neural/[0.08]" : "border-raised hover:border-divider"}`}
                  >
                    <span className="text-[16px] font-medium text-bone">
                      <input type="radio" name="count" checked={usingCustom} onChange={() => setUsingCustom(true)} className="sr-only" />
                      Custom
                    </span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={MIN_TRIES}
                      max={MAX_TRIES}
                      value={custom}
                      onFocus={() => setUsingCustom(true)}
                      onChange={(e) => {
                        setCustom(e.target.value);
                        setUsingCustom(true);
                      }}
                      placeholder={`${MIN_TRIES} to ${MAX_TRIES}`}
                      aria-label={`Custom number of ${W.tries}, ${MIN_TRIES} to ${MAX_TRIES}`}
                      aria-invalid={(usingCustom && !!countError) || undefined}
                      // iteration 5: once Custom is chosen, the number is required: amber while empty, red if it's out of range
                      className={`h-7 w-full min-w-0 rounded-md border px-2 font-mono text-[14px] text-bone outline-none [appearance:textfield] placeholder:font-sans placeholder:text-dim focus:border-pulse [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${
                        usingCustom ? requiredLook(!customOk, custom.trim() !== "") : "border-divider bg-surface"
                      }`}
                    />
                  </label>
                </div>
                {/* iteration 5: amber while the number is still missing, red only for a number out of range */}
                {usingCustom && countError && (
                  <p className={`text-[15px] ${custom.trim() ? "text-bad" : "text-warn"}`}>
                    {custom.trim() ? countError : `Custom: enter how many ${W.tries}, ${MIN_TRIES} to ${MAX_TRIES}.`}
                  </p>
                )}
                {/* REC-06: the minimum, next to the choice, and a warning below it */}
                <p className="text-[14px] leading-[1.5] text-muted">
                  Training needs at least <span className="text-bone">{MIN_CLEAN} clean {W.tries}</span>, {MIN_PER_HAND} per hand. A few are usually set aside for blinks.
                </p>
                {chosen !== null && chosen < 16 && (
                  <p role="status" className="flex items-start gap-2 text-[15px] leading-[1.5] text-warn">
                    <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      {W.count(chosen)} are probably too few to train on. <span className="text-soft">{RECOMMENDED_TRIES} saves a second round.</span>
                    </span>
                  </p>
                )}
              </fieldset>
            </section>

            {/* iteration 5: the optional settings, folded along the card's bottom */}
            <div className="border-t border-raised px-6 py-3">
              <MoreDetails label="More options: access and consent reference">
                <div className="mt-1 grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <Field label="Who can see the recordings" id="access">
                    <select
                      id="access"
                      value={access}
                      onChange={(e) => setAccess(e.target.value as Session["access"])}
                      className="h-11 w-full rounded-lg border border-divider bg-surface px-3 text-[16px] text-bone outline-none focus:border-pulse"
                    >
                      <option value="me">Only me</option>
                      <option value="team">My team</option>
                    </select>
                  </Field>
                  <Field label="Consent reference · optional" id="consent">
                    <input
                      id="consent"
                      value={consentRef}
                      onChange={(e) => setConsentRef(e.target.value)}
                      maxLength={40}
                      autoComplete="off"
                      placeholder="For example: CF-2026-014"
                      className="h-11 w-full rounded-lg border border-divider bg-surface px-3 text-[15px] text-bone outline-none placeholder:text-dim focus:border-pulse"
                    />
                  </Field>
                </div>
              </MoreDetails>
            </div>
          </Card>
        )}

        {(phase === "recording" || phase === "countdown" || phase === "ready") && (
          // iteration 5: the tries list is as narrow as its rows need (300px), so the cue gets the width
          <div className="grid flex-1 grid-cols-1 items-stretch gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
            <Card className="flex flex-col overflow-hidden">
              {/* iteration 4: every row of this card keeps its height while the recording runs, so only the
                  text changes and the screen never rescales (one line here; long labels are cut, not wrapped) */}
              <div className="flex h-[56px] shrink-0 flex-nowrap items-center gap-3 overflow-hidden border-b border-raised px-5">
                {phase === "ready" ? (
                  <Badge tone="blue">
                    <CheckIcon className="h-3.5 w-3.5" /> Practice done
                  </Badge>
                ) : rec?.practice || (phase === "countdown" && countFor === "practice") ? (
                  <Badge tone="blue">Practice · not saved</Badge>
                ) : (
                  <Badge tone={lost || held ? "warn" : "bad"}>
                    <Dot tone={lost || held ? "warn" : "bad"} pulse={!lost && !held} /> {lost || held ? "Paused" : "Recording"}
                  </Badge>
                )}
                <span className="min-w-0 truncate text-[16px] text-bone">
                  {phase === "ready"
                    ? "Next: the recording"
                    : phase === "countdown"
                      ? countFor === "practice"
                        ? `Practice round · ${PRACTICE} ${W.tries}`
                        : "Get ready"
                      : rec?.practice
                        ? `Practice ${W.try} ${rec.i + 1} of ${rec.of}`
                        : rec && `${W.Try} ${rec.start + rec.i + 1} of ${rec.start + rec.of}`}
                </span>
                <div className="ml-auto flex shrink-0 items-center gap-2">
                  {/* REC-03: pause right where the tries run */}
                  <Button size="sm" variant="secondary" onClick={togglePause} disabled={!!lost || phase === "ready"}>
                    {held ? <PlayIcon /> : <PauseIcon className="h-3.5 w-3.5" />} {held ? "Resume" : "Pause"}
                    <kbd className="rounded border border-divider px-1 font-mono text-[13px] text-muted">Space</kbd>
                  </Button>
                  <Button size="sm" variant="secondary" className="relative" onClick={showWearer} disabled={!!lost}>
                    <Marker n={3} className="-left-3 -top-3" />
                    <ExpandIcon /> Show to the wearer
                  </Button>
                </div>
              </div>

              {/* the cue the wearer sees */}
              {/* iteration 5: grows into the card's free space (at least 300px, 240px on short windows) */}
              <div className="relative flex min-h-[300px] flex-1 flex-col items-center justify-center gap-4 text-center short:min-h-[240px]" aria-live="polite">
                <Marker n={2} className="left-4 top-4" />
                {phase === "countdown" ? (
                  <>
                    <span className="text-[26px] font-semibold text-bone">{countFor === "practice" ? "Practice round starts in" : "Recording starts in"}</span>
                    <span className="font-mono text-[44px] font-semibold leading-none text-pulse">{left}</span>
                    <span className="text-[15px] text-muted">
                      {countFor === "practice" ? `${PRACTICE} practice ${W.tries}. They aren't saved.` : `${W.count(batchOf)}. Keep the wearer still.`}
                    </span>
                  </>
                ) : phase === "ready" ? (
                  // iteration 4: the break between the practice round and the recording; the operator decides when
                  <div className="flex flex-col items-center gap-3">
                    <span className="flex items-center gap-2 text-[15px] text-pulse">
                      <CheckIcon className="h-4 w-4" /> Practice done
                    </span>
                    <span className="text-[26px] font-semibold text-bone">Ready to record?</span>
                    <span className="max-w-[46ch] text-[16px] leading-[1.5] text-soft">
                      Ask the wearer if they&apos;re ready. Recording takes {W.count(batchOf)}, {estimate(batchOf)}, and starts with a 3-second countdown.
                    </span>
                    <div className="mt-2 flex gap-2">
                      <Button variant="secondary" onClick={() => countdownTo("practice")}>
                        Practice again
                      </Button>
                      <Button onClick={() => countdownTo("record")}>
                        Start recording <ArrowIcon />
                      </Button>
                    </div>
                  </div>
                ) : lost ? (
                  // point 12: the headset disconnected mid-recording
                  <div role="alert" className="flex max-w-[520px] flex-col items-start gap-4 rounded-xl border border-warn/40 bg-warn/[0.07] px-6 py-5 text-left">
                    <span className="flex items-start gap-2.5 text-[17px] font-semibold leading-[1.45] text-bone">
                      <AlertIcon className="mt-0.5 h-5 w-5 shrink-0 text-warn" /> The headset disconnected. {W.Tries} so far are saved.
                    </span>
                    <div className="flex gap-2 pl-[30px]">
                      <Button size="sm" onClick={reconnect} loading={lost === "reconnecting"}>
                        {lost === "reconnecting" ? "Reconnecting…" : "Reconnect"}
                      </Button>
                      <Button size="sm" variant="secondary" onClick={stop} disabled={lost === "reconnecting"}>
                        Stop
                      </Button>
                    </div>
                  </div>
                ) : (
                  cueView(false)
                )}
                {held && !lost && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-carbon/85 backdrop-blur-sm" role="status">
                    <span className="flex items-center gap-2 text-[20px] font-semibold text-bone">
                      <PauseIcon className="h-5 w-5 text-pulse" /> Paused
                    </span>
                    <span className="text-[16px] text-soft">The current {W.try} starts again when you resume.</span>
                    <Button onClick={togglePause}>Resume</Button>
                  </div>
                )}
              </div>
              {/* iteration 5: the strip under the cue ("Cue: the wearer's right hand", "A simulated wearer follows the cues…")
                  is gone: the cue says whose hand, and Pause with its Space key is in the bar above */}
              <div className="border-t border-raised px-5 py-4 short:py-3">
                <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="text-[15px] font-medium text-bone">Live signal</span>
                  <span className="text-[13px] text-muted">{lost ? "No signal: the headset is disconnected" : "Cues are marked on the signal"}</span>
                </div>
                <div className="relative h-[136px] rounded-lg border border-raised bg-void/50 p-2 short:h-[112px]">
                  <Marker n={4} className="-left-3 -top-3" />
                  {!lost && (
                    <EegCanvas
                      labels={headset!.sensors}
                      names={names}
                      mark={mark}
                      noisy={noisyChannels}
                      blinks={false}
                      blink={blinkKey}
                      artifact={W.w("BLINK", "ARTIFACT")}
                    />
                  )}
                </div>
              </div>
            </Card>

            <Card className="relative flex min-h-0 flex-col">
              <Marker n={5} />
              <CardHeader title={W.Tries} right={<span className="text-[15px] text-muted">{trials.length} recorded</span>} />
              {/* the list scrolls inside the card: the card is as tall as the cue card, never taller (no page scroll) */}
              <div className="relative min-h-[160px] flex-1">
              <ol className="absolute inset-0 flex flex-col overflow-y-auto">
                {trials
                  .slice()
                  .reverse()
                  .map((t) => (
                    <TrialRow key={t.n} t={t} label={W.Try} setAside={W.w("set aside", "excluded")} />
                  ))}
                {trials.length === 0 && (
                  <li className="px-5 py-4 text-[15px] text-muted">{rec?.practice ? `Practice ${W.tries} aren't saved.` : `The first ${W.try} is starting…`}</li>
                )}
              </ol>
              </div>
            </Card>
          </div>
        )}

        {phase === "review" && (
          // iteration 5: the cards reach down to the bottom bar, so the list shows more tries; the noisy-try
          // warning, when there is one, keeps its own height under them
          <div className={`${WORK_SIDE} flex-1 ${noisyCount > 0 ? "grid-rows-[minmax(0,1fr)_auto]" : "grid-rows-[minmax(0,1fr)]"}`}>
            <Card className="relative flex flex-col">
              <Marker n={5} />
              <CardHeader
                title={`${W.Recording} 1 · ${code.trim() || wearer}`}
                sub={`${W.count(trials.length)} · ${access === "me" ? "only you can see it" : "your team can see it"}${consentRef.trim() ? ` · consent ${consentRef.trim()}` : ""}`}
                right={
                  <span className="relative text-[15px] text-muted">
                    <Marker n={6} className="-left-8 -top-0.5" />
                    Use for training
                  </span>
                }
              />
              {/* fills the card's height; the tries scroll inside */}
              <div className="relative min-h-[240px] flex-1">
              <ul className="absolute inset-0 flex flex-col overflow-y-auto">
                {trials.map((t) => (
                  <li key={t.n} className="flex items-center gap-4 border-b border-raised px-5 py-2.5 last:border-b-0">
                    <span className="w-[72px] font-mono text-[14px] text-muted">
                      {W.Try} {t.n}
                    </span>
                    <Badge tone="blue" className="w-[64px] justify-center" >
                      {t.cue}
                    </Badge>
                    <svg viewBox="0 0 96 24" className="h-6 w-24 shrink-0" role="img" aria-label={t.noisy ? `Signal with a ${t.noisy.toLowerCase()} in the middle` : "A calm signal"}>
                      <path d={spark(t.n, !!t.noisy)} fill="none" stroke={t.noisy ? "var(--color-warn)" : "var(--color-pulse)"} strokeWidth="1.3" />
                    </svg>
                    <span className={`flex flex-1 items-center gap-1.5 text-[16px] ${t.noisy ? "text-warn" : "text-soft"}`}>
                      {t.noisy ? (
                        <>
                          <AlertIcon className="h-3.5 w-3.5" /> {W.w(`Noisy trial (${t.noisy.toLowerCase()})`, `Artifact: ${t.noisy.toLowerCase()}`)}
                        </>
                      ) : (
                        <>
                          <CheckIcon className="h-3.5 w-3.5 text-pulse" /> Clean
                        </>
                      )}
                    </span>
                    <Switch on={t.use} label={`Use ${W.try} ${t.n} for training`} onClick={() => toggle(t.n)} />
                  </li>
                ))}
              </ul>
              </div>
            </Card>

            <Card className="flex flex-col">
              <CardHeader title={`This ${W.recording}`} />
              {/* iteration 5: the content scrolls inside the card, so opening "How noise is detected" never makes the
                  card taller and the screen never re-fits (min-height: what the card shows closed) */}
              <div className="relative min-h-[300px] flex-1">
              <div className="absolute inset-0 flex flex-col gap-5 overflow-y-auto p-5">
                <div className="grid grid-cols-3 gap-3">
                  <Figure value={trials.length} label="recorded" />
                  <Figure value={trials.length - noisyCount} label="clean" />
                  <Figure value={trials.length - used.length} label="set aside" />
                </div>
                <p className="flex flex-wrap items-center gap-2 text-[16px] text-soft">
                  For training: <Badge tone="blue">{usedPer.LEFT} LEFT</Badge>
                  <Badge tone="blue">{usedPer.RIGHT} RIGHT</Badge>
                  {/* iteration 5: how many noisy tries are on is said by the notice under the cards (here it wrapped to a new
                      line on smaller windows, which moved the layout) */}
                </p>
                {/* iteration 5: only what's needed. The paragraph on why trials are set aside repeated the lead and the
                    notice below; how it works is folded under "How noise is detected" */}
                {!enough && (
                  // REC-06 / point 12: under the minimum
                  <div role="alert" className="flex flex-col items-start gap-3 rounded-lg border border-warn/40 bg-warn/[0.07] p-4">
                    <p className="flex items-start gap-2 text-[16px] font-medium leading-[1.5] text-bone">
                      {/* iteration 5: simpler, what's missing first */}
                      <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-warn" /> {missing.charAt(0).toUpperCase() + missing.slice(1)} needed.
                    </p>
                    <p className="text-[15px] leading-[1.5] text-soft">
                      Training needs {MIN_PER_HAND} clean {W.tries} per hand.
                      {noisyUsed > 0 && ` Noisy ${W.tries} switched on don't count.`}
                    </p>
                    <Button size="sm" onClick={() => start(leftover || moreNeeded)}>
                      {leftover ? `Resume recording (${leftover} left)` : `Record ${moreNeeded} more`}
                    </Button>
                  </div>
                )}
                {/* uneven commands make a profile favour one (the data scientist review, finding 15) */}
                {used.length > 0 && Math.max(usedPer.LEFT, usedPer.RIGHT) / used.length > 0.6 && (
                  <p className="flex items-start gap-2 text-[16px] leading-[1.5] text-warn">
                    <AlertIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" /> LEFT and RIGHT are uneven, so the {W.profile} may favour one. Turn {W.tries} back on, or record another
                    batch.
                  </p>
                )}
                <MoreDetails label="How noise is detected">
                  {W.w(
                    "Silvia looks for big jumps in the signal during each cue, usually from a blink or a movement, and sets those trials aside. Switch one back on in the list to use it anyway.",
                    "A trial is excluded when a channel exceeds ±100 µV or muscle (EMG) power is high during the cue.",
                  )}
                </MoreDetails>
              </div>
              </div>
            </Card>

            {/* REC-09, iteration 5: one notice under the cards, always in the same place and the same size, so a switch
                never moves the layout. Neutral while every noisy try is set aside (what switching one back on does); amber, with
                the way back, once one is switched on (iteration 4's warning). */}
            {noisyCount > 0 && (
              <div
                role="status"
                className={`flex min-h-[68px] items-center gap-3.5 rounded-xl border px-5 py-2.5 xl:col-span-2 ${noisyUsed > 0 ? "border-warn/40 bg-warn/[0.07]" : "border-raised bg-surface/50"}`}
              >
                {noisyUsed > 0 ? <AlertIcon className="h-4 w-4 shrink-0 text-warn" /> : <InfoIcon className="h-4 w-4 shrink-0 text-muted" />}
                <div className="flex flex-1 flex-col">
                  <p className="text-[16px] font-medium leading-[1.45] text-bone">
                    {noisyUsed === 0
                      ? W.w(`Noisy ${W.tries} are set aside`, "Trials with artifacts are excluded")
                      : noisyUsed === 1
                        ? `1 noisy ${W.try} will be used for training`
                        : `${noisyUsed} noisy ${W.tries} will be used for training`}
                  </p>
                  {/* the box keeps one height (room for two lines here); the text sits in its middle */}
                  <p className="text-[15px] leading-[1.45] text-soft">
                    {noisyUsed === 0
                      ? W.w(
                          `Switching a noisy ${W.try} back on usually lowers the score: the blink or movement adds signal that has nothing to do with the hand.`,
                          "Including a trial with an artifact usually lowers accuracy: the blink or movement adds variance unrelated to motor imagery.",
                        )
                      : W.w(
                          noisyUsed === 1
                            ? "It contains noise from a blink or movement, which can make the trained model less accurate."
                            : "They contain noise from blinks or movements, which can make the trained model less accurate.",
                          noisyUsed === 1
                            ? "Its artifact (a blink or muscle movement) can bias the decoder and reduce its accuracy."
                            : "Their artifacts (blinks, muscle movement) can bias the decoder and reduce its accuracy.",
                        )}
                  </p>
                </div>
                {noisyUsed > 0 && (
                  <Button size="sm" variant="secondary" onClick={setNoisyAside}>
                    {noisyUsed === 1 ? "Set it aside again" : "Set them aside again"}
                  </Button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {phase === "form" && (
        <StepFooter
          status={
            // iteration 4: a missing wearer code is shown on the field itself (amber, then red), not repeated here
            chosen !== null ? (
              `${W.count(chosen)} take ${estimate(chosen)}${practice ? `, after ${PRACTICE} practice ${W.tries}` : ""}.`
            ) : (
              countError
            )
          }
        >
          {/* iteration 4: with the practice round on, this starts the practice; the recording follows after a pause */}
          <Button onClick={() => chosen !== null && start(chosen)} disabled={!canStart}>
            {practice ? "Start practice round" : "Start recording"} <ArrowIcon />
          </Button>
        </StepFooter>
      )}
      {(phase === "recording" || phase === "countdown") && (
        <StepFooter
          status={
            confirmStop ? (
              // iteration 4: stopping asks first, and says what's kept and what's left
              // in amber, with an icon, so it's clear the screen is about to change
              <span className="flex items-start gap-2 text-warn">
                <AlertIcon className="mt-1 h-4 w-4 shrink-0" />
                <span>
                  {/* where stopping leads: the review of the tries, or back to the settings when there are none */}
                  <span className="font-medium">{trials.length ? `Stop and review the ${W.tries}?` : "Stop and go back to the settings?"}</span>{" "}
                  {trials.length
                    ? `The ${W.count(trials.length)} recorded so far ${trials.length === 1 ? "is" : "are"} kept${leftIfStopped ? `, and you can record the other ${leftIfStopped} later` : ""}.`
                    : "Nothing has been recorded yet."}
                </span>
              </span>
            ) : lost ? (
              "The recording is paused until the headset is back."
            ) : held ? (
              "Paused. Press Space or Resume to carry on."
            ) : rec?.practice ? (
              `A practice ${W.try}: it isn't saved.`
            ) : (
              "Recording. Keep the wearer still."
            )
          }
        >
          {confirmStop ? (
            <>
              <Button
                variant="secondary"
                onClick={() => {
                  setConfirmStop(false);
                  setHeld(false);
                }}
              >
                Keep recording
              </Button>
              <Button onClick={stop}>Stop</Button>
            </>
          ) : (
            <>
              {rec && !rec.practice && !lost && (
                <Button variant="ghost" onClick={skipAhead} title="The prototype only: records the rest of this batch at once">
                  Skip to the end (prototype)
                </Button>
              )}
              <Button variant="secondary" onClick={askStop}>
                Stop recording
              </Button>
              {/* iteration 4: pausing is the main action here, in the bar as well as on the card */}
              <Button onClick={togglePause} disabled={!!lost}>
                {held ? <PlayIcon /> : <PauseIcon className="h-3.5 w-3.5" />} {held ? "Resume" : "Pause"}
              </Button>
            </>
          )}
        </StepFooter>
      )}
      {phase === "ready" && (
        // iteration 4: the break after the practice round; the card asks "Ready to record?"
        <StepFooter status="Practice done. Start the recording when the wearer is ready.">
          <Button variant="secondary" onClick={() => setPhase(trials.length ? "review" : "form")}>
            Back to settings
          </Button>
        </StepFooter>
      )}
      {phase === "review" && (
        <StepFooter
          status={
            enough ? (
              <span className="flex items-center gap-2 text-pulse">
                <CheckIcon /> {used.length} {W.tries} ready for training.
              </span>
            ) : (
              // iteration 4: a warning, since it keeps training locked, saying what's missing
              <span className="flex items-start gap-2 text-warn">
                <AlertIcon className="mt-1 h-4 w-4 shrink-0" />
                <span>
                  {W.w("Can't train the model yet", "Can't train the model yet")}: you need {missing}.
                </span>
              </span>
            )
          }
        >
          {/* the same number as the warning's button, when there aren't enough clean tries yet */}
          {/* iteration 4: after a batch was stopped part-way, this resumes it */}
          <Button variant="secondary" onClick={() => start(leftover || (enough ? 10 : moreNeeded))}>
            {leftover ? `Resume recording (${leftover} left)` : `Record ${enough ? 10 : moreNeeded} more`}
          </Button>
          <Button
            onClick={() => {
              save(trials);
              onNext();
            }}
            disabled={!enough}
          >
            Next: {W.w("Train model", "Train model")} <ArrowIcon />
          </Button>
        </StepFooter>
      )}

      {/* point 9: the wearer's full-screen view; Esc goes back */}
      {/* rendered at the app's root: the screen's entrance animation would otherwise keep it inside the main area */}
      {wearerView &&
        (phase === "recording" || phase === "countdown" || phase === "ready") &&
        createPortal(
          <div className="fixed inset-0 z-[70] flex flex-col items-center justify-center gap-8 bg-carbon text-center" role="dialog" aria-modal="true" aria-label="Cue for the wearer">
            {phase === "countdown" ? (
              <>
                <span className="text-[44px] font-semibold text-bone">{countFor === "practice" ? "Practice round starts in" : "Recording starts in"}</span>
                <span className="font-mono text-[80px] font-semibold leading-none text-pulse">{left}</span>
              </>
            ) : phase === "ready" ? (
              <>
                <span className="text-[44px] font-semibold text-bone">Practice done</span>
                <span className="text-[28px] text-soft">Relax. The recording starts soon.</span>
              </>
            ) : held ? (
              <span className="text-[44px] font-semibold text-bone">Paused</span>
            ) : (
              cueView(true)
            )}
            <button
              type="button"
              autoFocus
              onClick={() => setWearerView(false)}
              className="absolute bottom-6 right-6 rounded-lg border border-raised px-3 py-1.5 text-[15px] text-muted hover:text-bone"
            >
              <kbd className="mr-2 font-mono text-[14px]">Esc</kbd> Back to the operator view
            </button>
          </div>,
          portalTo ?? document.body,
        )}
    </>
  );
}

/** `missing`: a required field still empty; "required" turns amber until it's filled (iteration 4) */
/** iteration 5: a numbered section title inside the Record data form (one card, two sections, in reading order) */
function SectionTitle({ n, id, children }: { n: number; id: string; children: ReactNode }) {
  return (
    <h2 id={id} className="flex items-center gap-2.5 text-[17px] font-semibold text-bone">
      <span className="flex h-6 w-6 items-center justify-center rounded-full border border-divider font-mono text-[13px] font-normal text-muted">{n}</span>
      {children}
    </h2>
  );
}

function Field({
  label,
  hint,
  error,
  id,
  required = false,
  missing = false,
  children,
}: {
  label: string;
  hint?: ReactNode;
  error?: string;
  id: string;
  required?: boolean;
  missing?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-[16px] font-medium text-bone">
        {label}{" "}
        {required &&
          (missing ? (
            <span className="font-normal text-warn">· required to start recording</span>
          ) : (
            <span className="font-normal text-muted">· required</span>
          ))}
      </label>
      {children}
      {/* NAV-08: the error sits right under its field */}
      {error ? <p className="text-[16px] text-bad">{error}</p> : hint && <p className="text-[15px] text-muted">{hint}</p>}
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
      className={className}
      style={{ transform: cue === "RIGHT" ? "scaleX(-1)" : undefined }}
      aria-label={cue === "LEFT" ? "Arrow pointing left: the wearer's left hand" : "Arrow pointing right: the wearer's right hand"}
      role="img"
    >
      <path d="M40 24H9M20 12L8 24l12 12" />
    </svg>
  );
}

function ExpandIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden="true">
      <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
    </svg>
  );
}

const PlayIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5" aria-hidden="true">
    <path d="M7 5l12 7-12 7z" />
  </svg>
);

/** a blink is normal, not a failure: grey and "set aside", with no warning sign (the clarity review, finding 13) */
function TrialRow({ t, label, setAside }: { t: Trial; label: string; setAside: string }) {
  return (
    <li className="proto-in flex items-center gap-3 border-b border-raised px-5 py-2.5 last:border-b-0">
      <span className="w-[68px] shrink-0 font-mono text-[14px] text-muted">
        {label} {t.n}
      </span>
      <span className="w-12 shrink-0 font-mono text-[14px] text-soft">{t.cue}</span>
      {/* iteration 5: short, so the list fits 300px; the lead says noisy tries are set aside, the full reason is in the tooltip */}
      <span title={t.noisy ? `${t.noisy}: ${setAside}` : undefined} className={`ml-auto flex items-center gap-1.5 whitespace-nowrap text-[15px] ${t.noisy ? "text-muted" : "text-pulse"}`}>
        {!t.noisy && <CheckIcon className="h-3.5 w-3.5" />}
        {t.noisy ? `Noisy: ${t.noisy.toLowerCase()}` : "Clean"}
      </span>
    </li>
  );
}

/** a number in the recording summary, on the same type scale as the stat tiles */
function Figure({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-start">
      <span className="text-[40px] font-semibold leading-[1.1] tracking-[-0.02em] text-bone">{value}</span>
      <span className="text-[15px] text-muted">{label}</span>
    </div>
  );
}

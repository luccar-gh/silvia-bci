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
import { AlertIcon, ArrowIcon, Badge, Button, Card, CardHeader, CheckIcon, Dot, MoreDetails, RoleLine, StepFooter, StepHeader, Switch, SIDE_WORK, WORK_SIDE } from "./ui";
import { Marker } from "./notes";
import { Hint, useSignalNames, useWords } from "./words";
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
          <StepHeader n={3} title="Record data" lead="Record tries while the wearer follows cues on the screen." />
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
          // iteration 4: the second sentence on a line of its own
          lead={
            <p className="step-lead max-w-[72ch] text-[17px] leading-[1.5] text-soft">
              {W.w("The wearer follows cues on the screen while Silvia records.", "The wearer follows cues while Silvia records.")}
              <br />
              {W.w("Noisy tries, with a blink or a movement, are set aside.", "Trials are labelled from the cue markers; trials with artifacts are flagged.")}
            </p>
          }
        />
        {/* G-09 */}
        <RoleLine />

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
          // iteration 4: "Before you start" on the left, read first; the recording settings on the right
          <div className={SIDE_WORK}>
            <Card className="flex flex-col">
              <CardHeader title="Before you start" />
              <div className="flex flex-1 flex-col gap-4 p-5">
                <p className="text-[16px] leading-[1.5] text-soft">Read this to the wearer:</p>
                <blockquote className="border-l-2 border-neural pl-4 text-[16px] leading-[1.6] text-bone">
                  “Keep still and look at the screen. When an arrow appears, imagine squeezing that hand, but don&apos;t move it. Relax when it says Rest.”
                </blockquote>
                {/* REC-05 / D7: a reminder, not a confirmation the app pretends to record */}
                <div className="flex flex-col gap-2.5 rounded-lg border border-neural/40 bg-neural/[0.05] px-4 py-3">
                  <p className="text-[15px] leading-[1.5] text-bone">
                    Before recording, get the wearer&apos;s consent and document it according to your study&apos;s ethics protocol.
                  </p>
                  <label className="flex flex-col gap-1.5 text-[15px] text-soft">
                    <span>
                      Consent reference <span className="text-muted">· optional, like a form ID</span>
                    </span>
                    <input
                      value={consentRef}
                      onChange={(e) => setConsentRef(e.target.value)}
                      maxLength={40}
                      autoComplete="off"
                      placeholder="For example: CF-2026-014"
                      className="h-9 w-full rounded-md border border-divider bg-surface px-2.5 text-[15px] text-bone outline-none placeholder:text-dim focus:border-pulse"
                    />
                  </label>
                </div>
                <p className="flex items-center gap-3 text-[15px] leading-[1.45] text-muted">
                  <BigArrow cue="LEFT" className="h-8 w-8 shrink-0" />
                  <span>
                    What they&apos;ll see: their <span className="text-bone">own</span> left hand. You can show it full screen.
                  </span>
                </p>
                <Hint>Each {W.try}: get ready, imagine for {DUR.cue / 1000} seconds, then rest for {String(DUR.rest / 1000).replace(".5", "½")}.</Hint>
              </div>
            </Card>

            <Card className="relative flex flex-col">
              <Marker n={1} />
              <CardHeader title="Recording settings" />
              <div className="flex flex-col gap-5 p-5 short:gap-4">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <Field
                  label="Wearer code"
                  required
                  missing={!code.trim() && !touched}
                  hint={<Hint as="span">A code, not a name, so recordings don&apos;t show who it is.</Hint>}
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
                <Field label="Who can see the recordings" id="access">
                  <select
                    id="access"
                    value={access}
                    onChange={(e) => setAccess(e.target.value as Session["access"])}
                    className="h-12 w-full rounded-lg border border-divider bg-surface px-3 text-[16px] text-bone outline-none focus:border-pulse"
                  >
                    <option value="me">Only me</option>
                    <option value="team">My team</option>
                  </select>
                </Field>
              </div>

              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-[16px] font-medium text-bone">
                  Number of {W.tries} <span className="font-normal text-muted">· in all, about half per hand</span>
                </legend>
                <div className="flex flex-wrap items-stretch gap-2">
                  {PRESETS.map((n) => {
                    const on = !usingCustom && count === n;
                    return (
                      <label
                        key={n}
                        className={`flex cursor-pointer flex-col rounded-lg border px-4 py-2.5 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-pulse ${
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
                        <span className="text-[16px] font-medium text-bone">
                          {W.count(n)}
                          {n === RECOMMENDED_TRIES && <span className="ml-1.5 text-[14px] font-normal text-pulse">recommended</span>}
                        </span>
                        <span className="text-[14px] text-muted">{estimate(n)}</span>
                      </label>
                    );
                  })}
                  {/* REC-04: any number in range */}
                  <label
                    className={`flex cursor-pointer flex-col justify-center gap-1 rounded-lg border px-4 py-2 transition-colors ${usingCustom ? "border-neural bg-neural/[0.08]" : "border-raised hover:border-divider"}`}
                  >
                    <span className="flex items-center gap-2 text-[16px] font-medium text-bone">
                      <input type="radio" name="count" checked={usingCustom} onChange={() => setUsingCustom(true)} className="sr-only" />
                      Custom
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
                        placeholder="25"
                        aria-label={`Custom number of ${W.tries}, ${MIN_TRIES} to ${MAX_TRIES}`}
                        aria-invalid={(usingCustom && !!countError) || undefined}
                        className="h-8 w-[72px] rounded-md border border-divider bg-surface px-2 font-mono text-[15px] text-bone outline-none placeholder:text-dim focus:border-pulse"
                      />
                    </span>
                    <span className="text-[14px] text-muted">{usingCustom && customOk ? estimate(customN) : `${MIN_TRIES} to ${MAX_TRIES}`}</span>
                  </label>
                </div>
                {usingCustom && countError && <p className="text-[16px] text-bad">{countError}</p>}
                {/* REC-06: the minimum, next to the choice, and a warning below it */}
                <p className="text-[16px] leading-[1.5] text-soft">
                  Training needs at least <span className="font-medium text-bone">{MIN_CLEAN} clean {W.tries}</span> ({MIN_PER_HAND} per hand). A few are usually set aside
                  for blinks, so record at least {RECOMMENDED_TRIES}.
                </p>
                {chosen !== null && chosen < 16 && (
                  <p role="status" className="flex items-start gap-2 rounded-lg border border-warn/40 bg-warn/[0.07] px-3 py-2 text-[16px] leading-[1.5] text-soft">
                    <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-warn" />
                    {W.count(chosen)} are probably too few to train on. You can record more afterwards, but {RECOMMENDED_TRIES} saves a second round.
                  </p>
                )}
              </fieldset>

              {/* REC-02 */}
              <div className="flex items-center justify-between gap-4 rounded-lg border border-raised px-4 py-3">
                <span className="flex flex-col">
                  <span className="text-[16px] text-bone">Start with a practice round</span>
                  {/* iteration 4: what happens, in order */}
                  <span className="text-[15px] text-muted">
                    First {PRACTICE} practice {W.tries}, after a countdown. They aren&apos;t saved. Then you start the recording when the wearer is ready.
                  </span>
                </span>
                <Switch on={practice} label="Start with a practice round" onClick={() => setPractice((p) => !p)} />
              </div>

              </div>
            </Card>
          </div>
        )}

        {(phase === "recording" || phase === "countdown" || phase === "ready") && (
          <div className={WORK_SIDE}>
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
              <div className="relative flex h-[300px] flex-col items-center justify-center gap-4 text-center short:h-[240px]" aria-live="polite">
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
              {/* REC-07: whose hand; REC-03: how to pause, visible while the tries run */}
              {/* two fixed lines: the current cue (or none yet), then how it works and how to pause */}
              <div className="flex h-[64px] shrink-0 flex-col justify-center gap-0.5 border-t border-raised px-5 text-[15px] text-muted">
                <span className="truncate">
                  {cue && rec?.phase !== "ready" && phase === "recording" ? (
                    <>
                      Cue: the <span className="text-bone">wearer&apos;s {hand(cue)} hand</span>.
                    </>
                  ) : (
                    "No cue right now."
                  )}
                </span>
                <span className="truncate">
                  A simulated wearer follows the cues; you watch. Press{" "}
                  <kbd className="rounded border border-divider px-1 font-mono text-[13px] text-soft">Space</kbd> or Pause to pause.
                </span>
              </div>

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
          <div className={WORK_SIDE}>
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
              {/* REC-09: what switching a noisy try back on does (iteration 4: until one is on; then the warning under the list says it) */}
              {noisyCount > 0 && noisyUsed === 0 && (
                <p className="flex items-start gap-2 border-b border-raised bg-void/30 px-5 py-2.5 text-[16px] leading-[1.5] text-soft">
                  <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
                  <span>
                    Switching a noisy {W.try} back on usually lowers the score: the blink or movement adds signal that has nothing to do with the hand.
                  </span>
                </p>
              )}
              {/* as tall as the summary card next to it; the tries scroll inside */}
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
                          <AlertIcon className="h-3.5 w-3.5" /> {W.w(`Noisy try (${t.noisy.toLowerCase()})`, `Artifact: ${t.noisy.toLowerCase()}`)}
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
              <div className="flex flex-col gap-5 p-5">
                <div className="grid grid-cols-3 gap-3">
                  <Figure value={trials.length} label="recorded" />
                  <Figure value={trials.length - noisyCount} label="clean" />
                  <Figure value={trials.length - used.length} label="set aside" />
                </div>
                <p className="flex flex-wrap items-center gap-2 text-[16px] text-soft">
                  For training: <Badge tone="blue">{usedPer.LEFT} LEFT</Badge>
                  <Badge tone="blue">{usedPer.RIGHT} RIGHT</Badge>
                  {noisyUsed > 0 && <span className="text-muted">({noisyUsed} noisy switched on)</span>}
                </p>
                {enough ? (
                  <Hint className="text-[15px] leading-[1.5] text-muted">
                    A {W.try} is set aside when the signal jumps, usually from a blink or a movement. You can add one back with its switch.
                  </Hint>
                ) : (
                  // REC-06 / point 12: under the minimum
                  <div role="alert" className="flex flex-col items-start gap-3 rounded-lg border border-warn/40 bg-warn/[0.07] p-4">
                    <p className="flex items-start gap-2 text-[16px] font-medium leading-[1.5] text-bone">
                      <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-warn" /> Training needs at least {MIN_PER_HAND} clean {W.tries} of each hand.
                    </p>
                    {/* iteration 4: what there is, and what's still missing */}
                    <p className="text-[15px] leading-[1.5] text-soft">
                      You have {cleanPer.LEFT} clean LEFT and {cleanPer.RIGHT} clean RIGHT, so you need {missing}.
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
                    "Silvia looks for jumps in the signal during each cue, which a blink or a muscle movement causes. Those tries are set aside by default.",
                    "A trial is excluded when a channel exceeds ±100 µV or muscle (EMG) power is high during the cue.",
                  )}
                </MoreDetails>
              </div>
            </Card>

            {/* iteration 4: a noisy try switched back on, explained in plain words, with the way back */}
            {noisyUsed > 0 && (
              <div role="status" className="flex items-start gap-4 rounded-xl border border-warn/40 bg-warn/[0.07] px-5 py-4 xl:col-span-2">
                <AlertIcon className="mt-1 h-5 w-5 shrink-0 text-warn" />
                <div className="flex flex-1 flex-col gap-1.5">
                  <p className="text-[17px] font-medium leading-[1.4] text-bone">
                    {noisyUsed === 1 ? `1 noisy ${W.try} will be used for training` : `${noisyUsed} noisy ${W.tries} will be used for training`}
                  </p>
                  <p className="max-w-[78ch] text-[16px] leading-[1.55] text-soft">
                    {W.w(
                      noisyUsed === 1
                        ? "It contains noise from a blink or movement, which can make the trained profile less accurate."
                        : "They contain noise from blinks or movements, which can make the trained profile less accurate.",
                      noisyUsed === 1
                        ? "Its artifact (a blink or muscle movement) can bias the decoder and reduce its accuracy."
                        : "Their artifacts (blinks, muscle movement) can bias the decoder and reduce its accuracy.",
                    )}
                  </p>
                </div>
                <Button size="sm" variant="secondary" onClick={setNoisyAside}>
                  {noisyUsed === 1 ? "Set it aside again" : "Set them aside again"}
                </Button>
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
                  {W.w("Can't train the profile yet", "Can't train the model yet")}: you need {missing}.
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
            Next: {W.w("Train profile", "Train model")} <ArrowIcon />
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
      <span className="w-[72px] font-mono text-[14px] text-muted">
        {label} {t.n}
      </span>
      <span className="w-14 font-mono text-[14px] text-soft">{t.cue}</span>
      <span className={`ml-auto flex items-center gap-1.5 text-[15px] ${t.noisy ? "text-muted" : "text-pulse"}`}>
        {!t.noisy && <CheckIcon className="h-3.5 w-3.5" />}
        {t.noisy ? `Noisy (${t.noisy.toLowerCase()}) · ${setAside}` : "Clean"}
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

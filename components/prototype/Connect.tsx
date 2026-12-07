"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { EegCanvas } from "@/components/product/EegCanvas";
import { DEVICES, LATER_DEVICES, level, type Fault, type Headset, type Level, type Signal } from "./model";
import { AlertIcon, ArrowIcon, Badge, Button, Card, CardHeader, CheckIcon, Dot, MoreDetails, RequiredTag, SIDE_WORK, Spinner, StepFooter, StepHeader, requiredLook } from "./ui";
import { Head3D, HeadsetThumb } from "./Head3D";
import { HeadDrawing, MiniWave } from "./Drawings";
import { GUIDES } from "./guides";
import { Marker } from "./notes";
import { Hint, PLACE, Sensor, useSignalNames, useWords } from "./words";

/**
 * Step 2 · CONNECT HEADSET (story map v2, ITERATION_3_DECISIONS.md points 4, 7, 8 and 12)
 * - Choose my headset (here only: Set up doesn't ask) and get it ready.
 * - [Silvia] Search for it, and say what to do if it isn't found.
 * - Fit it: where it sits, the sensors' places, and what a good signal looks like.
 * - See each sensor's contact and the live signal so I can fix a bad one.
 * Scripted for testing: the last sensor always starts with poor contact. "Not found" after
 * 10 seconds shows when the facilitator arms it (iteration 4: no headset in the list fails, HS-01).
 */

type Phase = "prepare" | "search" | "found" | "notfound" | "bluetooth" | "connecting" | "connected" | "request";
type Shown = Level | "checking";
/** point 7: search for 10 seconds before saying it wasn't found */
const SEARCH_MS = 10_000;

const LEVEL: Record<Shown, { word: string; bar: string; text: string; tone: "blue" | "warn" | "bad" | "muted" }> = {
  good: { word: "Good", bar: "bg-pulse", text: "text-pulse", tone: "blue" },
  fair: { word: "Fair", bar: "bg-warn", text: "text-warn", tone: "warn" },
  poor: { word: "Poor", bar: "bg-bad", text: "text-bad", tone: "bad" },
  checking: { word: "Checking…", bar: "bg-divider", text: "text-muted", tone: "muted" },
};

/** SIG-01: what you'd do about a loose sensor in real life, by headset */
const advice = (d: Headset, s: string) =>
  d.id === "openbci"
    ? "Twist the sensor clockwise until it touches the scalp through the hair."
    : d.id === "sim"
      ? `Re-seat the sensor (${(PLACE[s] ?? s).toLowerCase()}) and add a little gel so it touches the scalp.`
      : `Move the sensor so it touches the skin: ${(PLACE[s] ?? s).toLowerCase()}.`;

export function Connect({
  headset,
  signal,
  battery,
  onBattery,
  onHeadset,
  onSignal,
  faults,
  onFault,
  requested,
  onRequestHeadset,
  onNext,
}: {
  headset: Headset | null;
  signal: Signal;
  battery: number | null;
  onBattery: (b: number | null) => void;
  onHeadset: (h: Headset | null) => void;
  onSignal: (s: Signal) => void;
  /** point 12: errors armed in the facilitator view */
  faults: Fault[];
  onFault: (f: Fault) => void;
  /** headsets asked for that aren't listed (point 1 of the second round) */
  requested: string[];
  onRequestHeadset: (r: HeadsetRequest) => void;
  onNext: () => void;
}) {
  const W = useWords();
  const names = useSignalNames(headset?.sensors ?? []);
  const [pick, setPick] = useState(headset?.id ?? "sim");
  const [phase, setPhase] = useState<Phase>(headset ? "connected" : "prepare");
  const [elapsed, setElapsed] = useState(0);
  const [pairing, setPairing] = useState("");
  const [quality, setQuality] = useState<number[]>(() =>
    headset ? headset.sensors.map((_, i) => (signal === "issue" && i === headset.sensors.length - 1 ? 0.32 : 0.92)) : [],
  );
  const [rechecking, setRechecking] = useState(false);
  const [batteryOk, setBatteryOk] = useState(false);
  const device = DEVICES.find((d) => d.id === pick) ?? DEVICES[0];
  const guide = GUIDES[device.id];

  const timers = useRef<number[]>([]);
  const later = (ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms));
  };
  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  // the search clock: found after a moment, or "Not found?" after 10 seconds
  useEffect(() => {
    if (phase !== "search") return;
    const t0 = performance.now();
    const id = window.setInterval(() => setElapsed(performance.now() - t0), 200);
    return () => window.clearInterval(id);
  }, [phase]);

  const issueAt = headset && signal === "issue" ? headset.sensors.length - 1 : null;

  // the first sensor check was interrupted (the screen was left mid-check): run it again
  useEffect(() => {
    if (!headset || signal !== "checking") return;
    const id = window.setTimeout(() => {
      const last = headset.sensors.length - 1;
      setQuality(headset.sensors.map((_, i) => (i === last ? 0.32 : 0.88 + Math.random() * 0.09)));
      onSignal("issue");
    }, 1300);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the screen opens mid-check
  }, []);

  // live contact quality: small drifts every second, the loose sensor stays poor
  useEffect(() => {
    if (!headset) return;
    const id = window.setInterval(() => {
      setQuality((q) =>
        q.map((v, i) => (i === issueAt ? 0.26 + Math.random() * 0.1 : Math.min(0.98, Math.max(0.84, v + (Math.random() - 0.5) * 0.04)))),
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, [headset, issueAt]);

  const search = () => {
    clearTimers();
    setElapsed(0);
    setPhase("search");
    if (faults.includes("bluetooth")) {
      later(1800, () => {
        onFault("bluetooth");
        setPhase("bluetooth");
      });
      return;
    }
    if (faults.includes("notfound")) {
      onFault("notfound");
      later(SEARCH_MS, () => setPhase("notfound"));
    } else later(device.id === "sim" ? 900 : 1800, () => setPhase("found"));
  };

  const connect = (d: Headset) => {
    clearTimers();
    setPick(d.id);
    setRechecking(false);
    setQuality([]);
    setBatteryOk(false);
    setPhase("connecting");
    setPairing("Pairing…");
    later(1400, () => {
      setPairing("Checking sensors…");
      later(900, () => {
        setPhase("connected");
        setPairing("");
        onHeadset(d);
        onSignal("checking");
        if (faults.includes("battery")) {
          onFault("battery");
          onBattery(10);
        }
        // the first check finds one loose sensor
        later(1300, () => {
          const last = d.sensors.length - 1;
          setQuality(d.sensors.map((_, i) => (i === last ? 0.32 : 0.88 + Math.random() * 0.09)));
          onSignal("issue");
        });
      });
    });
  };

  const change = () => {
    clearTimers();
    setRechecking(false);
    setQuality([]);
    setPhase("prepare");
    onHeadset(null);
  };

  const adjusted = () => {
    setRechecking(true);
    later(1500, () => {
      setRechecking(false);
      setQuality((q) => q.map((v, i) => (i === q.length - 1 ? 0.91 : v)));
      onSignal("good");
    });
  };

  const choosing = phase !== "connected" && !headset;
  const busy = phase === "search" || phase === "connecting";
  const shown: Shown[] = headset ? headset.sensors.map((_, i) => (quality[i] === undefined ? "checking" : level(quality[i]))) : [];
  const lowBattery = battery !== null && battery <= 15 && !batteryOk;

  const footer: Record<Signal, ReactNode> = {
    none: "Choose a headset, get it ready, then search for it.",
    checking: "Checking every sensor…",
    issue: "One sensor needs adjusting before you record.",
    good: (
      <span className="flex items-center gap-2 text-pulse">
        <CheckIcon /> Ready: every sensor has good contact.
      </span>
    ),
  };

  return (
    <>
      <div className="flex flex-1 flex-col gap-7 short:gap-5">
        <StepHeader
          n={2}
          title="Connect your headset"
          lead={W.w(
            "Choose a headset and get it ready. Silvia finds it and checks that every sensor touches the skin.",
            "Choose the device. Silvia discovers it and checks each sensor's contact before you record.",
          )}
        />

        {/* iteration 5: choosing → two columns (the list, then get it ready); connected → one card, full width */}
        <div className={phase === "connected" && headset ? "flex flex-1 flex-col gap-3" : SIDE_WORK}>
          {/* left: choose a headset */}
          {choosing && (
            <Card className="relative flex flex-col">
              <Marker n={1} />
              <CardHeader title="Choose your headset" />
              {/* point 7 (second round): real products, and what's available now vs later */}
              <span className="px-5 pb-1 pt-3 font-mono text-[13px] uppercase tracking-[0.12em] text-muted">Available now</span>
              <ul className="flex flex-col" role="radiogroup" aria-label="Headset">
                {DEVICES.map((d) => {
                  const on = d.id === pick;
                  return (
                    <li key={d.id}>
                      <label
                        className={`flex items-center gap-3 px-5 py-2.5 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-pulse ${
                          on ? "bg-neural/[0.08]" : "hover:bg-raised/30"
                        } ${busy ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
                      >
                        <input
                          type="radio"
                          name="headset"
                          checked={on}
                          disabled={busy}
                          onChange={() => {
                            setPick(d.id);
                            setPhase("prepare");
                          }}
                          className="sr-only"
                        />
                        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${on ? "border-neural/60 text-pulse" : "border-raised text-muted"}`}>
                          <HeadsetThumb id={d.id} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[16px] font-medium text-bone">{d.name}</span>
                          <span className="block truncate text-[13px] text-muted">
                            {d.id === "sim" ? "No hardware needed" : d.brand} · {d.count} sensors
                          </span>
                          {d.id === "sim" && (
                            <Badge tone="blue" className="mt-1">
                              Recommended for this demo
                            </Badge>
                          )}
                        </span>
                        <span
                          aria-hidden="true"
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${on ? "border-neural bg-neural text-white" : "border-divider"}`}
                        >
                          {on && <CheckIcon className="h-3 w-3" />}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
              {/* HS-01 / D3: visible, but greyed out and not clickable, so nobody picks one that would fail (iteration 5: the tiles with their drawings are back) */}
              <div className="mt-1 flex items-center gap-3 border-t border-raised px-5 pb-1 pt-3">
                <span className="font-mono text-[13px] uppercase tracking-[0.12em] text-muted">Coming later</span>
                <span className="text-[13px] text-muted">· can&apos;t be chosen yet</span>
              </div>
              <ul className="grid grid-cols-2 gap-2 px-5 pb-3" aria-label="Headsets coming later, not available yet">
                {LATER_DEVICES.map((d) => (
                  <li
                    key={d.id}
                    title={`${d.name} · ${d.brand} · ${d.count} sensors · ${d.link}. Not supported yet.`}
                    className="flex cursor-not-allowed select-none items-center gap-2 rounded-lg border border-dashed border-raised px-2 py-1.5 opacity-60"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-raised text-dim">
                      <HeadsetThumb id={d.id} className="h-5 w-5" />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col leading-[1.45]">
                      <span className="truncate text-[13px] text-muted">{d.short}</span>
                      <span className="truncate text-[13px] text-dim">{d.brand}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <div className="relative mt-auto flex flex-col gap-1.5 border-t border-raised px-5 py-3 text-[14px] leading-[1.45] text-muted">
                <Marker n={9} className="-left-3 top-1" />
                <span>
                  Don&apos;t see yours?{" "}
                  <button type="button" onClick={() => setPhase("request")} disabled={busy} className="text-pulse hover:underline disabled:text-dim">
                    Ask for it
                  </button>
                </span>
                {requested.length > 0 && (
                  <span className="flex items-center gap-1.5 text-safety">
                    <CheckIcon className="h-3.5 w-3.5" /> You asked for {requested.join(", ")}.
                  </span>
                )}
              </div>
            </Card>
          )}

          {/* right: get it ready → search → connect → contact and live signal */}
          {phase === "connected" && headset ? (
            <>
            <Card className="flex flex-1 flex-col">
              <CardHeader
                title={headset.name}
                sub={`${headset.count} sensors · ${headset.rate}`}
                right={
                  <Button size="sm" variant="ghost" onClick={change}>
                    Change headset
                  </Button>
                }
              />

              <div
                className={`grid items-center gap-8 px-5 py-3 ${headset.count > 4 ? "grid-cols-[180px_1fr] tall:grid-cols-[210px_1fr]" : "grid-cols-[190px_1fr] tall:grid-cols-[230px_1fr]"} short:grid-cols-[170px_1fr] short:py-2`}
              >
                {/* iteration 5: the numbered 2D head instead of the 3D one; each dot's colour is its contact,
                    and its number matches the row in the contact list beside it */}
                <HeadDrawing device={headset} contact={shown} focus={issueAt} legend={false} numbered className="w-full" />
                <div className="relative flex flex-col gap-3">
                  <Marker n={4} className="-left-[30px] -top-0.5" />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[16px] font-medium text-bone">
                      Sensor contact <span className="font-normal text-muted">· % touching the skin</span>
                    </span>
                    <span className="flex items-center gap-3 font-mono text-[13px] text-muted">
                      {(["good", "fair", "poor"] as const).map((l) => (
                        <span key={l} className="flex items-center gap-1.5">
                          <Dot tone={LEVEL[l].tone} /> {LEVEL[l].word}
                        </span>
                      ))}
                    </span>
                  </div>
                  <ul className={headset.count > 4 ? "grid grid-cols-2 gap-x-5 gap-y-1.5" : "flex flex-col gap-2.5"}>
                    {headset.sensors.map((s, i) => {
                      const l = LEVEL[shown[i]];
                      const pct = quality[i] === undefined ? null : Math.round(quality[i] * 100);
                      // the re-check after "I adjusted it" shows on the sensor itself, not only on the button
                      const checking = rechecking && i === issueAt;
                      const wide = headset.count <= 4;
                      const bar = wide || W.tech;
                      return (
                        <li
                          key={s}
                          className={`grid items-center gap-3 ${wide ? (W.tech ? "grid-cols-[20px_44px_1fr_92px]" : "grid-cols-[20px_156px_1fr_92px]") : W.tech ? "grid-cols-[20px_40px_1fr_74px]" : "grid-cols-[20px_1fr_58px]"}`}
                        >
                          {/* the same number as the sensor's dot on the head */}
                          <span
                            aria-hidden="true"
                            className={`flex h-5 w-5 items-center justify-center rounded-full font-mono text-[12px] font-semibold ${
                              shown[i] === "poor" ? "bg-bad text-white" : shown[i] === "fair" ? "bg-warn text-carbon" : shown[i] === "checking" ? "bg-divider text-white" : "bg-neural text-white"
                            }`}
                          >
                            {i + 1}
                          </span>
                          <Sensor code={s} className={`truncate text-[14px] text-soft ${W.tech ? "font-mono text-[13px]" : ""}`} />
                          {bar && (
                            <span className="h-2 overflow-hidden rounded-full bg-raised">
                              <span
                                className={`block h-full rounded-full transition-[width,background-color] duration-700 ${l.bar} ${pct === null || checking ? "animate-pulse" : ""}`}
                                style={{ width: `${pct ?? 40}%` }}
                              />
                            </span>
                          )}
                          <span className={`flex items-center justify-end gap-1.5 text-[14px] ${checking ? "text-muted" : l.text}`}>
                            {checking ? "Checking…" : bar ? l.word : <Dot tone={l.tone} />}
                            {pct !== null && !checking && <span className="font-mono text-[13px] text-dim">{pct}%</span>}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>

              {/* what Silvia found, and what to do about it */}
              <div className="relative px-5 pb-4 short:pb-3">
                <Marker n={5} className="left-2 -top-3" />
                {lowBattery ? (
                  // point 12: low battery, after connecting
                  <div role="alert" className="flex items-center gap-4 rounded-lg border border-warn/40 bg-warn/[0.07] px-4 py-3">
                    <BatteryIcon />
                    <p className="min-w-0 flex-1 text-[16px] leading-[1.45] text-bone">Battery at 10%: about 15 minutes left. Charge it before a long recording.
                      {headset.id === "sim" && <span className="text-muted"> A simulated warning: this is what a real headset would report.</span>}
                    </p>
                    <Button size="sm" onClick={() => setBatteryOk(true)}>
                      Continue
                    </Button>
                  </div>
                ) : signal === "checking" ? (
                  <p className="flex items-center gap-2.5 rounded-lg border border-raised p-4 text-[15px] text-muted" role="status">
                    <Spinner /> Checking every sensor…
                  </p>
                ) : signal === "issue" && issueAt !== null ? (
                  <div role="alert" className="flex items-center gap-4 rounded-lg border border-warn/40 bg-warn/[0.07] px-4 py-3">
                    <AlertIcon className="h-5 w-5 shrink-0 text-warn" />
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <p className="text-[16px] font-medium text-bone">
                        {rechecking ? (
                          "Checking it again…"
                        ) : (
                          <>
                            <Sensor code={headset.sensors[issueAt]} />: poor contact
                          </>
                        )}
                      </p>
                      {/* SIG-01: what you'd do in real life, and what to click here */}
                      {!rechecking && (
                        <>
                          <p className="text-[15px] text-soft">
                            {/* iteration 5: lower case after the colon, like "Here:" below */}
                            <span className="font-medium text-bone">In real life:</span> {lowerFirst(advice(headset, headset.sensors[issueAt]))}
                          </p>
                          <p className="text-[15px] text-soft">
                            <span className="font-medium text-bone">Here:</span> click &ldquo;I adjusted it&rdquo; to simulate the fix.
                          </p>
                        </>
                      )}
                    </div>
                    <Button size="sm" onClick={adjusted} loading={rechecking}>
                      {rechecking ? "Checking" : "I adjusted it"}
                    </Button>
                  </div>
                ) : signal === "good" ? (
                  <p className="flex items-center gap-2.5 rounded-lg border border-neural/40 bg-neural/[0.08] p-4 text-[16px] text-bone" role="status">
                    <CheckIcon className="h-5 w-5 text-pulse" />
                    All {headset.count} sensors have good contact. You&apos;re ready to record.
                  </p>
                ) : null}
              </div>

              <div className="relative flex flex-1 flex-col gap-1.5 border-t border-raised px-5 py-4 short:py-3">
                <Marker n={6} className="-left-3 top-2" />
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="text-[15px] font-medium text-bone">Live signal</span>
                  {/* iteration 5: what good and noisy look like, in one line with two tiny pictures, instead of two example cards */}
                  <span className="inline-flex items-center gap-1.5 text-[13px] text-muted">
                    <Hint as="span" className="inline-flex items-center gap-1.5">
                      <MiniWave /> <span className="text-pulse">Good:</span> small, even waves <span className="mx-1 text-dim">·</span>
                      <MiniWave noisy /> <span className="text-warn">Noisy:</span> big jumps or flat lines <span className="mx-1 text-dim">·</span>
                    </Hint>
                    last 4 s
                  </span>
                </div>
                <div className={`relative flex-1 rounded-lg border border-raised bg-void/50 p-2 ${headset.count > 4 ? "min-h-[138px] short:min-h-[116px]" : "min-h-[112px] short:min-h-[96px]"}`}>
                  {/* iteration 5: the graph grows with the room left; it sits on top of its box, so its own size never makes
                      the screen taller (which made the screen-fit shrink it again and again) */}
                  <div className="absolute inset-2">
                    <EegCanvas labels={headset.sensors} names={names} noisy={issueAt === null ? undefined : [issueAt]} artifact={W.w("BLINK", "ARTIFACT")} />
                  </div>
                </div>
              </div>
            </Card>
            <FitTips device={headset} />
            </>
          ) : (
            <Card className="relative flex flex-col">
              <Marker n={2} />
              {phase === "request" && <RequestHeadset onBack={() => setPhase("prepare")} onSend={onRequestHeadset} />}

              {phase === "prepare" && (
                <>
                  <CardHeader title={`Get the ${device.name} ready`} sub={guide.link} />
                  <div className="grid flex-1 grid-cols-[minmax(0,1fr)_220px] gap-6 px-5 py-4 short:grid-cols-[minmax(0,1fr)_180px] short:py-3">
                    <ol className="flex flex-col gap-3.5">
                      {guide.warn && (
                        <li className="flex gap-3 rounded-lg border border-warn/40 bg-warn/[0.07] px-3 py-2 text-[15px] leading-[1.45] text-soft" role="note">
                          <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-warn" />
                          {guide.warn}
                        </li>
                      )}
                      {guide.prepare.map((s, i) => (
                        <li key={s} className="flex gap-3 text-[16px] leading-[1.45] text-soft">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-divider font-mono text-[13px] text-muted">{i + 1}</span>
                          {s}
                        </li>
                      ))}
                    </ol>
                    <Head3D key={device.id} device={device} className="aspect-square w-full" label={`${device.name}, shown on a head`} />
                  </div>
                  <div className="relative flex items-center gap-4 border-t border-raised px-5 py-4 short:py-3">
                    <Marker n={3} className="-left-3 -top-3" />
                    <Button onClick={search}>Search for headsets</Button>
                    <Hint as="span" className="text-[15px] text-muted">
                      {device.id === "sim" ? "The simulated headset is found at once." : "Silvia looks for up to 10 seconds."}
                    </Hint>
                  </div>
                </>
              )}

              {(phase === "search" || phase === "found" || phase === "connecting") && (
                <>
                  <CardHeader
                    title={phase === "search" ? "Searching for headsets…" : "Headsets found"}
                    right={phase === "search" && <span className="font-mono text-[13px] text-muted">{Math.min(10, Math.floor(elapsed / 1000))} of 10 s</span>}
                  />
                  {phase === "search" ? (
                    <div className="flex flex-col gap-4 px-5 py-5">
                      <span className="h-1.5 overflow-hidden rounded-full bg-raised">
                        <span className="block h-full rounded-full bg-pulse transition-[width] duration-200" style={{ width: `${Math.min(100, (elapsed / SEARCH_MS) * 100)}%` }} />
                      </span>
                      <p className="flex items-center gap-2.5 text-[15px] text-muted" aria-live="polite">
                        <Spinner className="h-4 w-4" /> Looking for the {device.name} over{" "}
                        {device.id === "openbci" ? "its USB receiver" : device.id === "emotiv" ? "the USB receiver and Bluetooth" : device.id === "sim" ? "Silvia" : "Bluetooth"}…
                      </p>
                      {[0, 1].map((i) => (
                        <span key={i} className="flex items-center gap-3">
                          <span className="h-9 w-9 animate-pulse rounded-lg bg-raised" />
                          <span className="flex flex-1 flex-col gap-2">
                            <span className="h-3 w-40 animate-pulse rounded bg-raised" />
                            <span className="h-2.5 w-56 animate-pulse rounded bg-raised/70" />
                          </span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3 px-5 py-4">
                      <div className="flex items-center gap-3 rounded-lg border border-neural/40 bg-neural/[0.06] px-4 py-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-neural/60 text-pulse">
                          <HeadsetThumb id={device.id} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[16px] font-medium text-bone">{device.name}</span>
                          <span className="block font-mono text-[13px] text-muted">
                            {device.id === "sim" ? "SIM-0001" : `${device.name.split(" ")[0]}-4F21`} · {device.count} sensors
                          </span>
                        </span>
                        {phase === "connecting" ? (
                          <Button size="sm" variant="secondary" loading>
                            Connecting
                          </Button>
                        ) : (
                          <Button size="sm" onClick={() => connect(device)}>
                            Connect
                          </Button>
                        )}
                      </div>
                      {phase === "connecting" && (
                        <p className="flex items-center gap-2 text-[15px] text-pulse" aria-live="polite">
                          <Spinner className="h-3.5 w-3.5" /> {pairing}
                        </p>
                      )}
                    </div>
                  )}
                </>
              )}

              {(phase === "notfound" || phase === "bluetooth") && (
                <>
                  <CardHeader
                    title={phase === "notfound" ? "No headset found" : "Searching for headsets"}
                    right={phase === "notfound" && <span className="font-mono text-[13px] text-muted">10 of 10 s</span>}
                  />
                  <div className="px-5 py-5">
                    <div role="alert" className="flex flex-col gap-3 rounded-lg border border-bad/40 bg-bad/[0.07] p-4">
                      <p className="flex items-start gap-2 text-[16px] font-medium leading-[1.45] text-bone">
                        <AlertIcon className="mt-0.5 h-4 w-4 text-bad" />
                        {phase === "bluetooth"
                          ? "Bluetooth is off. Turn it on to find your headset."
                          : device.id === "sim"
                            ? "The headset wasn't found."
                            : "Not found? Check it's on and charged, Bluetooth is on, and the USB receiver is plugged in."}
                      </p>
                      {phase === "notfound" && <p className="pl-6 text-[15px] leading-[1.45] text-soft">{guide.notFound}</p>}
                      <div className="flex flex-wrap gap-2 pl-6">
                        <Button size="sm" variant="secondary" onClick={search}>
                          Search again
                        </Button>
                        {device.id !== "sim" && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setPick("sim");
                              setPhase("prepare");
                            }}
                          >
                            Use the simulated headset
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </Card>
          )}
        </div>
      </div>

      <StepFooter
        status={
          signal !== "none" || phase === "prepare"
            ? footer[signal]
            : phase === "found"
              ? "Found it. Press Connect."
              : phase === "search" || phase === "connecting"
                ? "Searching and connecting take a few seconds."
                : phase === "request"
                  ? "Ask for a headset that isn't in the list."
                  : "No headset found yet."
        }
      >
        {signal === "issue" && (
          <Button variant="ghost" onClick={onNext}>
            Continue anyway
          </Button>
        )}
        <Button onClick={onNext} disabled={signal !== "good"} className="relative">
          <Marker n={7} className="-right-3 -top-3" />
          Next: Record data <ArrowIcon />
        </Button>
      </StepFooter>
    </>
  );
}

/** "Re-seat the sensor…" → "re-seat the sensor…", after a label and a colon */
const lowerFirst = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

export type HeadsetRequest = { name: string; maker: string; link: string; lsl: boolean };

const LINKS = ["Bluetooth", "USB receiver", "Cable", "Wi-Fi", "I don't know"];

/**
 * A headset that isn't listed: developers and labs ask for it here. Only the request is
 * counted (how it connects, whether it streams over LSL), never who asked.
 */
function RequestHeadset({ onBack, onSend }: { onBack: () => void; onSend: (r: HeadsetRequest) => void }) {
  const [name, setName] = useState("");
  const [maker, setMaker] = useState("");
  const [link, setLink] = useState(LINKS[0]);
  const [lsl, setLsl] = useState(false);
  const [touched, setTouched] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const error = name.trim() ? "" : "Write the headset's name.";
  const field = "h-10 w-full rounded-lg border border-divider bg-surface px-3 text-[16px] text-bone outline-none focus:border-pulse";
  if (sent)
    return (
      <>
        <CardHeader title="Ask for a headset" />
        <div className="flex flex-1 flex-col items-start gap-4 px-5 py-5">
          <p className="flex items-center gap-2 text-[16px] font-medium text-bone">
            <CheckIcon className="h-5 w-5 text-pulse" /> Thanks, noted: {sent}.
          </p>
          <p className="max-w-[56ch] text-[16px] leading-[1.45] text-soft">
            Requests decide which headsets come next. Until then, the simulated headset lets you try every step.
          </p>
          <Button variant="secondary" onClick={onBack}>
            Back to the headsets
          </Button>
        </div>
      </>
    );
  return (
    <form
      className="flex flex-1 flex-col"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setTouched(true);
        if (error) return;
        onSend({ name: name.trim(), maker: maker.trim(), link, lsl });
        setSent(name.trim());
      }}
    >
      <CardHeader title="Ask for a headset" sub="For a headset that isn't in the list yet" />
      <div className="grid flex-1 grid-cols-2 content-start gap-x-5 gap-y-4 px-5 py-4 short:gap-y-3 short:py-3">
        <label className="flex flex-col gap-1.5 text-[16px] text-bone">
          <span>
            Headset <RequiredTag empty={!!error && !touched} what="to send" />
          </span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => setTouched(true)}
            maxLength={60}
            placeholder="For example: Neurosity Crown"
            aria-invalid={(touched && !!error) || undefined}
            aria-required="true"
            className={`${field.replace("border-divider bg-surface ", "")} ${requiredLook(!!error, touched)} placeholder:text-dim`}
          />
          {touched && error && <span className="text-[14px] text-bad">{error}</span>}
        </label>
        <label className="flex flex-col gap-1.5 text-[16px] text-bone">
          Maker <span className="sr-only">(optional)</span>
          <input value={maker} onChange={(e) => setMaker(e.target.value)} maxLength={60} placeholder="Optional" className={`${field} placeholder:text-dim`} />
        </label>
        <label className="flex flex-col gap-1.5 text-[16px] text-bone">
          How it connects to a computer
          <select value={link} onChange={(e) => setLink(e.target.value)} className={field}>
            {LINKS.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </label>
        <label className="flex cursor-pointer items-start gap-3 self-end rounded-lg border border-raised p-3 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-pulse">
          <input type="checkbox" checked={lsl} onChange={(e) => setLsl(e.target.checked)} className="sr-only" />
          <span
            aria-hidden="true"
            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${lsl ? "border-neural bg-neural text-white" : "border-divider"}`}
          >
            {lsl && <CheckIcon className="h-3.5 w-3.5" />}
          </span>
          <span className="flex flex-col text-[15px] leading-[1.45]">
            <span className="text-bone">For developers: it streams over LSL</span>
            <span className="text-muted">Lab Streaming Layer. These are the quickest to add.</span>
          </span>
        </label>
      </div>
      <div className="flex items-center gap-4 border-t border-raised px-5 py-4 short:py-3">
        <Button type="submit">Send request</Button>
        <Button variant="ghost" onClick={onBack}>
          Cancel
        </Button>
        <span className="ml-auto text-[14px] text-muted">No personal data: only the request is counted.</span>
      </div>
    </form>
  );
}

/** point 8: once connected, how to fit this headset */
/**
 * How to fit the connected headset. Iteration 5: a fold under the headset's card instead of a card of
 * its own with a second head drawing (the 3D head already shows where the sensors sit).
 */
function FitTips({ device }: { device: Headset }) {
  const g = GUIDES[device.id];
  // the simulated headset has nothing to fit: say so, instead of four paragraphs (the clarity review, finding 15)
  const rows: [string, string][] =
    device.id === "sim"
      ? [
          ["Nothing to fit", "the simulated headset plays a pretend wearer."],
          ["With a real cap", "the sensors sit on top of the head, over the areas that move the hands."],
        ]
      : [
          ["Where it sits", g.sits],
          ["Sensors", g.sensors],
          ["Prepare", g.prep],
          ["Wait", g.wait],
        ];
  return (
    <div className="relative">
      <Marker n={8} className="-left-8 top-0" />
      <MoreDetails label="How to fit the headset">
        <dl className="flex max-w-[80ch] flex-col gap-1.5 text-[15px] leading-[1.45]">
          {rows.map(([k, v]) => (
            <div key={k}>
              <dt className="inline font-medium text-bone">{k}: </dt>
              <dd className="inline text-muted">{v}</dd>
            </div>
          ))}
        </dl>
      </MoreDetails>
    </div>
  );
}

function BatteryIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0 text-warn" aria-hidden="true">
      <rect x="2.5" y="7" width="17" height="10" rx="2" />
      <path d="M21.5 10.5v3" />
      <path d="M5.5 10v4" />
    </svg>
  );
}

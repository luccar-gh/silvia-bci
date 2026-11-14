"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { EegCanvas } from "@/components/product/EegCanvas";
import { DEVICES, level, type Headset, type Level, type Project, type Signal } from "./model";
import { AlertIcon, ArrowIcon, Badge, Button, Card, CheckIcon, Dot, SIDE_WORK, Spinner, StepFooter, StepHeader } from "./ui";
import { Head3D, HeadsetThumb } from "./Head3D";
import { Marker } from "./notes";

/**
 * Step 2 · CONNECT HEADSET (story map v2)
 * - Pick my headset from a list and connect it.
 * - [Silvia] See if it's connected, and what to do if it isn't.
 * - See the live signal and each sensor's quality so I can fix a bad one.
 * - [Silvia] Get a warning when the signal drops or gets noisy.
 * Scripted for testing: the last sensor always starts with poor contact, and the
 * Emotiv is never found (to show the "what to do" path).
 */

type DevState = "idle" | "connecting" | "connected" | "failed";
type Shown = Level | "checking";

/** sensor positions on the head map (top view, nose up), 10–20 system */
const POS: Record<string, [number, number]> = {
  AF7: [68, 58],
  AF8: [132, 58],
  TP9: [34, 132],
  TP10: [166, 132],
  FC3: [70, 92],
  FC4: [130, 92],
  C3: [58, 116],
  Cz: [100, 114],
  C4: [142, 116],
  CP3: [70, 142],
  CPz: [100, 146],
  CP4: [130, 142],
};
const WHERE: Record<string, string> = {
  TP9: "behind your left ear",
  TP10: "behind your right ear",
  AF7: "on the left of your forehead",
  AF8: "on the right of your forehead",
};
const advice = (s: string) =>
  WHERE[s] ? `Move it so it touches the skin ${WHERE[s]}.` : "Press it gently against the scalp, or add a little gel.";

const LEVEL: Record<Shown, { word: string; bar: string; text: string; fill: string }> = {
  good: { word: "Good", bar: "bg-pulse", text: "text-pulse", fill: "var(--color-neural)" },
  fair: { word: "Fair", bar: "bg-warn", text: "text-warn", fill: "var(--color-warn)" },
  poor: { word: "Poor", bar: "bg-bad", text: "text-bad", fill: "var(--color-bad)" },
  checking: { word: "Checking…", bar: "bg-divider", text: "text-muted", fill: "var(--color-divider)" },
};

export function Connect({
  project,
  headset,
  signal,
  onHeadset,
  onSignal,
  onNext,
}: {
  project: Project | null;
  headset: Headset | null;
  signal: Signal;
  onHeadset: (h: Headset | null) => void;
  onSignal: (s: Signal) => void;
  onNext: () => void;
}) {
  const [scanning, setScanning] = useState(!headset);
  // the headset shown in 3D before connecting: the one you point at, or the first in the list
  const [hovered, setHovered] = useState<string | null>(null);
  const [states, setStates] = useState<Record<string, DevState>>(() => (headset ? { [headset.id]: "connected" } : {}));
  const [phase, setPhase] = useState("");
  const [quality, setQuality] = useState<number[]>(() =>
    headset ? headset.sensors.map((_, i) => (signal === "issue" && i === headset.sensors.length - 1 ? 0.32 : 0.92)) : [],
  );
  const [rechecking, setRechecking] = useState(false);

  const timers = useRef<number[]>([]);
  const later = (ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms));
  };
  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  // looking for headsets nearby
  useEffect(() => {
    if (!scanning) return;
    const id = window.setTimeout(() => setScanning(false), 1300);
    return () => window.clearTimeout(id);
  }, [scanning]);

  const issueAt = headset && signal === "issue" ? headset.sensors.length - 1 : null;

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

  const connect = (d: Headset) => {
    clearTimers();
    if (headset) onHeadset(null);
    setRechecking(false);
    setQuality([]);
    setStates({ [d.id]: "connecting" });
    setPhase("Pairing…");
    later(1400, () => {
      if (d.fails) {
        setStates({ [d.id]: "failed" });
        setPhase("");
        return;
      }
      setPhase("Checking sensors…");
      later(900, () => {
        setStates({ [d.id]: "connected" });
        setPhase("");
        onHeadset(d);
        onSignal("checking");
        // the first check finds one loose sensor
        later(1300, () => {
          const last = d.sensors.length - 1;
          setQuality(d.sensors.map((_, i) => (i === last ? 0.32 : 0.88 + Math.random() * 0.09)));
          onSignal("issue");
        });
      });
    });
  };

  const disconnect = () => {
    clearTimers();
    setRechecking(false);
    setStates({});
    setQuality([]);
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

  const busy = Object.values(states).includes("connecting");
  const simFirst = !project || project.simulated;
  const list = simFirst ? DEVICES : [...DEVICES.slice(1), DEVICES[0]];
  const connectingId = Object.keys(states).find((k) => states[k] === "connecting");
  const preview = DEVICES.find((d) => d.id === (connectingId ?? hovered ?? list[0].id)) ?? list[0];
  const shown: Shown[] = headset ? headset.sensors.map((_, i) => (quality[i] === undefined ? "checking" : level(quality[i]))) : [];

  const footer: Record<Signal, ReactNode> = {
    none: "Connect a headset to continue.",
    checking: "Checking every sensor…",
    issue: "One sensor needs adjusting before you record.",
    good: (
      <span className="flex items-center gap-2 text-pulse">
        <CheckIcon /> Ready. Every sensor has good contact.
      </span>
    ),
  };

  return (
    <>
      <div className="flex flex-1 flex-col gap-8 short:gap-6">
        <StepHeader
          n={2}
          title="Connect your headset"
          lead="Turn the headset on and put it on. Silvia finds it, connects, and checks that every sensor touches the skin."
        />

        <div className={SIDE_WORK}>
          {/* headsets nearby */}
          <Card className="relative flex flex-col">
            <Marker n={1} />
            <div className="flex min-h-[52px] items-center justify-between border-b border-raised px-5 py-2.5">
              <h2 className="text-[15px] font-semibold text-bone">Headsets nearby</h2>
              {scanning ? (
                <span className="flex items-center gap-2 text-[13px] text-muted">
                  <Spinner className="h-3.5 w-3.5" /> Searching…
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setScanning(true)}
                  disabled={busy}
                  className="rounded text-[13px] text-pulse hover:underline disabled:text-dim disabled:no-underline"
                >
                  Search again
                </button>
              )}
            </div>
            {scanning ? (
              <ul aria-label="Searching for headsets" className="flex flex-col">
                {[0, 1, 2, 3].map((i) => (
                  <li key={i} className="flex items-center gap-3 border-b border-raised px-5 py-4 last:border-b-0">
                    <span className="h-9 w-9 animate-pulse rounded-lg bg-raised" />
                    <span className="flex flex-1 flex-col gap-2">
                      <span className="h-3 w-32 animate-pulse rounded bg-raised" />
                      <span className="h-2.5 w-44 animate-pulse rounded bg-raised/70" />
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="flex flex-col">
                {list.map((d) => {
                  const st = states[d.id] ?? "idle";
                  return (
                    <li
                      key={d.id}
                      onMouseEnter={() => setHovered(d.id)}
                      onFocus={() => setHovered(d.id)}
                      className={`relative flex flex-col gap-3 border-b border-raised px-5 py-4 transition-colors last:border-b-0 ${
                        st === "connected" ? "bg-neural/[0.07]" : !headset && preview.id === d.id ? "bg-raised/30" : ""
                      }`}
                    >
                      {d.id === list[0].id && <Marker n={2} className="-right-2 top-1" />}
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                            st === "connected" ? "border-neural/60 text-pulse" : "border-raised text-muted"
                          }`}
                        >
                          <HeadsetThumb id={d.id} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[14.5px] font-medium text-bone">{d.name}</p>
                          <p className="flex flex-wrap items-center gap-x-2 text-[13px] text-muted">
                            {st === "connected" ? (
                              <span className="flex items-center gap-1.5 text-pulse">
                                <Dot tone="blue" /> Connected
                              </span>
                            ) : (
                              <span>{d.brand}</span>
                            )}
                            <span>· {d.count} sensors</span>
                          </p>
                        </div>
                        {st === "connected" ? (
                          <Button size="sm" variant="secondary" onClick={disconnect}>
                            Disconnect
                          </Button>
                        ) : st === "connecting" ? (
                          <Button size="sm" variant="secondary" loading>
                            Connecting
                          </Button>
                        ) : (
                          <Button size="sm" variant={d.id === "sim" && simFirst ? "primary" : "secondary"} onClick={() => connect(d)} disabled={busy}>
                            Connect
                          </Button>
                        )}
                      </div>
                      {d.id === "sim" && simFirst && st === "idle" && !headset && (
                        <p className="pl-12 text-[12.5px] text-muted">
                          <Badge tone="blue" className="mr-2">Recommended</Badge>
                          No hardware needed.
                        </p>
                      )}
                      {st === "connecting" && (
                        <p className="flex items-center gap-2 pl-12 text-[13px] text-pulse" aria-live="polite">
                          <Spinner className="h-3.5 w-3.5" /> {phase}
                        </p>
                      )}
                      {st === "failed" && (
                        <div role="alert" className="ml-12 flex flex-col gap-3 rounded-lg border border-bad/40 bg-bad/[0.07] p-4">
                          <p className="flex items-center gap-2 text-[14px] font-medium text-bad">
                            <AlertIcon /> Silvia couldn&apos;t find {d.name}
                          </p>
                          <ul className="flex list-disc flex-col gap-1 pl-5 text-[13.5px] leading-[20px] text-soft marker:text-dim">
                            <li>Turn the headset on.</li>
                            <li>Keep it within 2 metres of this computer.</li>
                            <li>Check that Bluetooth is on.</li>
                          </ul>
                          <div className="flex flex-wrap gap-2">
                            <Button size="sm" variant="secondary" onClick={() => connect(d)}>
                              Try again
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => connect(DEVICES[0])}>
                              Use the simulated headset
                            </Button>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="mt-auto border-t border-raised px-5 py-3 text-[13px] leading-[19px] text-muted">
              Don&apos;t see yours? Silvia will support every common EEG headset; these are the first.
            </p>
          </Card>

          {/* sensors and live signal */}
          {headset ? (
            <Card className="flex flex-col">
              <div className="flex min-h-[52px] items-center justify-between gap-4 border-b border-raised px-5 py-2">
                <div>
                  <h2 className="text-[15px] font-semibold text-bone">{headset.name}</h2>
                  <p className="text-[13px] text-muted">
                    {headset.count} sensors · {headset.rate}
                  </p>
                </div>
                <Badge tone="blue">
                  <Dot tone="blue" pulse /> Live
                </Badge>
              </div>

              <div className="grid grid-cols-[170px_1fr] items-center gap-6 px-5 py-3 2xl:grid-cols-[190px_1fr] short:grid-cols-[150px_1fr] short:py-2">
                <Head3D
                  device={headset}
                  contact={shown}
                  focus={issueAt}
                  className="aspect-square w-full"
                  label={`${headset.name} on a head, turning to the sensor that needs adjusting`}
                  fallback={<HeadMap sensors={headset.sensors} shown={shown} />}
                />
                <div className="relative flex flex-col gap-3">
                  <Marker n={3} className="-left-[30px] -top-0.5" />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[14px] font-medium text-bone">Sensor contact</span>
                    <span className="flex items-center gap-3 font-mono text-[11.5px] text-muted">
                      <span className="flex items-center gap-1.5">
                        <Dot tone="blue" /> Good
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Dot tone="warn" /> Fair
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Dot tone="bad" /> Poor
                      </span>
                    </span>
                  </div>
                  <ul className={`flex flex-col ${headset.count > 4 ? "gap-1.5" : "gap-2.5"}`}>
                    {headset.sensors.map((s, i) => {
                      const l = LEVEL[shown[i]];
                      const pct = quality[i] === undefined ? null : Math.round(quality[i] * 100);
                      return (
                        <li key={s} className="grid grid-cols-[44px_1fr_92px] items-center gap-3">
                          <span className="font-mono text-[12.5px] text-soft">{s}</span>
                          <span className="h-2 overflow-hidden rounded-full bg-raised">
                            <span
                              className={`block h-full rounded-full transition-[width,background-color] duration-700 ${l.bar} ${pct === null ? "animate-pulse" : ""}`}
                              style={{ width: `${pct ?? 40}%` }}
                            />
                          </span>
                          <span className={`text-right text-[13px] ${l.text}`}>
                            {l.word}
                            {pct !== null && <span className="ml-1.5 font-mono text-[12px] text-dim">{pct}%</span>}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>

              {/* what Silvia found, and what to do about it */}
              <div className="relative px-5 pb-5 short:pb-3">
                <Marker n={4} className="left-2 -top-3" />
                {signal === "checking" && (
                  <p className="flex items-center gap-2.5 rounded-lg border border-raised p-4 text-[14px] text-muted" role="status">
                    <Spinner /> Checking every sensor…
                  </p>
                )}
                {signal === "issue" && issueAt !== null && (
                  <div role="alert" className="flex items-center gap-4 rounded-lg border border-warn/40 bg-warn/[0.07] px-4 py-3">
                    <AlertIcon className="h-5 w-5 shrink-0 text-warn" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[14.5px] font-medium text-bone">
                        {rechecking ? `Checking ${headset.sensors[issueAt]} again…` : `${headset.sensors[issueAt]} has poor contact`}
                      </p>
                      {!rechecking && <p className="text-[13.5px] text-soft">{advice(headset.sensors[issueAt])}</p>}
                    </div>
                    <Button size="sm" onClick={adjusted} loading={rechecking}>
                      {rechecking ? "Checking" : "I adjusted it"}
                    </Button>
                  </div>
                )}
                {signal === "good" && (
                  <p className="flex items-center gap-2.5 rounded-lg border border-neural/40 bg-neural/[0.08] p-4 text-[14px] text-bone" role="status">
                    <CheckIcon className="h-5 w-5 text-pulse" />
                    All {headset.count} sensors have good contact. You&apos;re ready to record.
                  </p>
                )}
              </div>

              <div className="border-t border-raised px-5 py-4 short:py-3">
                <div className={`relative rounded-lg border border-raised bg-void/50 px-2 pb-2 pt-7 ${headset.count > 4 ? "h-[240px] short:h-[180px]" : "h-[168px] short:h-[128px]"}`}>
                  <span className="absolute left-3 top-2 text-[13px] font-medium text-bone">Live signal</span>
                  <span className="absolute right-3 top-2.5 font-mono text-[11.5px] text-dim">last 4 seconds · simulated</span>
                  <EegCanvas labels={headset.sensors} noisy={issueAt === null ? undefined : [issueAt]} />
                </div>
              </div>
            </Card>
          ) : (
            <div className="flex min-h-[320px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-divider p-6 text-center xl:min-h-0">
              <Head3D
                key={preview.id}
                device={preview}
                className="h-[240px] w-[260px] short:h-[200px] short:w-[220px]"
                label={`${preview.name}, shown on a head`}
              />
              <p className="text-[15px] font-medium text-bone">
                {preview.name} <span className="font-normal text-muted">· {preview.count} sensors</span>
              </p>
              <p className="max-w-[38ch] text-[14px] leading-[21px] text-muted">
                {busy ? "Connecting…" : "Point at a headset to see it here. Connect it to see each sensor's contact and the live signal."}
              </p>
            </div>
          )}
        </div>
      </div>

      <StepFooter status={footer[signal]}>
        {signal === "issue" && (
          <Button variant="ghost" onClick={onNext}>
            Continue anyway
          </Button>
        )}
        <Button onClick={onNext} disabled={signal !== "good"} className="relative">
          <Marker n={5} className="-right-3 -top-3" />
          Next: Record data <ArrowIcon />
        </Button>
      </StepFooter>
    </>
  );
}

function HeadMap({ sensors, shown }: { sensors: string[]; shown: Shown[] }) {
  return (
    <svg
      viewBox="0 0 200 210"
      className="w-full"
      role="img"
      aria-label={`Sensor contact on the head: ${sensors.map((s, i) => `${s} ${LEVEL[shown[i]].word}`).join(", ")}`}
    >
      <path d="M90 28 L100 13 L110 28" fill="none" stroke="var(--color-divider)" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M23 96 Q12 112 23 128 M177 96 Q188 112 177 128" fill="none" stroke="var(--color-divider)" strokeWidth="1.5" />
      <ellipse cx="100" cy="112" rx="78" ry="86" fill="var(--color-void)" fillOpacity="0.45" stroke="var(--color-divider)" strokeWidth="1.5" />
      <text x="100" y="208" textAnchor="middle" fontSize="10" fill="var(--color-dim)" className="font-mono">
        TOP VIEW · NOSE UP
      </text>
      {sensors.map((s, i) => {
        const [x, y] = POS[s] ?? [100, 112];
        const l = shown[i];
        return (
          <g key={s}>
            {l === "poor" && <circle cx={x} cy={y} r="16" fill="var(--color-bad)" opacity="0.2" className="animate-soft-pulse" />}
            <circle cx={x} cy={y} r="9" fill={LEVEL[l].fill} style={{ transition: "fill 0.5s" }} />
            <text x={x} y={y + 23} textAnchor="middle" fontSize="10.5" fill="var(--color-muted)" className="font-mono">
              {s}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

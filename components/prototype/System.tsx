"use client";

import { Fragment } from "react";
import { DEVICES, INTEGRATIONS, LATER_DEVICES, stepName } from "./model";
import { ArrowIcon, Badge, Button, Card, CardHeader, LockIcon, StepFooter, StepHeader } from "./ui";
import { useWords } from "./words";

/**
 * Iteration 5 · HOW SILVIA WORKS: the whole system on one screen, always open from the menu. What
 * happens between the headset and the app, which parts plug in (Silvia is plugin-based: input
 * plugins for headsets, output plugins for apps and devices, one core in between), where each part
 * shows up in the steps, where the data goes, and what this prototype simulates.
 */

type Block = { plain: [string, string]; tech: [string, string]; step: number; core?: boolean };

const FLOW: Block[] = [
  { plain: ["Headset", "picks up the brain's signals"], tech: ["EEG device", "4–8 channels, 250–256 Hz"], step: 1 },
  { plain: ["Input plugin", "one for each kind of headset"], tech: ["Input plugin", "BrainFlow · LSL · SDK"], step: 1 },
  { plain: ["Lines up", "signal and cues on one clock"], tech: ["Sync", "LSL clock, cue markers"], step: 2, core: true },
  { plain: ["Cleans", "filters and sets noisy trials aside"], tech: ["Preprocess", "notch, 8–30 Hz, CAR, artifacts"], step: 2, core: true },
  { plain: ["Decides", "with the person's own model"], tech: ["Decode", "per-user model, versioned"], step: 3, core: true },
  { plain: ["Checks", "sends only when sure; pause any time"], tech: ["Gate", "θ, pause, override"], step: 4, core: true },
  { plain: ["Output plugin", "one for each kind of app or device"], tech: ["Output plugin", "WebSocket JSON · ROS 2 · …"], step: 4 },
  { plain: ["Your app", "a game, an app, a robot, VR"], tech: ["Consumer", "app, game engine, robot"], step: 5 },
];

/** iteration 5: "Coming later" (Technical: "Planned"), as everywhere else; the badges share one width */
const LATER_W = "w-[112px] justify-center whitespace-nowrap";

export function System({ go }: { go: (i: number) => void }) {
  const W = useWords();
  const first = FLOW.findIndex((b) => b.core);
  const last = FLOW.length - 1 - [...FLOW].reverse().findIndex((b) => b.core);

  const block = (b: Block) => {
    const [name, sub] = W.tech ? b.tech : b.plain;
    return (
      <button
        type="button"
        onClick={() => go(b.step)}
        title={`See it in ${stepName(b.step, W.tech)}`}
        className={`group flex min-w-0 flex-1 flex-col gap-1 rounded-lg border px-3 py-2.5 text-left transition-colors ${
          b.core ? "border-neural/50 bg-surface hover:border-pulse" : "border-raised bg-surface/60 hover:border-divider"
        }`}
      >
        <span className="text-[15px] font-semibold text-bone">{name}</span>
        <span className="text-[13px] leading-[1.35] text-muted">{sub}</span>
        <span className="mt-auto pt-1 text-[12px] text-dim group-hover:text-pulse">
          {stepName(b.step, W.tech)} →
        </span>
      </button>
    );
  };
  const down = (k: string) => (
    <span key={k} aria-hidden="true" className="flex justify-center text-dim">
      <ArrowIcon className="h-4 w-4 rotate-90" />
    </span>
  );
  const arrow = (k: string) => (
    <span key={k} aria-hidden="true" className="flex shrink-0 items-center text-dim">
      <ArrowIcon className="h-4 w-4" />
    </span>
  );

  return (
    <>
      <div className="flex flex-1 flex-col gap-6 short:gap-5">
        <StepHeader
          title="How Silvia works"
          lead={W.w(
            // iteration 5: one line; "click any part" is the bottom bar's line
            "What happens between the headset and the app. Headsets and apps plug in; the middle stays the same.",
            "Plugin-based: input plugins, one core pipeline, output plugins. Each block links to the step where it runs.",
          )}
        />

        {/* the flow, left to right: what comes in (stacked), the core in one frame, what goes out (stacked) */}
        <div className="grid grid-cols-[190px_auto_minmax(0,1fr)_auto_190px] items-stretch gap-2" aria-label="From the headset to the app">
          <div className="flex flex-col gap-1.5">
            {block(FLOW[0])}
            {down("d0")}
            {block(FLOW[1])}
          </div>
          {arrow("a0")}
          <div className="flex flex-col gap-2 rounded-xl border border-neural/40 bg-neural/[0.06] p-2.5">
            <span className="px-1 font-mono text-[12px] uppercase tracking-[0.12em] text-pulse">{W.w("Silvia · the same for every headset and app", "Core · shared by every plugin")}</span>
            <div className="flex flex-1 items-stretch gap-2">
              {FLOW.slice(first, last + 1).map((b, i) => (
                <Fragment key={b.plain[0]}>
                  {i > 0 && arrow(`c${i}`)}
                  {block(b)}
                </Fragment>
              ))}
            </div>
          </div>
          {arrow("a1")}
          <div className="flex flex-col gap-1.5">
            {block(FLOW[last + 1])}
            {down("d1")}
            {block(FLOW[last + 2])}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
          <Card className="flex flex-col">
            <CardHeader title={W.w("What plugs in", "Plugins")} sub={W.w("Adding one changes nothing else", "One interface each side")} />
            <div className="grid flex-1 grid-cols-2 gap-5 px-5 py-4">
              <div className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium uppercase tracking-[0.1em] text-muted">{W.w("Headsets", "Inputs")}</span>
                {DEVICES.map((d) => (
                  <span key={d.id} className="flex items-center justify-between gap-2 text-[14px] text-soft">
                    <span className="truncate">{d.name}</span>
                    <Badge tone="blue" className={LATER_W}>{W.w("Ready", "Sim")}</Badge>
                  </span>
                ))}
                {LATER_DEVICES.slice(0, 3).map((d) => (
                  <span key={d.id} className="flex items-center justify-between gap-2 text-[14px] text-muted">
                    <span className="truncate">{d.name}</span>
                    <Badge className={LATER_W}>{W.w("Coming later", "Planned")}</Badge>
                  </span>
                ))}
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium uppercase tracking-[0.1em] text-muted">{W.w("Apps and devices", "Outputs")}</span>
                {INTEGRATIONS.slice(0, 6).map((i) => (
                  <span key={i.id} className={`flex items-center justify-between gap-2 text-[14px] ${i.group === "ready" ? "text-soft" : "text-muted"}`}>
                    <span className="truncate">{i.name}</span>
                    {i.group === "ready" ? <Badge tone="blue" className={LATER_W}>{W.w("Ready", "Sim")}</Badge> : <Badge className={LATER_W}>{W.w("Coming later", "Planned")}</Badge>}
                  </span>
                ))}
              </div>
            </div>
          </Card>

          {/* iteration 5: the data and the prototype's scope in one card (they were two) */}
          <Card className="flex flex-col">
            <CardHeader title={W.w("Where the data goes", "Data flow and scope")} />
            <div className="flex flex-1 flex-col gap-3 px-5 py-4 text-[15px] leading-[1.5] text-soft">
              <p className="flex items-start gap-2">
                <LockIcon className="mt-1 h-4 w-4 shrink-0 text-pulse" />
                {W.w(
                  "The brain signals stay inside Silvia, in your project. Apps only get commands, like LEFT, with how sure Silvia is.",
                  "Processing is local. Outputs receive decoded commands; raw EEG leaves the core only through an LSL outlet you authorize per app.",
                )}
              </p>
              <p className="text-muted">
                {W.w(
                  "In this prototype the headset, the wearer and every signal are simulated. Each step's “Technical details” shows the data behind it.",
                  "Device, subject, signals and scores are simulated. Each step's “Technical details” shows the data, metrics and model internals.",
                )}
              </p>
            </div>
          </Card>
        </div>
      </div>

      <StepFooter status={W.w("Pick any part above to see where it happens.", "Each block links to its step.")}>
        <Button variant="secondary" onClick={() => go(0)}>
          Go to {stepName(0, W.tech)} <ArrowIcon />
        </Button>
      </StepFooter>
    </>
  );
}

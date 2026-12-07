"use client";

import { useEffect, useRef, useState } from "react";
import {
  ACTION_LABEL,
  INTEGRATIONS,
  SPEED_MS,
  type Action,
  type Cue,
  type Integration,
  type Model,
  type Output,
  type Session,
  type Trial,
} from "./model";
import { ArrowIcon, Button, Card, CardHeader, CheckIcon, Dot, LockIcon, MinimumSlider, StepFooter, StepHeader, WORK_SIDE } from "./ui";
import { Marker } from "./notes";
import { Marks, OUTPUT_MARKS } from "@/components/ui/Mark";
import { ShieldIcon, useWords } from "./words";

/**
 * Step 5 · SEND TO AN APP (story map v2, ITERATION_3_DECISIONS.md points 3 and 10)
 * - See that Silvia sends commands, never brain data (the strip at the top).
 * - Link each brain command to an app action, like "left" moves the cursor left.
 * - Get a short code snippet to receive the commands in my own app.
 * - [Safety] Choose how sure the profile must be before the app acts.
 * Later: connect a VR or robot adapter. The catalogue shows what's coming, disabled.
 * Iteration 5: the robot arm preview and the "I want this" requests are gone.
 */

export function Send({
  model,
  session,
  output,
  onOutput,
  onNext,
  onTrain,
}: {
  model: Model | null;
  /** the recorded tries, replayed in the demo game's example */
  session: Session | null;
  output: Output;
  onOutput: (o: Output) => void;
  onNext: () => void;
  onTrain: () => void;
}) {
  const W = useWords();
  const set = (patch: Partial<Output>) => onOutput({ ...output, ...patch });

  if (!model)
    return (
      <Blocked
        title="Send to an app"
        text={`Commands come from a trained ${W.profile}, and none is in use yet. Train one first, then choose where its commands go.`}
        action={`Go to ${W.w("Train model", "Train model")}`}
        onAction={onTrain}
      />
    );

  const pctT = Math.round(output.threshold * 100);
  const pass = model.conf.filter((c) => c >= output.threshold).length;
  const wrongPass = model.unsure.filter((u) => u.wrong && u.conf >= output.threshold).length;
  // OUT-01: required to continue: at least one command must do something
  const nothingMapped = output.map.LEFT === "none" && output.map.RIGHT === "none";

  return (
    <>
      <div className="flex flex-1 flex-col gap-5 short:gap-4">
        {/* iteration 5: one plain line first; the two worked examples (iteration 4's strip) fold away, the privacy line stays */}
        <StepHeader
          n={5}
          title="Send to an app"
          lead={
            <div className="flex flex-col gap-1.5">
              <p className="step-lead text-[17px] leading-[1.5] text-soft">
                {W.w(
                  "Choose where the commands go, what each one does, and how sure Silvia must be before it sends one.",
                  "Route decoded commands to an output, map each class to an action and set the confidence threshold.",
                )}
              </p>
              <span className="flex items-center gap-1.5 text-[14px] text-muted">
                <LockIcon className="h-3.5 w-3.5 shrink-0" />
                <span>{W.w("Silvia sends only commands, never brain data.", "Silvia sends commands, never brain data.")}</span>
              </span>
              {/* iteration 5: "How a command travels" (the two worked examples) is a tab of Technical details now; opened
                  here it made the screen re-fit and every word smaller */}
            </div>
          }
        />

        <div className={WORK_SIDE}>
          {/* iteration 5: one card: where the commands go, then what that output does (they were two cards) */}
          <Card className="relative flex min-w-0 flex-col">
            <Marker n={1} />
            <CardHeader title="Where to send" />
            <Catalogue
              output={output}
              onPick={(t) => set({ target: t })}
            />
            {/* iteration 5: the demo game and your app take the same room, so switching between them never changes
                the boxes' height. Both are laid out in one place; the one not chosen is hidden and can't be reached (and
                starts fresh when it's chosen). */}
            {/* one column, never wider than the card (the code sample's long line used to widen it, past the card's edge) */}
            <div className="grid flex-1 grid-cols-[minmax(0,1fr)] border-t border-raised">
              {INTEGRATIONS.filter((i) => i.target).map((i) => {
                const on = output.target === i.target;
                return (
                  <div
                    key={`${i.id}-${on ? "on" : "off"}`}
                    aria-hidden={!on || undefined}
                    inert={!on}
                    className={`col-start-1 row-start-1 flex min-w-0 flex-col ${on ? "" : "invisible"}`}
                  >
                    {/* OUT-01: what this target does with LEFT and RIGHT, in one line */}
                    <p className="px-5 pt-4 text-[16px] leading-[1.5] text-soft">
                      <span className="font-medium text-bone">{i.name}:</span> {i.does}
                    </p>
                    {i.target === "game" ? <GameOptions output={output} model={model} tries={session?.trials ?? []} /> : <AppOptions output={output} model={model} />}
                  </div>
                );
              })}
            </div>
          </Card>

          {/* what each command does, and the safety gate: the same for every interface */}
          <Card className="relative flex flex-col">
            <Marker n={2} />
            <CardHeader title="What each command does" />
            <div className="flex flex-col gap-3 px-5 py-4 short:gap-2.5 short:py-3">
              {(["LEFT", "RIGHT"] as Cue[]).map((c) => (
                <label key={c} className="flex flex-col gap-1.5">
                  <span className="text-[15px] text-muted">
                    {/* iteration 5: one line */}
                    <span className="font-mono text-bone">{c}</span> <span className="text-dim">· the wearer&apos;s {c === "LEFT" ? "left" : "right"} hand</span>
                  </span>
                  <select
                    value={output.map[c]}
                    onChange={(e) => set({ map: { ...output.map, [c]: e.target.value as Action } })}
                    aria-invalid={nothingMapped || undefined}
                    className={`h-10 rounded-lg border bg-surface px-3 text-[16px] text-bone outline-none focus:border-pulse ${nothingMapped ? "border-bad" : "border-divider"}`}
                  >
                    {(["left", "right", "none"] as Action[]).map((a) => (
                      <option key={a} value={a}>
                        {ACTION_LABEL[output.target][a]}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
              {nothingMapped && <p className="text-[16px] text-bad">Choose an action for LEFT or RIGHT to continue.</p>}
              {/* the profile has no "rest" command, so resting isn't guaranteed to send nothing (the data scientist review, finding 5) */}
              <p className="text-[14px] leading-[1.45] text-muted">
                {W.w("Resting can still send a command. If it does, raise the minimum below.", "Rest can still trigger a command; if it does, raise the threshold below.")}
              </p>
            </div>

            <div className="relative mt-auto flex flex-col gap-3 border-t border-raised bg-void/30 px-5 py-4 short:gap-2 short:py-3">
              <Marker n={3} />
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="gate" className="flex items-center gap-2 text-[16px] font-semibold text-bone">
                  <ShieldIcon /> Only act when sure
                </label>
                <span className="font-mono text-[16px] text-safety">{pctT}%</span>
              </div>
              {/* OUT-02, iteration 4: what the setting does, in one short line (the title says what it is) */}
              <p className="text-[15px] leading-[1.45] text-muted">
                {W.w("Higher: fewer commands, fewer mistakes.", "Threshold on classifier probability. Higher: fewer false positives.")}
              </p>
              <MinimumSlider id="gate" value={pctT} onChange={(v) => set({ threshold: v / 100 })} />
              <p className="text-[15px] leading-[1.45] text-soft">
                {pass === 0 ? (
                  <>None of your {W.count(model.conf.length)} pass.</>
                ) : (
                  <>
                    {pass === model.conf.length ? (
                      <>All your {W.count(pass)} pass,</>
                    ) : (
                      <>
                        <span className="text-bone">{pass}</span> of your {W.count(model.conf.length)} pass,
                      </>
                    )}{" "}
                    {wrongPass === 0 ? (
                      <>none of them wrong.</>
                    ) : (
                      <span className="text-warn">
                        {wrongPass} of them wrong.
                      </span>
                    )}
                  </>
                )}
                {W.tech && <span className="text-muted"> Per recorded trial; LDA probabilities aren&apos;t calibrated.</span>}
              </p>
            </div>
          </Card>
        </div>
      </div>

      <StepFooter
        status={
          // iteration 4: one natural sentence; the shield leads it, the minimum stays pink
          <span className="flex items-center gap-2">
            <ShieldIcon />
            <span>
              Silvia sends commands to {output.target === "game" ? "the demo game" : "your app"} only when it&apos;s{" "}
              <span className="text-safety">{output.threshold >= 1 ? "100% sure" : `at least ${Math.round(output.threshold * 100)}% sure`}</span>.
            </span>
          </span>
        }
      >
        <Button onClick={onNext} disabled={nothingMapped}>
          Next: Test it live <ArrowIcon />
        </Button>
      </StepFooter>
    </>
  );
}

/** a screen that can't be used yet, and the one thing to do about it */
export function Blocked({ title, text, action, onAction, n = 5 }: { title: string; text: string; action: string; onAction: () => void; n?: number }) {
  return (
    <>
      <div className="flex flex-1 flex-col gap-8 short:gap-5">
        <StepHeader n={n} title={title} lead="One thing to do first." />
        <Card className="flex max-w-[560px] flex-col items-start gap-4 p-6">
          <p className="text-[16px] leading-[1.45] text-soft">{text}</p>
          <Button onClick={onAction}>
            {action} <ArrowIcon />
          </Button>
        </Card>
      </div>
      <StepFooter status="Not available yet.">{null}</StepFooter>
    </>
  );
}

/* ── A · the catalogue ─────────────────────────────────────── */

function Catalogue({ output, onPick }: { output: Output; onPick: (t: NonNullable<Integration["target"]>) => void }) {
  return (
    // each output with its brand's own mark, or a line icon when it isn't a brand (point 7 of the second round).
    // Iteration 5: the ones coming later look and act disabled, as the headsets on Connect do (dashed, dimmed,
    // can't be chosen)
    <div className="flex items-start gap-5 px-5 py-4 short:py-3">
      <div className="flex flex-col gap-1.5">
        <span className="font-mono text-[13px] uppercase tracking-[0.12em] text-muted">Ready now</span>
        <div className="flex gap-1.5">
          {INTEGRATIONS.filter((i) => i.group === "ready").map((i) => {
            const on = output.target === i.target;
            return (
              <button
                key={i.id}
                type="button"
                aria-pressed={on}
                title={i.text}
                onClick={() => onPick(i.target!)}
                className={`flex w-[92px] flex-col items-center gap-0.5 rounded-lg border px-1 pb-1 pt-0.5 transition-colors ${
                  on ? "border-neural bg-neural/[0.1]" : "border-divider hover:border-dim"
                }`}
              >
                <span className="flex h-9 items-center justify-center text-bone">
                  <Marks keys={OUTPUT_MARKS[i.id] ?? ["code"]} className="h-6 w-6" />
                </span>
                <span className="w-full text-center text-[13px] leading-[1.45] text-bone">{i.name}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 border-l border-raised pl-5">
        <span className="font-mono text-[13px] uppercase tracking-[0.12em] text-muted">
          Coming later <span className="normal-case tracking-normal">· can&apos;t be chosen yet</span>
        </span>
        <ul className="flex gap-1.5" aria-label="Outputs coming later, not available yet">
          {INTEGRATIONS.filter((i) => i.group === "later").map((i) => (
            <li
              key={i.id}
              title={`${i.text} Not available yet.`}
              className="flex w-[70px] cursor-not-allowed select-none flex-col items-center gap-0.5 rounded-lg border border-dashed border-raised px-1 pb-1 pt-0.5 opacity-60"
            >
              <span className="flex h-9 items-center justify-center text-dim">
                <Marks keys={OUTPUT_MARKS[i.id] ?? ["code"]} className="h-5 w-5" />
              </span>
              <span className="w-full text-center text-[13px] leading-[1.45] text-dim">{i.name}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* ── B · the strip (point 10) ───────── */

/** what travels where, always visible: the wearer imagines → Silvia sends a command → the app acts */
/**
 * Iteration 4: how a command travels, as two worked examples against the operator's own safety
 * minimum: one sure enough (its reason in blue), one not (its reason in amber); the minimum's own pink stays for the setting.
 * Each step has a small picture: the wearer, how sure Silvia is (the fill) against the minimum (the
 * pink tick), and the game.
 */
export function Strip({ output }: { output: Output }) {
  const W = useWords();
  const act = output.map.LEFT;
  const app = output.target === "game" ? "The game" : "Your app";
  const min = Math.round(output.threshold * 100);
  // examples that follow the minimum: one a little above it, one below it (a two-way guess is never under 50% sure)
  // at a 100% minimum nothing passes: no command is ever completely sure
  const above = min < 100 ? Math.min(99, Math.max(86, min + 4)) : null;
  const below = min > 50 ? Math.max(51, min - 15) : null;
  const chip = "flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg border border-raised bg-void/40 px-3 py-1";
  const wearer = (
    <span className={chip}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" className="h-5 w-5 shrink-0 text-pulse" aria-hidden="true">
        <circle cx="12" cy="8" r="3.5" />
        <path d="M5 20a7 7 0 0 1 14 0" />
      </svg>
      <span>
        {W.w(
          <>
            Wearer imagines the <span className="text-bone">left hand</span>
          </>,
          <>
            Wearer imagines <span className="font-mono text-bone">LEFT</span>
          </>,
        )}
      </span>
    </span>
  );
  const bar = (sure: number, ok: boolean) => (
    <span className="relative h-2 w-14 shrink-0 rounded-full bg-raised" role="img" aria-label={`${sure}% sure; the minimum is ${min}%`} title={`${sure}% sure · minimum ${min}%`}>
      <span className={`absolute inset-y-0 left-0 rounded-full ${ok ? "bg-pulse" : "bg-dim"}`} style={{ width: `${sure}%` }} />
      <span className="absolute -top-1 h-4 w-0.5 rounded-full bg-safety" style={{ left: `calc(${min}% - 1px)` }} />
    </span>
  );
  const screen = (moves: boolean, tone: string) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={`h-5 w-5 shrink-0 ${tone}`} aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <circle cx={moves ? (act === "left" ? 9 : 15) : 12} cy="12" r="1.8" fill="currentColor" />
      {moves && (act === "left" ? <path d="M17 12h-4M14.5 10l-2 2 2 2" /> : <path d="M7 12h4M9.5 10l2 2-2 2" />)}
    </svg>
  );
  const arrow = <ArrowIcon className="h-4 w-4 shrink-0 text-dim" />;
  const moves = act !== "none";

  return (
    <div className="mt-1 flex flex-col gap-1.5">
      {/* iteration 4: both examples share one grid, so their boxes line up as columns; it spans the full
          width, like the cards below, with the boxes sharing the extra space */}
      <div
        className="relative grid grid-cols-[minmax(max-content,1fr)_auto_minmax(max-content,1.4fr)_auto_minmax(max-content,1fr)] items-center gap-x-3 gap-y-2 rounded-xl border border-raised bg-surface/40 px-3 py-2.5 text-[15px] text-soft"
        aria-label="How a command travels"
      >
        <Marker n={7} className="-left-3 -top-3" />
        {/* sure enough: sent (at 100%, a note in its place) */}
        {above === null ? (
          <span className={`${chip} col-span-5`}>At a 100% minimum, Silvia sends nothing: no command is ever completely sure.</span>
        ) : (
        <>
          {wearer}
          {arrow}
          <span className={chip}>
            {bar(above, true)}
            <span>
              {W.w(
                <>
                  {above}% sure, <span className="text-pulse">over your {min}%: Silvia sends LEFT</span>
                </>,
                <>
                  <span className="text-pulse">Silvia sends LEFT</span>, <span className="font-mono">{above}%</span> <span className="text-pulse">≥ {min}%</span>
                </>,
              )}
            </span>
          </span>
          {arrow}
          <span className={chip}>
            {screen(moves, moves ? "text-pulse" : "text-dim")}
            <span>{moves ? `${app} moves ${act}` : `${app} doesn't move: LEFT is set to nothing`}</span>
          </span>
        </>
        )}
        {/* not sure enough: ignored; only the reason is amber */}
        <>
          {wearer}
          {arrow}
          {below !== null ? (
            <>
              <span className={chip}>
                {bar(below, false)}
                <span>
                  {W.w(
                    <>
                      Only {below}% sure, <span className="text-warn">under your {min}%: Silvia ignores it</span>
                    </>,
                    <>
                      <span className="text-warn">Ignored:</span> <span className="font-mono">{below}%</span> <span className="text-warn">&lt; {min}%</span>
                    </>,
                  )}
                </span>
              </span>
              {arrow}
              <span className={chip}>
                {screen(false, "text-dim")}
                <span>{app} doesn&apos;t move</span>
              </span>
            </>
          ) : (
            <span className={`${chip} col-span-3`}>At a {min}% minimum nothing is ignored: every command goes through.</span>
          )}
        </>
      </div>
    </div>
  );
}

/* ── C · options per interface ─────────────────────────────── */

/**
 * Point 4 (second round): the demo game, explained. What it is, then a replay of the
 * wearer's own recorded tries through these settings, clearly not live and not a score.
 * The dot's speed is a test setting, so it moved to Test and improve.
 */
function GameOptions({ output, model, tries }: { output: Output; model: Model; tries: Trial[] }) {
  // iteration 5: the line above the card already says what the game is; the replay is all that's left here
  return (
    <div className="flex flex-1 flex-col justify-center gap-3 px-5 py-4 short:py-3">
      <Replay output={output} model={model} tries={tries} />
    </div>
  );
}

/** the wearer's recorded tries, one by one, as the profile would send them with these settings */
type ReplayStep = { n: number; cue: Cue; guess: Cue; conf: number; outcome: "moves" | "ignored" | "nothing"; act: string };

function Replay({ output, model, tries }: { output: Output; model: Model; tries: Trial[] }) {
  const W = useWords();
  const used = tries.filter((t) => t.use);
  const [pos, setPos] = useState(3);
  // iteration 5: the current trial, and the four before it as a short log, so the box shows a few trials at once
  const [log, setLog] = useState<ReplayStep[]>([]);
  const k = useRef(0);
  useEffect(() => {
    if (!used.length) return;
    const id = window.setInterval(() => {
      const i = k.current++ % used.length;
      const t = used[i];
      const conf = model.conf[i] ?? 0.8;
      // the model's own guess for this trial: wrong on the trials it got wrong in training
      const guess: Cue = model.unsure.some((u) => u.n === t.n && u.wrong) ? (t.cue === "LEFT" ? "RIGHT" : "LEFT") : t.cue;
      const act = output.map[guess];
      const under = conf < output.threshold;
      const moves = !under && act !== "none";
      if (moves) setPos((p) => (p <= 1 || p >= 5 ? 3 : p + (act === "left" ? -1 : 1)));
      const step: ReplayStep = { n: t.n, cue: t.cue, guess, conf, outcome: under ? "ignored" : act === "none" ? "nothing" : "moves", act };
      setLog((l) => [step, ...l].slice(0, 5));
    }, SPEED_MS.normal);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restart when the settings or the trials change
  }, [output, model, used.length]);
  const min = Math.round(output.threshold * 100);
  const outcome = (r: ReplayStep) =>
    r.outcome === "ignored" ? (
      // iteration 4: what was ignored in amber, what went through in blue
      <span className="text-warn">ignored, under {min}%</span>
    ) : r.outcome === "nothing" ? (
      "set to do nothing"
    ) : (
      <span className="text-pulse">the dot moves {r.act}</span>
    );
  const [now, ...before] = log;
  return (
    <div className="flex flex-col gap-5 short:gap-3">
      <span className="text-[16px] font-medium text-bone">
        Your {W.count(used.length)}, replayed <span className="font-normal text-muted">(not live)</span>
      </span>
      <div className="relative h-10" aria-hidden="true">
        <span className="absolute inset-x-[8%] top-1/2 h-px bg-divider" />
        {Array.from({ length: 7 }).map((_, i) => (
          <span key={i} className="absolute top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-raised" style={{ left: `${8 + i * 14}%` }} />
        ))}
        <span
          className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-pulse transition-[left] duration-300"
          style={{ left: `${8 + pos * 14}%` }}
        />
      </div>
      {/* the current trial: two lines, what the wearer did, then what Silvia did with it (always two lines tall) */}
      <p className="min-h-[42px] font-mono text-[13px] leading-[1.6] text-soft" aria-live="polite">
        {now ? (
          <>
            <span className="block">
              {W.Try} {now.n}: wearer imagined <span className="text-bone">{now.cue}</span>
            </span>
            → Silvia guessed <span className="text-bone">{now.guess}</span>, <span className="text-muted">{Math.floor(now.conf * 100)}% sure</span> → {outcome(now)}
          </>
        ) : (
          `Replaying your ${W.tries}…`
        )}
      </p>
      {/* the four before it, one line each; always four rows tall, so the box never changes height */}
      <div className="flex flex-col border-t border-raised pt-3 short:pt-2">
        <span className="mb-1 text-[13px] text-muted">Before</span>
        {/* four rows; three on short windows */}
        <ol className="flex min-h-[88px] flex-col font-mono text-[13px] leading-[22px] text-muted short:min-h-[66px] short:[&>li:nth-child(n+4)]:hidden">
          {before.map((r) => (
            <li key={`${r.n}-${r.conf}`} className="truncate">
              {W.Try} {r.n} · {r.cue} → {r.guess}, {Math.floor(r.conf * 100)}% → {outcome(r)}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function AppOptions({ output, model }: { output: Output; model: Model }) {
  const [lang, setLang] = useState<"js" | "py">("js");
  const [copied, setCopied] = useState(false);
  const [connected, setConnected] = useState(false);
  const [messages, setMessages] = useState<string[]>([]);
  const timer = useRef(0);
  const sent = useRef(0);

  // in this prototype, a sample app connects by itself after a moment
  useEffect(() => {
    const id = window.setTimeout(() => setConnected(true), 2200);
    return () => {
      window.clearTimeout(id);
      window.clearTimeout(timer.current);
    };
  }, []);

  const code = snippet(lang, output);
  const copy = () => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2000);
  };
  const test = () => {
    const i = sent.current++;
    const name: Cue = i % 2 ? "RIGHT" : "LEFT";
    const conf = Math.max(output.threshold, model.conf[i % model.conf.length] ?? 0.86);
    const at = new Date().toTimeString().slice(0, 8);
    setMessages((m) => [JSON.stringify({ name, confidence: Number(conf.toFixed(2)), model: `v${model.version}`, test: true, at }), ...m].slice(0, 3));
  };

  return (
    <>
    <div className="flex flex-1 flex-col gap-3 px-5 py-4 short:gap-2 short:py-2">
      <span
        className="relative flex items-center gap-2 text-[14px] text-soft"
        title={connected ? "In your project, run the code to connect your app." : "In this prototype, a sample app connects by itself."}
        aria-live="polite"
      >
        <Marker n={4} className="-left-8 -top-0.5" />
        <Dot tone={connected ? "blue" : "muted"} pulse />
        {connected ? "Connected: a sample app (simulated)" : "Waiting for your app…"}
      </span>
      <div className="relative flex min-w-0 flex-col overflow-hidden rounded-lg border border-raised">
        <div className="flex items-center gap-2 border-b border-raised px-3 py-1.5 short:py-1">
          <div role="tablist" aria-label="Language" className="flex rounded-md border border-raised p-0.5">
            {(
              [
                ["js", "JavaScript"],
                ["py", "Python"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                role="tab"
                type="button"
                aria-selected={lang === id}
                onClick={() => setLang(id)}
                className={`rounded px-2 py-0.5 text-[13px] transition-colors ${lang === id ? "bg-raised text-bone" : "text-muted hover:text-soft"}`}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="relative ml-auto flex min-w-0 items-center">
            <Marker n={5} className="-left-8 -top-0.5" />
            <span className="truncate text-[13px] text-muted" title="The key only works with simulated data.">
              Test key
            </span>
          </span>
          <Button size="sm" variant="secondary" onClick={copy}>
            {copied ? (
              <>
                <CheckIcon className="h-3.5 w-3.5 text-pulse" /> Copied
              </>
            ) : (
              "Copy code"
            )}
          </Button>
        </div>
        <pre className="overflow-x-auto bg-void/50 px-4 py-2 font-mono text-[13px] leading-[1.45] text-soft short:py-1.5 short:leading-[1.45]">
          <code>
            <Code code={code} />
          </code>
        </pre>
      </div>

      {/* is it connected? a test command, and exactly what arrived */}
      <div className="flex items-center gap-3">
        <Button size="sm" variant="secondary" onClick={test} disabled={!connected}>
          Send a test command
        </Button>
        {/* iteration 5: two lines tall from the start, so a test message doesn't make the box taller */}
        <div className="flex min-h-[50px] min-w-0 flex-1 items-center break-all rounded-md border border-raised bg-void/50 px-2.5 py-1 font-mono text-[13px] leading-[1.45] text-soft" title="What your app receives">
          {messages.length ? (
            <span key={messages.length} className="proto-in text-glow">
              {messages[0]}
            </span>
          ) : (
            <span className="text-dim">The message your app receives shows here.</span>
          )}
        </div>
      </div>
    </div>
    </>
  );
}

/* ── code snippet ──────────────────────────────────────────── */

/** a tiny highlighter: strings, numbers, keywords, comments */
function Code({ code }: { code: string }) {
  const parts = code.split(/("[^"]*"|\b\d+(?:\.\d+)?\b|\b(?:import|from|const|new|for|in|if|elif|return)\b|#.*|\/\/.*)/g);
  return (
    <>
      {parts.map((p, i) => {
        if (!p) return null;
        const cls = p.startsWith('"')
          ? "text-glow"
          : /^\d/.test(p)
            ? "text-warn"
            : p.startsWith("#") || p.startsWith("//")
              ? "text-dim"
              : /^(import|from|const|new|for|in|if|elif|return)$/.test(p)
                ? "text-pulse"
                : "";
        return cls ? (
          <span key={i} className={cls}>
            {p}
          </span>
        ) : (
          p
        );
      })}
    </>
  );
}

/**
 * The app side: a plain WebSocket with one JSON message per command, so any language works
 * without an SDK. Training stays in Silvia's app; this code only receives commands.
 */
function snippet(lang: "js" | "py", o: Output) {
  const fn = (a: Action, py: boolean) => (a === "left" ? (py ? "move_left()" : "moveLeft()") : a === "right" ? (py ? "move_right()" : "moveRight()") : null);
  const t = o.threshold.toFixed(2);
  const url = `wss://localhost:7820/commands?key=sk_test_4f9a…`;
  const mapped = (["LEFT", "RIGHT"] as Cue[]).filter((c) => fn(o.map[c], lang === "py"));
  if (lang === "js") {
    const lines = mapped.map((c) => `  if (c.name === "${c}") ${fn(o.map[c], false)};`);
    return [
      `const ws = new WebSocket("${url}");`,
      `ws.onmessage = (e) => { // only commands of at least ${t} arrive`,
      `  const c = JSON.parse(e.data);`,
      ...(lines.length ? lines : [`  // no command does anything yet`]),
      `};`,
    ].join("\n");
  }
  // the first written branch is "if", the next "elif", so the code stays valid whatever is mapped
  const lines = mapped.map((c, i) => `    ${i ? "elif" : "if"} name == "${c}": ${fn(o.map[c], true)}`);
  return [
    `import json, websocket  # any WebSocket client works`,
    `ws = websocket.create_connection("${url}")`,
    `for message in ws:  # only commands of at least ${t} arrive`,
    `    name = json.loads(message)["name"]`,
    ...(lines.length ? lines : [`    pass  # no command does anything yet`]),
  ].join("\n");
}

/* ── icons ─────────────────────────────────────────────────── */

export { ShieldIcon };

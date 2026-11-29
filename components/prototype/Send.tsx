"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ACTION_LABEL,
  GROUPS,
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
import { ArrowIcon, Badge, Button, Card, CardHeader, CheckIcon, Dot, LockIcon, MinimumSlider, StepFooter, StepHeader, WORK_SIDE } from "./ui";
import { Marker } from "./notes";
import { Mark, Marks, OUTPUT_MARKS } from "@/components/ui/Mark";
import { Hint, ShieldIcon, useWords } from "./words";

/**
 * Step 5 · SEND TO AN APP (story map v2, ITERATION_3_DECISIONS.md points 3 and 10)
 * - See that Silvia sends commands, never brain data (the strip at the top).
 * - Link each brain command to an app action, like "left" moves the cursor left.
 * - Get a short code snippet to receive the commands in my own app.
 * - [Safety] Choose how sure the profile must be before the app acts.
 * Later: connect a VR or robot adapter. The catalogue shows what's coming, previews a
 * robot arm, and counts "I want this" requests (evidence for the lean canvas).
 */

export function Send({
  model,
  session,
  output,
  onOutput,
  requests,
  onRequest,
  onNext,
  onTrain,
}: {
  model: Model | null;
  /** the recorded tries, replayed in the demo game's example */
  session: Session | null;
  output: Output;
  onOutput: (o: Output) => void;
  requests: string[];
  onRequest: (id: string) => void;
  onNext: () => void;
  onTrain: () => void;
}) {
  const W = useWords();
  const set = (patch: Partial<Output>) => onOutput({ ...output, ...patch });
  // point 10: the robot arm is a preview only ("coming later"); it never becomes the output
  const [preview, setPreview] = useState(false);

  if (!model)
    return (
      <Blocked
        title="Send to an app"
        text={`Commands come from a trained ${W.profile}, and none is in use yet. Train one first, then choose where its commands go.`}
        action={`Go to ${W.w("Train profile", "Train model")}`}
        onAction={onTrain}
      />
    );

  const pctT = Math.round(output.threshold * 100);
  const pass = model.conf.filter((c) => c >= output.threshold).length;
  const wrongPass = model.unsure.filter((u) => u.wrong && u.conf >= output.threshold).length;
  const target = INTEGRATIONS.find((i) => i.target === output.target)!;
  // OUT-01: required to continue: at least one command must do something
  const nothingMapped = output.map.LEFT === "none" && output.map.RIGHT === "none";

  return (
    <>
      <div className="flex flex-1 flex-col gap-5 short:gap-4">
        {/* point 10: the strip says what this screen is for, so it takes the description's place */}
        <StepHeader n={5} title="Send to an app" lead={<Strip output={output} />} />

        <div className={WORK_SIDE}>
          <div className="flex min-w-0 flex-col gap-5 short:gap-4">
            <Catalogue
              output={output}
              requests={requests}
              preview={preview}
              onPick={(t) => {
                setPreview(false);
                set({ target: t });
              }}
              onPreview={() => setPreview(true)}
              onRequest={onRequest}
            />

            <Card className="relative flex flex-1 flex-col">
              <Marker n={1} />
              {/* OUT-01: what this target does with LEFT and RIGHT, in one line */}
              <p className="border-b border-raised bg-void/30 px-5 py-2.5 text-[16px] leading-[1.5] text-soft">
                <span className="font-medium text-bone">{preview ? "Robot arm" : target.name}:</span>{" "}
                {preview ? INTEGRATIONS.find((i) => i.id === "ros")!.does : target.does}
              </p>
              {preview ? (
                <RobotPreview model={model} output={output} asked={requests.includes("ros")} onRequest={() => onRequest("ros")} onBack={() => setPreview(false)} back={target.name} />
              ) : output.target === "game" ? (
                <>
                  <Route model={model} target={target} />
                  <GameOptions output={output} model={model} tries={session?.trials ?? []} />
                </>
              ) : (
                <AppOptions output={output} model={model} target={target} />
              )}
            </Card>
          </div>

          {/* what each command does, and the safety gate: the same for every interface */}
          <Card className="relative flex flex-col">
            <Marker n={2} />
            <CardHeader title="What each command does" sub="Required: at least one must do something" />
            <div className="flex flex-col gap-3 px-5 py-4 short:gap-2.5 short:py-3">
              {(["LEFT", "RIGHT"] as Cue[]).map((c) => (
                <label key={c} className="flex flex-col gap-1.5">
                  <span className="text-[15px] text-muted">
                    When the wearer imagines <span className="font-mono text-bone">{c}</span> <span className="text-dim">(their {c === "LEFT" ? "left" : "right"} hand)</span>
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
                When the {W.profile} isn&apos;t sure, nothing is sent. Resting can still send a command: raise the minimum if it does.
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
                {W.w("Higher: fewer commands, fewer mistakes.", "Threshold on the classifier's probability. Higher: fewer false positives.")}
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

function Catalogue({
  output,
  requests,
  preview,
  onPick,
  onPreview,
  onRequest,
}: {
  output: Output;
  requests: string[];
  /** the robot arm preview is open */
  preview: boolean;
  onPick: (t: NonNullable<Integration["target"]>) => void;
  onPreview: () => void;
  onRequest: (id: string) => void;
}) {
  const [noted, setNoted] = useState<string | null>(null);
  const notedTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(notedTimer.current), []);
  const ask = (id: string, name: string, asked: boolean) => {
    onRequest(id);
    setNoted(asked ? null : name);
    window.clearTimeout(notedTimer.current);
    if (!asked) notedTimer.current = window.setTimeout(() => setNoted(null), 4000);
  };
  return (
    <Card className="relative flex flex-col">
      <CardHeader
        title="Where to send"
        right={
          <span className="relative text-[14px] text-muted" role="status">
            <Marker n={6} className="-left-8 -top-0.5" />
            {noted ? (
              <span className="proto-in text-pulse">
                <CheckIcon className="mr-1 inline h-3.5 w-3.5" />
                Thanks, noted: we&apos;ll let you know when {noted} is ready.
              </span>
            ) : (
              "Choose one"
            )}
          </span>
        }
      />
      {/* each output with its brand's own mark, or a line icon when it isn't a brand (point 7 of the second round, for the outputs) */}
      <div className="flex items-start gap-4 px-5 py-3 short:py-2">
        {GROUPS.map((g) => (
          <div key={g.id} className={`flex flex-col gap-1.5 ${g.id === "later" ? "min-w-0 flex-1 border-l border-raised pl-4" : ""}`}>
            <span className="text-[13px] text-muted">{g.id === "later" ? "Coming later · click for a preview or to ask" : g.name}</span>
            <div className="flex gap-1.5">
              {INTEGRATIONS.filter((i) => i.group === g.id).map((i) => {
                const ready = !!i.target;
                const asked = requests.includes(i.id);
                const on = ready ? output.target === i.target && !preview : i.id === "ros" && preview;
                return (
                  <button
                    key={i.id}
                    type="button"
                    aria-pressed={ready || i.id === "ros" ? on : asked}
                    aria-label={ready ? i.name : `${i.name}, coming later. ${i.id === "ros" ? "Preview" : asked ? "Requested" : "I want this"}`}
                    title={ready ? i.text : `${i.text} Coming later. ${i.id === "ros" ? "See a preview." : asked ? "You asked for it." : "Click: I want this."}`}
                    onClick={() => (ready ? onPick(i.target!) : i.id === "ros" ? onPreview() : ask(i.id, i.name, asked))}
                    className={`group relative flex flex-col items-center gap-0.5 rounded-lg border px-1 pb-1 pt-0.5 transition-colors ${ready ? "w-[92px]" : "w-[70px] border-dashed"} ${
                      on ? "border-neural bg-neural/[0.1]" : asked ? "border-pulse/60" : "border-divider hover:border-dim"
                    }`}
                  >
                    <span className={`flex h-9 items-center justify-center ${ready || on ? "text-bone" : "text-muted group-hover:text-soft"}`}>
                      <Marks keys={OUTPUT_MARKS[i.id] ?? ["code"]} className={ready ? "h-6 w-6" : "h-5 w-5"} />
                    </span>
                    <span className={`w-full text-center text-[13px] leading-[1.45] ${on || ready ? "text-bone" : "text-muted"}`}>{i.name}</span>
                    {!ready && (
                      <span className={`absolute right-1 top-0.5 font-mono text-[13px] ${asked ? "text-pulse" : "text-dim group-hover:text-pulse"}`} aria-hidden="true">
                        {i.id === "ros" ? "◉" : asked ? "✓" : "+"}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

/* ── B · the strip and the robot preview (point 10) ───────── */

/** what travels where, always visible: the wearer imagines → Silvia sends a command → the app acts */
/**
 * Iteration 4: how a command travels, as two worked examples against the operator's own safety
 * minimum: one sure enough (its reason in blue), one not (its reason in amber); the minimum's own pink stays for the setting.
 * Each step has a small picture: the wearer, how sure Silvia is (the fill) against the minimum (the
 * pink tick), and the game.
 */
function Strip({ output }: { output: Output }) {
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
      <span className="flex items-center gap-1.5 text-[14px] text-muted">
        <LockIcon className="h-3.5 w-3.5 shrink-0" />
        <span>{W.w("Silvia sends only commands, never brain data.", "Silvia sends commands, never brain data.")}</span>
      </span>
    </div>
  );
}

/** a robot arm that would follow the commands: a mock preview, marked "coming later" */
function RobotPreview({
  model,
  output,
  asked,
  onRequest,
  onBack,
  back,
}: {
  model: Model;
  output: Output;
  asked: boolean;
  onRequest: () => void;
  onBack: () => void;
  back: string;
}) {
  const [k, setK] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setK((x) => x + 1), 1400);
    return () => window.clearInterval(id);
  }, []);
  const cue: Cue = k % 2 === 0 ? "LEFT" : "RIGHT";
  const act = output.map[cue];
  const conf = model.conf[k % model.conf.length] ?? 0.8;
  const sent = conf >= output.threshold && act !== "none";
  const angle = sent ? (act === "left" ? -34 : 34) : 0;
  return (
    <>
      <Route model={model} target={{ icon: "ros", name: "Robot arm · ROS 2" }} status={<Badge>Coming later · preview</Badge>} />
      <div className="grid flex-1 grid-cols-1 gap-6 px-5 py-4 xl:grid-cols-[minmax(0,1fr)_230px] short:py-3">
        <div className="flex flex-col gap-2">
          <svg viewBox="0 0 240 120" className="h-[118px] w-full rounded-lg border border-raised bg-void/40" role="img" aria-label={`A robot arm: the gripper turns ${sent ? act : "nowhere"}`}>
            <g fill="none" stroke="var(--color-soft)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M90 112h60M104 112v-8h32v8" />
              <path d="M120 104V64" />
              <circle cx="120" cy="64" r="4" fill="var(--color-carbon)" />
              <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: "120px 64px", transformBox: "view-box", transition: "transform 0.5s ease-out" }}>
                <path d="M120 64V30" />
                <path d="M120 30l-10-10M120 30l10-10" stroke="var(--color-pulse)" />
              </g>
            </g>
          </svg>
          <p className="font-mono text-[13px] text-muted" aria-live="polite">
            {cue} · {Math.floor(conf * 100)}% sure → {sent ? `gripper turns ${act}` : "ignored"}
          </p>
        </div>
        <div className="flex flex-col items-start gap-3">
          <p className="text-[15px] leading-[1.45] text-soft">
            A preview of what a command would do: LEFT turns the gripper left, RIGHT turns it right, sent over ROS 2. It isn&apos;t available yet.
          </p>
          <Button size="sm" variant={asked ? "secondary" : "primary"} onClick={onRequest}>
            {asked ? (
              <>
                <CheckIcon className="h-3.5 w-3.5 text-pulse" /> Thanks, noted
              </>
            ) : (
              "I want this"
            )}
          </Button>
          <Button size="sm" variant="ghost" onClick={onBack}>
            Back to {back.toLowerCase()}
          </Button>
        </div>
      </div>
    </>
  );
}

/* ── C · options per interface ─────────────────────────────── */

/** model → interface, with commands flowing along the line */
function Route({ model, target, status }: { model: Model; target: Pick<Integration, "icon" | "name">; status?: ReactNode }) {
  const W = useWords();
  return (
    <div className="flex min-h-[52px] items-center gap-3 border-b border-raised px-5 py-2.5">
      <Badge tone="blue">
        {W.Profile} v{model.version}
      </Badge>
      <span className="relative h-px flex-1 overflow-hidden bg-divider" aria-hidden="true">
        <span className="proto-flow absolute inset-y-[-2px] left-0 w-full" />
      </span>
      <span className="flex items-center gap-2 text-[16px] font-semibold text-bone">
        <Mark k={target.icon} /> {target.name}
      </span>
      {status}
    </div>
  );
}

/**
 * Point 4 (second round): the demo game, explained. What it is, then a replay of the
 * wearer's own recorded tries through these settings, clearly not live and not a score.
 * The dot's speed is a test setting, so it moved to Test and improve.
 */
function GameOptions({ output, model, tries }: { output: Output; model: Model; tries: Trial[] }) {
  const W = useWords();
  return (
    <div className="flex flex-1 flex-col gap-3 px-5 py-4 short:gap-2.5 short:py-3">
      <Hint className="text-[16px] leading-[1.45] text-soft">A simple game built into Silvia, to test your {W.profile} before you connect a real app.</Hint>
      <Replay output={output} model={model} tries={tries} />
    </div>
  );
}

/** the wearer's recorded tries, one by one, as the profile would send them with these settings */
function Replay({ output, model, tries }: { output: Output; model: Model; tries: Trial[] }) {
  const W = useWords();
  const used = tries.filter((t) => t.use);
  const [pos, setPos] = useState(3);
  const [line, setLine] = useState<ReactNode>(null);
  const k = useRef(0);
  useEffect(() => {
    if (!used.length) return;
    const id = window.setInterval(() => {
      const i = k.current++ % used.length;
      const t = used[i];
      const conf = model.conf[i] ?? 0.8;
      // the profile's own guess for this try: wrong on the tries it got wrong in training
      const guess: Cue = model.unsure.some((u) => u.n === t.n && u.wrong) ? (t.cue === "LEFT" ? "RIGHT" : "LEFT") : t.cue;
      const act = output.map[guess];
      const under = conf < output.threshold;
      const moves = !under && act !== "none";
      if (moves) setPos((p) => (p <= 1 || p >= 5 ? 3 : p + (act === "left" ? -1 : 1)));
      setLine(
        <>
          {W.Try} {t.n}: wearer imagined <span className="text-bone">{t.cue}</span> → Silvia guessed <span className="text-bone">{guess}</span>,{" "}
          <span className="text-muted">{Math.floor(conf * 100)}% sure</span> →{" "}
          {under ? (
            // iteration 4: the ignored outcome in amber, so it stands out from the rest of the line
            <span className="text-warn">ignored, under {Math.round(output.threshold * 100)}%</span>
          ) : act === "none" ? (
            "set to do nothing"
          ) : (
            // iteration 4: what went through, in blue (what was ignored is amber)
            <span className="text-pulse">the dot moves {act}</span>
          )}
        </>,
      );
    }, SPEED_MS.normal);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restart when the settings or the tries change
  }, [output, model, used.length]);
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-raised bg-void/30 px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[16px] font-medium text-bone">
          Your {W.count(used.length)}, replayed <span className="font-normal text-muted">(not live)</span>
        </span>
      </div>
      <div className="relative h-12" aria-hidden="true">
        <span className="absolute inset-x-[8%] top-1/2 h-px bg-divider" />
        {Array.from({ length: 7 }).map((_, i) => (
          <span key={i} className="absolute top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-raised" style={{ left: `${8 + i * 14}%` }} />
        ))}
        <span
          className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-pulse transition-[left] duration-300"
          style={{ left: `${8 + pos * 14}%` }}
        />
      </div>
      <p className="min-h-[19px] font-mono text-[13px] leading-[1.45] text-soft" aria-live="polite">
        {line ?? `Replaying your ${W.tries}…`}
      </p>
    </div>
  );
}

function AppOptions({ output, model, target }: { output: Output; model: Model; target: Integration }) {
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
    <Route
      model={model}
      target={target}
      status={
        <span
          className="relative ml-1 flex items-center gap-2 text-[14px] text-soft"
          title={connected ? "In your project, run the code to connect your app." : "In this prototype, a sample app connects by itself."}
        >
          <Marker n={4} className="-right-3 -top-5" />
          <Dot tone={connected ? "blue" : "muted"} pulse />
          {connected ? "Connected: a sample app (simulated)" : "Waiting for your app…"}
        </span>
      }
    />
    <div className="flex flex-1 flex-col gap-3 px-5 py-4 short:gap-2 short:py-2">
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
              Test key, simulated data only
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
        <div className="min-w-0 flex-1 break-all rounded-md border border-raised bg-void/50 px-2.5 py-1 font-mono text-[13px] leading-[1.45] text-soft" title="What your app receives">
          {messages.length ? (
            <span key={messages.length} className="proto-in text-glow">
              {messages[0]}
            </span>
          ) : (
            <span className="text-dim">For developers: your own software gets one small message per command, never brain data.</span>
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

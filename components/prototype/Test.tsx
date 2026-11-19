"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { EegCanvas } from "@/components/product/EegCanvas";
import {
  CENTER,
  MAX_CMDS,
  SIDES,
  SLOTS,
  SPEED_MS,
  WINDOW_MS,
  decode,
  goalOf,
  nextRand,
  runName,
  type Cue,
  type Headset,
  type Model,
  type Output,
  type Project,
  type Run,
  type Fault,
  type Session,
  type Speed,
} from "./model";
import { AlertIcon, ArrowIcon, Badge, Button, Card, CardHeader, CheckIcon, Dot, Stat, StepFooter, StepHeader, TILES, WORK_SIDE } from "./ui";
import { Blocked } from "./Send";
import { Marker } from "./notes";
import { Minimum, Score, ShieldIcon, Sure, useSignalNames, useWords } from "./words";

/**
 * Step 6 · TEST AND IMPROVE (story map v2, ITERATION_3_DECISIONS.md points 11, 13 and 14)
 * - Run a supervised test and watch the wearer's commands move the app.
 * - [Safety] Pause or override the output at any moment so I stay in control.
 * - After the test, a verdict and the next step; check each command against what I expected.
 * - Save the result (data, profile and settings) so I can compare and repeat it.
 * The demo game: a dot moves along a track; reach the target two steps away.
 * Each new test takes the next checked seed (model.ts, SEEDS), so reruns vary a little.
 */

const TIMING = { intro: 1100, run: 800, after: 1100 } as const;

type Outcome = "moved" | "wrong" | "ignored" | "manual";
type Cmd = { id: number; cue: Cue | null; conf: number; outcome: Outcome; dir: number; delay: number };
type Round = { target: Cue; cmds: Cmd[]; result: "hit" | "miss" | "manual" | null };
type Game = { round: number; pos: number; stage: keyof typeof TIMING; n: number };
type Phase = "ready" | "live" | "done" | "finished";

/** point 11: the verdict, from the targets reached with brain commands */
const verdict = (hits: number, tries: number) =>
  hits >= 8
    ? { tone: "good" as const, text: tries >= 20 ? "Works well. Use it in your app." : "Works well in this test. Record more tries before real use." }
    : hits >= 5
      ? { tone: "fair" as const, text: "Works sometimes. Record more tries and retrain." }
      : { tone: "poor" as const, text: "Not working yet. Check the headset fit, then retrain." };

export function Test({
  project,
  headset,
  onConnect,
  onTrain,
  session,
  model,
  output,
  onSpeed,
  paused,
  setPaused,
  onLive,
  onLost,
  faults,
  onFault,
  onFirstCommand,
  runs,
  seed: runSeed,
  onStart,
  onSave,
  onRecordMore,
  onResults,
  onExample,
  onFinish,
  onDone,
}: {
  project: Project | null;
  headset: Headset | null;
  onConnect: () => void;
  onTrain: () => void;
  session: Session | null;
  model: Model | null;
  output: Output;
  /** how often a command can move the dot; set here, before the test */
  onSpeed: (s: Speed) => void;
  paused: boolean;
  setPaused: (p: boolean | ((p: boolean) => boolean)) => void;
  onLive: (live: boolean) => void;
  /** the headset disconnected during the live test (point 12, also here: the consistency review, finding 3) */
  onLost: (lost: boolean) => void;
  faults: Fault[];
  onFault: (f: Fault) => void;
  onFirstCommand: () => void;
  /** every saved test result, oldest first */
  runs: Run[];
  /** the seed of the next test */
  seed: number;
  /** a test started: the next one takes the next seed */
  onStart: () => void;
  onSave: (r: Run) => void;
  onRecordMore: () => void;
  onResults: () => void;
  /** the real-world example (hand rehab) */
  onExample: () => void;
  onFinish: () => void;
  /** the test reached its last target: step 6 counts as done */
  onDone: () => void;
}) {
  const W = useWords();
  const [phase, setPhase] = useState<Phase>("ready");
  const [game, setGame] = useState<Game | null>(null);
  const gameRef = useRef<Game | null>(null);
  useEffect(() => {
    gameRef.current = game;
  }, [game]);
  const [saved, setSaved] = useState<Run | null>(null);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [saving, setSaving] = useState(false);
  const [firstAt, setFirstAt] = useState<number | null>(null);
  // the facilitator's "Connection lost" fires after this target; then the output stays paused until Reconnect
  const [dropAfter, setDropAfter] = useState<number | null>(null);
  const [lost, setLost] = useState<"lost" | "reconnecting" | null>(null);
  // stopped before the 10th target: no verdict, and the step isn't ticked (the consistency review, finding 5)
  const [stopped, setStopped] = useState(false);
  const names = useSignalNames(headset?.sensors.slice(0, 2) ?? []);
  const startedAt = useRef(0);
  const seed = useRef(runSeed);
  const usedSeed = useRef(runSeed);
  const ids = useRef(0);
  /** brain commands so far (decode() makes about 1 in 6 wrong at ~83%, 1 in 10 at ~90%) */
  const k = useRef(0);
  const rand = () => (seed.current = nextRand(seed.current)) / 233280;
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // leaving the screen always switches the output off
  useEffect(() => () => onLive(false), [onLive]);

  const accuracy = model?.accuracy ?? 0.8;
  const latency = WINDOW_MS + (model?.latency ?? 15);
  const last = runs.at(-1) ?? null;

  const start = () => {
    seed.current = runSeed;
    usedSeed.current = runSeed;
    onStart();
    k.current = 0;
    setRounds(SIDES.map((target) => ({ target, cmds: [], result: null })));
    setGame({ round: 0, pos: CENTER, stage: "intro", n: 0 });
    setFirstAt(null);
    setSaved(null);
    setStopped(false);
    setLost(null);
    setDropAfter(faults.includes("lost") ? 2 : null);
    if (faults.includes("lost")) onFault("lost");
    startedAt.current = performance.now();
    setPaused(false);
    setPhase("live");
    onLive(true);
  };

  const end = () => {
    const early = rounds.some((r) => r.result === null);
    setStopped(early);
    setGame(null);
    setPhase("done");
    setPaused(false);
    setLost(null);
    onLost(false);
    onLive(false);
    if (!early) onDone();
  };
  const reconnect = () => {
    setLost("reconnecting");
    timer.current = window.setTimeout(() => {
      setLost(null);
      onLost(false);
    }, 1500);
  };

  const addCmd = (round: number, cmd: Cmd, result?: Round["result"]) =>
    setRounds((rs) => rs.map((r, i) => (i === round ? { ...r, cmds: [...r.cmds, cmd], result: result ?? r.result } : r)));

  // the game loop: target appears → decoded commands arrive → reached or missed
  useEffect(() => {
    if (phase !== "live" || !game || paused || lost) return;
    const id = window.setTimeout(
      () => {
        const target = SIDES[game.round];
        if (game.stage === "intro") return setGame({ ...game, stage: "run" });
        if (game.stage === "after") {
          if (game.round + 1 >= SIDES.length) return end();
          if (dropAfter === game.round) {
            setDropAfter(null);
            setLost("lost");
            onLost(true);
          }
          return setGame({ round: game.round + 1, pos: CENTER, stage: "intro", n: 0 });
        }
        // one decoded command
        const { cue, conf } = decode(k.current++, target, accuracy, rand);
        const act = output.map[cue];
        const gated = conf < output.threshold || act === "none";
        const dir = gated ? 0 : act === "left" ? -1 : 1;
        const pos = Math.min(SLOTS - 1, Math.max(0, game.pos + dir));
        const want = target === "LEFT" ? -1 : 1;
        const outcome: Outcome = gated ? "ignored" : dir === want ? "moved" : "wrong";
        if (outcome === "moved" && firstAt === null) {
          setFirstAt(performance.now() - startedAt.current);
          onFirstCommand();
        }
        const hit = pos === goalOf(target);
        const n = game.n + 1;
        const done = hit || n >= MAX_CMDS;
        addCmd(game.round, { id: ids.current++, cue, conf, outcome, dir, delay: latency + Math.round(rand() * 22 - 11) }, done ? (hit ? "hit" : "miss") : null);
        setGame({ ...game, pos, n, stage: done ? "after" : "run" });
      },
      game.stage === "run" ? SPEED_MS[output.speed] : TIMING[game.stage],
    );
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one step per game state; the helpers read the latest refs
  }, [phase, game, paused, lost]);

  // Space pauses or resumes; the arrow keys take over by hand
  useEffect(() => {
    if (phase !== "live") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        setPaused((p) => !p);
        return;
      }
      if (e.code !== "ArrowLeft" && e.code !== "ArrowRight") return;
      e.preventDefault();
      if (paused || lost) return;
      const g = gameRef.current;
      if (!g || g.stage === "after") return;
      const dir = e.code === "ArrowLeft" ? -1 : 1;
      const pos = Math.min(SLOTS - 1, Math.max(0, g.pos + dir));
      const hit = pos === goalOf(SIDES[g.round]);
      const next = { ...g, pos, stage: hit ? ("after" as const) : g.stage };
      gameRef.current = next;
      setGame(next);
      addCmd(g.round, { id: ids.current++, cue: null, conf: 1, outcome: "manual", dir, delay: 0 }, hit ? "manual" : null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, setPaused, paused, lost]);

  const hits = rounds.filter((r) => r.result === "hit").length;
  const byHand = rounds.filter((r) => r.result === "manual").length;
  const misses = rounds.filter((r) => r.result === "miss").length;
  const brainCmds = rounds.flatMap((r) => r.cmds).filter((c) => c.outcome !== "manual");
  const avgDelay = brainCmds.length ? Math.round(brainCmds.reduce((s, c) => s + c.delay, 0) / brainCmds.length) : latency;
  // only this target's commands, so the log never shows moves for an earlier target (the clarity review, finding 5)
  const feed = game ? (rounds[game.round]?.cmds ?? []).map((c) => ({ ...c, target: rounds[game.round].target })).slice().reverse() : [];
  const toward = rounds.flatMap((r) => r.cmds).filter((c) => c.outcome === "moved").length;
  const sentCount = rounds.flatMap((r) => r.cmds).filter((c) => c.outcome === "moved" || c.outcome === "wrong").length;
  const target = game ? SIDES[game.round] : null;
  const pctT = Math.round(output.threshold * 100);
  const v = verdict(hits, model?.used ?? 0);

  const save = () => {
    setSaving(true);
    timer.current = window.setTimeout(() => {
      const r: Run = {
        n: runs.length + 1,
        model: model?.version ?? 1,
        accuracy,
        tries: model?.used ?? 0,
        threshold: output.threshold,
        targets: rounds.length,
        hits,
        byHand,
        missed: misses,
        wrong: brainCmds.filter((c) => c.outcome === "wrong").length,
        toward,
        sent: sentCount,
        ignored: brainCmds.filter((c) => c.outcome === "ignored").length,
        delay: avgDelay,
        worst: brainCmds.length ? Math.max(...brainCmds.map((c) => c.delay)) : latency,
        at: new Date(),
        wearer: session?.wearer ?? "W-01",
        seed: usedSeed.current,
      };
      setSaved(r);
      onSave(r);
      setSaving(false);
    }, 900);
  };

  // a live test needs an up-to-date profile (L1) and a connected headset (L2)
  if (phase !== "finished" && !model)
    return (
      <Blocked
        n={6}
        title="Test and improve"
        text={`The ${W.profile} is out of date because the recordings changed. Train it again before testing it live.`}
        action={`Go to ${W.w("Train profile", "Train model")}`}
        onAction={onTrain}
      />
    );
  if (phase !== "finished" && !headset)
    return (
      <Blocked
        n={6}
        title="Test and improve"
        text="A live test needs a live signal. Connect the headset again, then come back."
        action="Go to Connect headset"
        onAction={onConnect}
      />
    );

  // point 13: the last screen, and what real life looks like next time
  if (phase === "finished")
    return (
      <>
        <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center short:gap-5">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-neural text-white shadow-[0_0_40px_rgba(37,99,235,0.5)]">
            <CheckIcon className="h-7 w-7" />
          </span>
          <h1 className="text-[30px] font-semibold tracking-[-0.02em] text-bone">You went through the whole flow</h1>
          <div className="grid w-full max-w-[920px] grid-cols-2 gap-5 text-left">
            <Card className="flex flex-col">
              <CardHeader title="What you made" />
              <ul className="flex flex-col divide-y divide-raised text-[14.5px]">
                {(
                  [
                  ["Project", project?.name ?? "—"],
                  [W.Recording, session ? `${session.wearer} · ${W.count(session.trials.length)}` : "—"],
                  [
                    W.Profile,
                    model ? (
                      <>
                        v{model.version} · <Score accuracy={model.accuracy} short />
                      </>
                    ) : (
                      "—"
                    ),
                  ],
                  [W.Result, saved ? `${runName(saved, W.tech)} · ${saved.hits} of ${saved.targets} targets reached` : "—"],
                  ] as [string, ReactNode][]
                ).map(([k, val]) => (
                  <li key={String(k)} className="flex items-center justify-between gap-4 px-5 py-3">
                    <span className="text-muted">{k}</span>
                    <span className="text-right text-bone">{val}</span>
                  </li>
                ))}
              </ul>
            </Card>
            <Card className="relative flex flex-col">
              <Marker n={9} />
              <CardHeader title="Next time" sub="With the same wearer, on another day" />
              <ol className="flex flex-col gap-3 p-5 text-[14.5px] leading-[22px] text-soft">
                {[
                  "Put the headset on.",
                  `A 1-minute check: 20 ${W.tries}, scored without training.`,
                  W.w(
                    "Reuse the profile if it's right at least 7 of 10 times; if not, update it.",
                    "Reuse the model if accuracy on the check is at least 70%; if not, update it.",
                  ),
                ].map((s, i) => (
                  <li key={s} className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-divider font-mono text-[11.5px] text-muted">{i + 1}</span>
                    {s}
                  </li>
                ))}
              </ol>
            </Card>
          </div>
          <div className="flex gap-3">
            <Button variant="secondary" onClick={onExample}>
              See it in real life
            </Button>
            <Button variant="secondary" onClick={onResults}>
              See {W.results}
            </Button>
            <Button variant="secondary" onClick={() => window.location.reload()}>
              Start again
            </Button>
            <Link href="/" className="inline-flex h-10 items-center rounded-lg bg-neural px-4 text-[14px] font-medium text-white hover:bg-[#3b78f5]">
              Back to the website
            </Link>
          </div>
        </div>
        <StepFooter status="Thanks for testing the Silvia prototype.">{null}</StepFooter>
      </>
    );

  return (
    <>
      <div className="flex flex-1 flex-col gap-7 short:gap-5">
        <StepHeader n={6} title="Test and improve" lead={`Test the ${W.profile} live, then see what worked. You can pause or take over at any moment.`} />

        {phase === "ready" && (
          <div className={WORK_SIDE}>
            <Card className="flex flex-col">
              <CardHeader
                title="A short test: 10 targets"
                right={
                  last && (
                    <Badge>
                      Last: {runName(last, W.tech)} · {last.hits} of {last.targets} reached
                    </Badge>
                  )
                }
              />
              <div className="flex flex-1 flex-col gap-5 p-5">
                <ol className="flex flex-col gap-3 text-[15px] leading-[23px] text-soft">
                  {[
                    "A target appears on the left or the right.",
                    `The wearer imagines squeezing that hand. Each command the ${W.profile} is sure about moves the dot one step.`,
                    "Reach the target in a few moves. Then the next one appears.",
                  ].map((s, i) => (
                    <li key={s} className="flex gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-divider font-mono text-[11.5px] text-muted">{i + 1}</span>
                      {s}
                    </li>
                  ))}
                </ol>
                <div className="pointer-events-none" aria-hidden="true">
                  <Track pos={CENTER} goal={goalOf("LEFT")} state="intro" compact />
                </div>
                <fieldset className="flex flex-wrap items-center gap-3">
                  <legend className="sr-only">How fast the dot can move</legend>
                  <span className="text-[14px] text-bone" aria-hidden="true">
                    How fast the dot can move
                  </span>
                  <span className="flex gap-1 rounded-lg border border-raised p-0.5">
                    {(["slow", "normal", "fast"] as Speed[]).map((sp) => (
                      <label
                        key={sp}
                        className={`cursor-pointer rounded-md px-2.5 py-1 text-[13px] capitalize transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-pulse ${
                          output.speed === sp ? "bg-raised text-bone" : "text-muted hover:text-soft"
                        }`}
                      >
                        <input type="radio" name="speed" checked={output.speed === sp} onChange={() => onSpeed(sp)} className="sr-only" />
                        {sp}
                      </label>
                    ))}
                  </span>
                  <span className="text-[13px] text-muted">One step at most every {SPEED_MS[output.speed] / 1000} s. Slower is easier to follow.</span>
                </fieldset>
                {output.target === "app" && (
                  <p className="text-[13.5px] text-muted">
                    You chose your own app. In this prototype a sample app stands in for it, so the test runs on the demo game with the same settings.
                  </p>
                )}
              </div>
            </Card>
            <Card className="relative flex flex-col border-safety/40 bg-safety/[0.05]">
              <Marker n={1} />
              <CardHeader
                title={
                  <span className="flex items-center gap-2">
                    <ShieldIcon /> You stay in control
                  </span>
                }
              />
              <ul className="flex flex-col gap-3 p-5 text-[14.5px] leading-[22px] text-soft">
                <li>
                  <Kbd>Space</Kbd> or the pink <span className="text-safety">Pause</span> button stops all commands at once.
                </li>
                <li>
                  <Kbd>←</Kbd> <Kbd>→</Kbd> move the dot by hand, if you need to take over.
                </li>
                <li>
                  Only act when <Minimum threshold={output.threshold} />: anything less is never sent.
                </li>
              </ul>
            </Card>
          </div>
        )}

        {phase === "live" && game && target && (
          <div className={WORK_SIDE}>
            <Card className="relative flex flex-col overflow-hidden">
              <div className="flex min-h-[52px] items-center gap-4 border-b border-raised px-5 py-2">
                <Badge tone={paused ? "muted" : "blue"}>
                  <Dot tone={paused ? "muted" : "blue"} pulse={!paused} /> {paused ? "Paused" : "Live"}
                </Badge>
                <span className="text-[14px] text-bone">
                  Target {game.round + 1} of {SIDES.length}
                </span>
                <span className="text-[14px] text-muted">· {hits + byHand} reached</span>
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  className="relative ml-auto inline-flex h-9 items-center gap-2 rounded-lg bg-safety px-4 text-[14px] font-semibold text-void transition-transform hover:brightness-110 active:translate-y-px"
                >
                  {paused ? <PlayIcon /> : <PauseIcon />}
                  <Marker n={1} className="-left-3 -top-2" />
                  {paused ? "Resume" : "Pause"}
                  <span className="rounded border border-black/20 px-1 font-mono text-[11px]">Space</span>
                </button>
              </div>

              {/* point 11: who is thinking, and their signal */}
              <div className="relative flex items-center gap-4 border-b border-raised bg-void/30 px-5 py-2">
                <Marker n={7} className="-left-3 top-1" />
                <p className="min-w-0 flex-1 text-[13.5px] leading-[19px] text-soft">
                  A simulated wearer is imagining <span className="font-mono text-bone">LEFT</span> and <span className="font-mono text-bone">RIGHT</span>. Watch the dot follow.
                </p>
                <div className="relative h-[46px] w-[260px] shrink-0 overflow-hidden rounded-md border border-raised bg-void/50" aria-label="The wearer's live signal">
                  {!paused && !lost && <EegCanvas labels={headset!.sensors.slice(0, 2)} names={names} seconds={3} artifact={W.w("BLINK", "ARTIFACT")} />}
                </div>
              </div>

              <div className="relative flex flex-col items-center gap-5 px-6 py-6 short:py-4">
                <Marker n={2} className="left-4 top-4" />
                <p className="text-[20px] font-semibold text-bone" aria-live="polite">
                  {game.stage === "after"
                    ? rounds[game.round]?.result === "miss"
                      ? "Missed. Next target…"
                      : "Reached!"
                    : `Target on the ${target}: the wearer imagines their ${target === "LEFT" ? "left" : "right"} hand`}
                </p>
                <Track pos={game.pos} goal={goalOf(target)} state={game.stage === "after" ? (rounds[game.round]?.result === "miss" ? "miss" : "hit") : game.stage} />
                <p className="flex items-center gap-1.5 text-[13.5px] text-muted">
                  Only commands <Minimum threshold={output.threshold} /> move the dot. Use <Kbd>←</Kbd> <Kbd>→</Kbd> to take over.
                </p>
              </div>

              {paused && (
                <div className="absolute inset-x-0 bottom-0 top-[53px] flex flex-col items-center justify-center gap-4 bg-carbon/85 backdrop-blur-sm" role="status">
                  <span className="flex items-center gap-2 text-[20px] font-semibold text-bone">
                    <PauseIcon className="h-5 w-5 text-safety" /> Paused
                  </span>
                  <span className="text-[15px] text-soft">Nothing is sent to the app. The arrow keys are off too.</span>
                  <Button onClick={() => setPaused(false)}>Resume</Button>
                </div>
              )}
              {lost && !paused && (
                // point 12: the headset disconnected during the live test
                <div className="absolute inset-x-0 bottom-0 top-[53px] flex flex-col items-center justify-center gap-4 bg-carbon/85 backdrop-blur-sm" role="alert">
                  <span className="flex items-center gap-2 text-[20px] font-semibold text-bone">
                    <AlertIcon className="h-5 w-5 text-warn" /> The headset disconnected
                  </span>
                  <span className="text-[15px] text-soft">The output is paused: nothing is sent.</span>
                  <div className="flex gap-2">
                    <Button onClick={reconnect} loading={lost === "reconnecting"}>
                      {lost === "reconnecting" ? "Reconnecting…" : "Reconnect"}
                    </Button>
                    <Button variant="secondary" onClick={end} disabled={lost === "reconnecting"}>
                      Stop test
                    </Button>
                  </div>
                </div>
              )}
            </Card>

            <Card className="relative flex flex-col">
              <Marker n={3} />
              <CardHeader title={`What the ${W.profile} guessed`} sub="For this target" />
              <ol className="flex flex-col">
                {feed.map((c) => (
                  <FeedRow key={c.id} c={c} threshold={pctT} />
                ))}
                {feed.length === 0 && <li className="px-5 py-4 text-[13.5px] text-muted">Waiting for a command…</li>}
              </ol>
            </Card>
          </div>
        )}

        {phase === "done" && (
          <div className="flex flex-col gap-5 short:gap-4">
            {/* point 11: a verdict and the next step, before the numbers; none if the test was stopped early */}
            {stopped ? (
              <div role="status" className="relative flex items-center gap-4 rounded-xl border border-raised bg-surface/50 px-5 py-3">
                <Marker n={4} className="-left-3 -top-3" />
                <AlertIcon className="h-6 w-6 text-muted" />
                <p className="min-w-0 flex-1 text-[17px] font-semibold text-bone">
                  Test stopped after {rounds.filter((r) => r.result !== null).length} of {rounds.length} targets.
                  <span className="ml-2 text-[14px] font-normal text-muted">Run the whole test for a verdict.</span>
                </p>
              </div>
            ) : (
            <div
              role="status"
              className={`relative flex items-center gap-4 rounded-xl border px-5 py-3 ${
                v.tone === "good" ? "border-neural/50 bg-neural/[0.08]" : v.tone === "fair" ? "border-warn/40 bg-warn/[0.07]" : "border-bad/40 bg-bad/[0.07]"
              }`}
            >
              <Marker n={4} className="-left-3 -top-3" />
              {v.tone === "good" ? <CheckIcon className="h-6 w-6 text-pulse" /> : <AlertIcon className={`h-6 w-6 ${v.tone === "fair" ? "text-warn" : "text-bad"}`} />}
              <p className="min-w-0 flex-1 text-[17px] font-semibold text-bone">
                {v.text.replace("tries", W.tries)}
                <span className="ml-2 text-[14px] font-normal text-muted">
                  {hits} of {rounds.length} targets reached; guessing would reach about 4.
                </span>
              </p>
              {v.tone === "fair" && (
                <Button size="sm" variant="secondary" onClick={onRecordMore}>
                  Record more {W.tries}
                </Button>
              )}
              {v.tone === "poor" && (
                <Button size="sm" variant="secondary" onClick={onConnect}>
                  Check the fit
                </Button>
              )}
            </div>
            )}

            <div className={TILES}>
              <Stat
                label="Targets reached with brain commands"
                value={hits}
                unit={`of ${rounds.length}`}
                note={[
                  byHand ? `${byHand} reached by hand.` : "",
                  misses ? `${misses} missed (not reached within ${MAX_CMDS} commands).` : "",
                  !byHand && !misses ? "None needed a hand." : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              />
              <Stat
                label={W.w("Average delay", "Mean latency")}
                value={(avgDelay / 1000).toFixed(2)}
                unit="s"
                note="1 s of signal per command, plus processing. Estimated, as the data is simulated."
              />
              <Stat
                label="Commands toward the target"
                value={toward}
                unit={`of ${sentCount}`}
                note={W.w("Commands that moved the dot; ignored ones aren't counted.", "Online accuracy on sent commands; gated commands excluded.")}
              />
            </div>

            <Card className="relative flex flex-col">
              <Marker n={5} />
              <CardHeader
                title={`Each target: what you expected, what the ${W.profile} did`}
                right={
                  <span className="flex items-center gap-3 font-mono text-[11.5px] text-muted">
                    <span className="flex items-center gap-1.5">
                      <Dot tone="blue" /> toward the target
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Dot tone="warn" /> away from it
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Dot /> ignored
                    </span>
                  </span>
                }
              />
              <ol className="grid grid-cols-1 gap-x-8 px-5 py-1.5 xl:grid-cols-2">
                {rounds.map((r, i) => (
                  <li key={i} className="flex items-center gap-3 border-b border-raised py-1.5 text-[13.5px] last:border-b-0 xl:[&:nth-last-child(2)]:border-b-0">
                    <span className="w-[76px] whitespace-nowrap font-mono text-[12px] text-muted">Target {i + 1}</span>
                    <span className="w-12 font-mono text-[12px] text-soft">{r.target}</span>
                    <span className="flex flex-1 flex-wrap gap-1">
                      {r.cmds.map((c) => (
                        <Chip key={c.id} c={c} tech={W.tech} />
                      ))}
                    </span>
                    <span className={`flex items-center gap-1.5 ${r.result === "hit" ? "text-pulse" : r.result === "manual" ? "text-safety" : "text-warn"}`}>
                      {r.result === "hit" ? <CheckIcon className="h-3.5 w-3.5" /> : <AlertIcon className="h-3.5 w-3.5" />}
                      {r.result === "hit" ? "Reached" : r.result === "manual" ? "By hand" : r.result === "miss" ? "Missed" : "Not tried"}
                    </span>
                  </li>
                ))}
              </ol>
            </Card>
          </div>
        )}
      </div>

      {phase === "ready" && (
        <StepFooter status="The test takes about a minute.">
          <Button onClick={start}>
            Start test <ArrowIcon />
          </Button>
        </StepFooter>
      )}
      {phase === "live" && (
        <StepFooter status={paused ? "Paused. Nothing is sent." : "Testing live. Watch the dot and the commands."}>
          <Button variant="secondary" onClick={end}>
            Stop test
          </Button>
        </StepFooter>
      )}
      {phase === "done" && (
        <StepFooter
          status={
            saved ? (
              <span className="flex items-center gap-2 text-pulse">
                <CheckIcon /> Saved as {runName(saved, W.tech)}: every command, {W.profile} v{saved.model} and these settings.
              </span>
            ) : (
              `Save the ${W.result} to compare and repeat it, or record more and retrain.`
            )
          }
        >
          {saved ? (
            <Button variant="ghost" onClick={onResults}>
              See {W.results}
            </Button>
          ) : (
            <Button variant="ghost" onClick={onRecordMore}>
              Record more and retrain
            </Button>
          )}
          <Button variant="secondary" onClick={start}>
            Run another test
          </Button>
          {saved ? (
            <Button
              onClick={() => {
                onFinish();
                setPhase("finished");
              }}
            >
              Finish <ArrowIcon />
            </Button>
          ) : (
            <Button onClick={save} loading={saving} disabled={rounds.length === 0} className="relative">
              <Marker n={6} className="-right-3 -top-3" />
              {saving ? "Saving…" : `Save ${W.result}`}
            </Button>
          )}
        </StepFooter>
      )}
    </>
  );
}

/** the demo game: seven slots, the dot, and the target */
function Track({ pos, goal, state, compact = false }: { pos: number; goal: number; state: "intro" | "run" | "hit" | "miss"; compact?: boolean }) {
  const x = (i: number) => `${((i + 0.5) / SLOTS) * 100}%`;
  return (
    <div className={`relative w-full max-w-[640px] ${compact ? "h-16" : "h-24 short:h-20"}`} role="img" aria-label={`The dot is at position ${pos + 1} of ${SLOTS}; the target is at ${goal + 1}`}>
      <div className="absolute inset-x-[7%] top-1/2 h-px -translate-y-1/2 bg-divider" />
      {Array.from({ length: SLOTS }).map((_, i) => (
        <span key={i} className="absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-raised" style={{ left: x(i) }} />
      ))}
      <span
        className={`absolute top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 transition-colors ${
          compact ? "h-10 w-10" : "h-16 w-16 short:h-14 short:w-14"
        } ${state === "hit" ? "border-pulse bg-neural/30" : state === "miss" ? "border-warn/70" : "border-pulse/70 bg-neural/10"}`}
        style={{ left: x(goal) }}
      >
        {state === "hit" ? <CheckIcon className="h-6 w-6 text-pulse" /> : <span className="h-2 w-2 rounded-full bg-pulse/70" />}
      </span>
      <span
        className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-pulse shadow-[0_0_28px_rgba(96,165,250,0.75)] transition-[left] duration-300 ease-out ${
          compact ? "h-5 w-5" : "h-8 w-8 short:h-7 short:w-7"
        }`}
        style={{ left: x(pos) }}
      />
    </div>
  );
}

/** point 3: a command's sureness is grey; the safety minimum it's held against is pink */
function FeedRow({ c, threshold }: { c: Cmd & { target: Cue }; threshold: number }) {
  const text =
    c.outcome === "manual" ? (
      `You moved it ${c.dir < 0 ? "left" : "right"}`
    ) : c.outcome === "ignored" ? (
      c.conf * 100 < threshold ? (
        <>
          Ignored, under <span className="text-safety">{threshold}%</span>
        </>
      ) : (
        "Ignored: set to do nothing"
      )
    ) : c.outcome === "moved" ? (
      "Toward the target"
    ) : (
      "Away from the target"
    );
  const tone = c.outcome === "moved" ? "text-pulse" : c.outcome === "wrong" ? "text-warn" : c.outcome === "manual" ? "text-safety" : "text-muted";
  return (
    <li className="proto-in flex items-center gap-3 border-b border-raised px-5 py-2 text-[13px] last:border-b-0">
      <span className="w-12 font-mono text-[12px] text-soft">{c.cue ?? "HAND"}</span>
      {c.outcome === "manual" ? <span className="w-[72px] font-mono text-[12px] text-muted">—</span> : <Sure conf={c.conf} className="w-[72px] text-[12px]" />}
      <span className={`ml-auto text-right ${tone}`}>{text}</span>
    </li>
  );
}

function Chip({ c, tech }: { c: Cmd; tech: boolean }) {
  const cls =
    c.outcome === "moved"
      ? "border-neural/50 bg-neural/15 text-pulse"
      : c.outcome === "wrong"
        ? "border-warn/50 bg-warn/10 text-warn"
        : c.outcome === "manual"
          ? "border-safety/50 bg-safety/10 text-safety"
          : "border-raised text-dim";
  const sure = `${Math.floor(c.conf * 100)}%`;
  // Plain hides the % in a tooltip (the clarity review, finding 12)
  const label = c.outcome === "manual" ? "hand" : tech ? sure : null;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[11px] ${cls}`}
      title={`${c.cue ?? "By hand"}${c.outcome === "manual" ? "" : ` · ${sure} sure`}${c.outcome === "ignored" ? " · ignored" : ""}`}
    >
      {c.dir < 0 ? "←" : c.dir > 0 ? "→" : "·"}
      {label && <span className={c.outcome === "manual" ? "" : "text-muted"}>{label}</span>}
    </span>
  );
}

function Kbd({ children }: { children: string }) {
  return <kbd className="rounded border border-divider bg-surface px-1.5 py-0.5 font-mono text-[12px] text-bone">{children}</kbd>;
}

export const PauseIcon = ({ className = "h-4 w-4" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <rect x="6" y="5" width="4" height="14" rx="1" />
    <rect x="14" y="5" width="4" height="14" rx="1" />
  </svg>
);
const PlayIcon = ({ className = "h-4 w-4" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M7 5l12 7-12 7z" />
  </svg>
);

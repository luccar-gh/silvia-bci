"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode, type Ref } from "react";
import { EegCanvas } from "@/components/product/EegCanvas";
import {
  CENTER,
  MAX_CMDS,
  SLOTS,
  SPEED_MS,
  TARGET_COUNTS,
  WINDOW_MS,
  chanceOf,
  MIN_FOR_CHANCE,
  RECOMMENDED_TRIES,
  decode,
  freshSeed,
  goalOf,
  nextRand,
  runName,
  sidesFor,
  type Cmd,
  type Cue,
  type Fault,
  type Headset,
  type LastTest,
  type Model,
  type Output,
  type Project,
  type Round,
  type Run,
  type Session,
  type Signal,
  type Speed,
  type TestSettings,
} from "./model";
import { AlertIcon, ArrowIcon, Badge, Button, Card, CardHeader, CheckIcon, Dot, InfoIcon, MinimumSlider, MoreDetails, HALVES, StepFooter, StepHeader, WORK_SIDE } from "./ui";
import { Blocked } from "./Send";
import { ExportMenu, type ExportData } from "./Export";
import { Marker } from "./notes";
import { Hint, Minimum, Score, ShieldIcon, Sure, useSignalNames, useWords } from "./words";

/**
 * Step 6 · TEST AND IMPROVE (story map v2, ITERATION_3_DECISIONS.md points 11, 13 and 14)
 * - Run a supervised test and watch the wearer's commands move the app.
 * - [Safety] Pause or take over at any moment.
 * - After the test, a verdict and the next step; check each command against what I expected.
 * - Save the result (data, profile and settings) so I can compare and repeat it.
 * Iteration 4:
 * - LIVE-01: what the dot is, and that the arrow keys let the operator stand in for the wearer.
 * - LIVE-02: the score next to what guessing would get, at the same size.
 * - LIVE-04: "Run another test" first shows the settings, pre-filled, so they can change.
 * - LIVE-05 / RES-02: saving ends on a summary of this project's test; nothing creates a project.
 * - RES-04: "Run another test" and "Record more and retrain", distinct, each with one line.
 * - RUN-01: each test stores its setup, plus optional notes on the cap and the wearer.
 * - RUN-02: each test takes a fresh seed, so two tests don't come out the same.
 * - NAV-05: the last test is kept by the project, so leaving and coming back loses nothing.
 * The demo game: a dot moves along a track; reach the target two steps away.
 */

const TIMING = { intro: 1100, run: 800, after: 1100 } as const;

type Game = { round: number; pos: number; stage: keyof typeof TIMING; n: number };
type Phase = "ready" | "live" | "done" | "saved";

/** about how long a test takes: per target the intro, about three commands and the pause after */
function testTime(n: number, speed: Speed) {
  const s = (n * (TIMING.intro + 3 * SPEED_MS[speed] + TIMING.after)) / 1000;
  return s < 75 ? `about ${Math.round(s / 5) * 5} seconds` : `about ${Math.round(s / 60)} minutes`;
}

/** point 11: the verdict, from the share of targets reached with brain commands */
const verdict = (hits: number, of: number) =>
  hits >= of * 0.8
    ? { tone: "good" as const, title: "Works well" }
    : hits >= of * 0.5
      ? { tone: "fair" as const, title: "Works sometimes" }
      : { tone: "poor" as const, title: "Not working yet" };

/** iteration 4: label-value rows to scan, as on Train profile's result */
function Rows({ rows }: { rows: [ReactNode, ReactNode][] }) {
  return (
    <dl className="flex flex-col divide-y divide-raised border-y border-raised text-[15px]">
      {rows.map(([k, val], i) => (
        <div key={i} className="flex items-baseline justify-between gap-4 py-1.5">
          <dt className="flex items-center gap-2 text-muted">{k}</dt>
          <dd className="text-right text-bone">{val}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Test({
  project,
  headset,
  signal,
  onConnect,
  onTrain,
  session,
  model,
  output,
  onOutput,
  targets,
  onTargets,
  paused,
  setPaused,
  onLive,
  onLost,
  faults,
  onFault,
  onFirstCommand,
  runs,
  last,
  onLast,
  onSave,
  onRecordMore,
  onResults,
  onExample,
  onDone,
  fresh = false,
  exportData,
}: {
  /** what Export puts in its files (the saved test's "What next") */
  exportData: ExportData;
  /** "Run another test" from Test results: open on the settings, not on the last summary */
  fresh?: boolean;
  project: Project | null;
  headset: Headset | null;
  signal: Signal;
  onConnect: () => void;
  onTrain: () => void;
  session: Session | null;
  model: Model | null;
  output: Output;
  /** the settings changed before a test (LIVE-04): the safety minimum and the dot speed */
  onOutput: (o: Output) => void;
  /** how many targets */
  targets: number;
  onTargets: (n: number) => void;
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
  /** NAV-05: the project's last finished test */
  last: LastTest | null;
  onLast: (l: LastTest | null) => void;
  onSave: (r: Run) => void;
  onRecordMore: () => void;
  onResults: () => void;
  /** the real-world example (hand rehab) */
  onExample: () => void;
  /** the test reached its last target: step 6 counts as done */
  onDone: () => void;
}) {
  const W = useWords();
  const [phase, setPhase] = useState<Phase>(fresh ? "ready" : last ? (last.saved ? "saved" : "done") : "ready");
  const [game, setGame] = useState<Game | null>(null);
  const gameRef = useRef<Game | null>(null);
  useEffect(() => {
    gameRef.current = game;
  }, [game]);
  const [saved, setSaved] = useState<Run | null>(last?.saved ?? null);
  const [rounds, setRounds] = useState<Round[]>(last?.rounds ?? []);
  const [sides, setSides] = useState<Cue[]>(() => (last ? last.rounds.map((r) => r.target) : sidesFor(targets)));
  const [ran, setRan] = useState<TestSettings | null>(last?.settings ?? null);
  const [saving, setSaving] = useState(false);
  const [firstAt, setFirstAt] = useState<number | null>(null);
  // the facilitator's "Connection lost" fires after this target; then the output stays paused until Reconnect
  const [dropAfter, setDropAfter] = useState<number | null>(null);
  const [lost, setLost] = useState<"lost" | "reconnecting" | null>(null);
  // stopped before the last target: no verdict, and the step isn't ticked (the consistency review, finding 5)
  const [stopped, setStopped] = useState(last?.stopped ?? false);
  // iteration 4: "Show every target" opens over the cards below the result, so nothing else moves or resizes
  const [showTargets, setShowTargets] = useState(false);
  const hideTargets = useRef<HTMLButtonElement>(null);
  const showTargetsBtn = useRef<HTMLButtonElement>(null);
  const opened = useRef(false);
  useEffect(() => {
    // focus follows the fold: to "Hide details" when it opens, back to "Show every target" when it closes
    if (showTargets) hideTargets.current?.focus();
    else if (opened.current) showTargetsBtn.current?.focus();
    opened.current = showTargets;
  }, [showTargets]);
  // iteration 5: up to four sensors, in a taller strip (it showed two)
  const liveLabels = useMemo(() => headset?.sensors.slice(0, 4) ?? [], [headset]);
  const names = useSignalNames(liveLabels);
  const startedAt = useRef(0);
  const seed = useRef(1);
  const usedSeed = useRef(1);
  const ids = useRef(0);
  /** brain commands so far */
  const k = useRef(0);
  const rand = () => (seed.current = nextRand(seed.current)) / 233280;
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // leaving the screen always switches the output off
  useEffect(
    () => () => {
      onLive(false);
      onLost(false);
    },
    [onLive, onLost],
  );

  const accuracy = model?.accuracy ?? 0.8;
  const latency = WINDOW_MS + (model?.latency ?? 15);
  const previous = runs.at(-1) ?? null;
  const settings: TestSettings = { targets, threshold: output.threshold, speed: output.speed };

  const start = () => {
    const s = freshSeed();
    seed.current = s;
    usedSeed.current = s;
    k.current = 0;
    const order = sidesFor(targets);
    setSides(order);
    setRan(settings);
    setRounds(order.map((target) => ({ target, cmds: [], result: null })));
    setGame({ round: 0, pos: CENTER, stage: "intro", n: 0 });
    setFirstAt(null);
    setSaved(null);
    setStopped(false);
    setShowTargets(false);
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
    // NAV-05: the result stays with the project, whatever screen comes next
    onLast({ rounds, stopped: early, saved: null, settings: ran ?? settings });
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
        const target = sides[game.round];
        if (game.stage === "intro") return setGame({ ...game, stage: "run" });
        if (game.stage === "after") {
          if (game.round + 1 >= sides.length) return end();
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
        const outcome: Cmd["outcome"] = gated ? "ignored" : dir === want ? "moved" : "wrong";
        if (outcome === "moved" && firstAt === null) {
          setFirstAt(performance.now() - startedAt.current);
          onFirstCommand();
        }
        const hit = pos === goalOf(target);
        const n = game.n + 1;
        const done = hit || n >= MAX_CMDS;
        // RUN-02: the processing time varies a little per command
        addCmd(game.round, { id: ids.current++, cue, conf, outcome, dir, delay: latency + Math.round(rand() * 36 - 14) }, done ? (hit ? "hit" : "miss") : null);
        setGame({ ...game, pos, n, stage: done ? "after" : "run" });
      },
      game.stage === "run" ? SPEED_MS[output.speed] : TIMING[game.stage],
    );
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one step per game state; the helpers read the latest refs
  }, [phase, game, paused, lost]);

  // Space pauses or resumes; the arrow keys let the operator move the dot instead of the wearer
  useEffect(() => {
    if (phase !== "live") return;
    const onKey = (e: KeyboardEvent) => {
      // the "Stop the live test?" dialog keeps the output paused; its own buttons answer the keys
      if (document.querySelector("[data-leave-dialog]")) return;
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
      const hit = pos === goalOf(sides[g.round]);
      const next = { ...g, pos, stage: hit ? ("after" as const) : g.stage };
      gameRef.current = next;
      setGame(next);
      addCmd(g.round, { id: ids.current++, cue: null, conf: 1, outcome: "manual", dir, delay: 0 }, hit ? "manual" : null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, setPaused, paused, lost, sides]);

  const hits = rounds.filter((r) => r.result === "hit").length;
  const byHand = rounds.filter((r) => r.result === "manual").length;
  const misses = rounds.filter((r) => r.result === "miss").length;
  const brainCmds = rounds.flatMap((r) => r.cmds).filter((c) => c.outcome !== "manual");
  const avgDelay = brainCmds.length ? Math.round(brainCmds.reduce((s, c) => s + c.delay, 0) / brainCmds.length) : latency;
  // only this target's commands, so the log never shows moves for an earlier target (the clarity review, finding 5)
  const feed = game ? (rounds[game.round]?.cmds ?? []).map((c) => ({ ...c, target: rounds[game.round].target })).slice().reverse() : [];
  const toward = rounds.flatMap((r) => r.cmds).filter((c) => c.outcome === "moved").length;
  const sentCount = rounds.flatMap((r) => r.cmds).filter((c) => c.outcome === "moved" || c.outcome === "wrong").length;
  const target = game ? sides[game.round] : null;
  const pctT = Math.round(output.threshold * 100);
  // a test stopped early is scored on the targets it actually tried
  const tried = rounds.filter((r) => r.result !== null).length;
  const v = verdict(hits, tried || targets);
  const wrongCount = brainCmds.filter((c) => c.outcome === "wrong").length;
  const ignoredCount = brainCmds.filter((c) => c.outcome === "ignored").length;
  const usedTries = model?.used ?? 0;
  const chance = chanceOf(tried || targets);

  const save = () => {
    const trials = session?.trials ?? [];
    const used = ran ?? settings;
    const r: Run = {
      n: runs.reduce((m, x) => Math.max(m, x.n), 0) + 1,
      model: model?.version ?? 1,
      accuracy,
      tries: model?.used ?? 0,
      threshold: used.threshold,
      // only the targets it tried (a test stopped early isn't scored on the rest)
      targets: tried,
      stopped,
      hits,
      byHand,
      missed: misses,
      wrong: wrongCount,
      toward,
      sent: sentCount,
      ignored: ignoredCount,
      delay: avgDelay,
      worst: brainCmds.length ? Math.max(...brainCmds.map((c) => c.delay)) : latency,
      at: new Date(),
      wearer: session?.wearer ?? "W-01",
      seed: usedSeed.current,
      // RUN-01: the setup this test ran with
      setup: {
        speed: used.speed,
        noisyUsed: trials.filter((t) => t.noisy && t.use).length,
        noisyTotal: trials.filter((t) => t.noisy).length,
        headset: headset?.name ?? "—",
        sensors: headset ? (signal === "good" ? `${headset.count} of ${headset.count} good` : `${headset.count - 1} of ${headset.count} good`) : "—",
      },
    };
    // saved at once, so leaving during "Saving…" loses nothing; the summary follows a moment later
    setSaved(r);
    onSave(r);
    onLast({ rounds, stopped, saved: r, settings: used });
    setSaving(true);
    timer.current = window.setTimeout(
      () => {
        setSaving(false);
        setPhase("saved");
      },
      500 + Math.random() * 400,
    );
  };
  /** iteration 4: drop the unsaved last test (from the warning before a new one) */
  const discard = () => {
    setRounds([]);
    setStopped(false);
    setSaved(null);
    setRan(null);
    setShowTargets(false);
    onLast(null);
  };
  /** RUN-01: optional notes, added to the saved test */
  const note = (patch: { cap?: string; felt?: string }) => {
    if (!saved || !saved.setup) return;
    const r = { ...saved, setup: { ...saved.setup, ...patch } };
    setSaved(r);
    onSave(r);
    onLast({ rounds, stopped, saved: r, settings: ran ?? settings });
  };

  // a live test needs an up-to-date profile (L1) and a connected headset (L2)
  if (phase !== "saved" && phase !== "done" && !model)
    return (
      <Blocked
        n={6}
        title="Test and improve"
        text={`A live test needs a trained ${W.profile}, and none is in use yet. Train one first.`}
        action={`Go to ${W.w("Train model", "Train model")}`}
        onAction={onTrain}
      />
    );
  if (phase !== "saved" && phase !== "done" && !headset)
    return (
      <Blocked n={6} title="Test and improve" text="A live test needs a live signal. Connect the headset again, then come back." action="Go to Connect headset" onAction={onConnect} />
    );

  // RES-02 / LIVE-05: the saved test's summary, and what to do next
  if (phase === "saved" && saved) {
    const s = saved.setup;
    const rows: [string, ReactNode][] = [
      [W.Profile, model && model.version === saved.model ? <>v{saved.model} · <Score accuracy={saved.accuracy} short /></> : `v${saved.model} · ${Math.round(saved.accuracy * 100)}%`],
      // iteration 4: one fact per row, guessing as the baseline (as on Train profile and the test's result)
      // iteration 5: guessing on the same row as the result, the setup on one row (6 rows, was 8)
      [
        "Targets reached",
        `${saved.hits} of ${saved.targets}${saved.stopped ? " tried, stopped early" : ""}${saved.targets >= MIN_FOR_CHANCE ? ` · ${W.w("guessing", "chance")}: about ${chanceOf(saved.targets)}` : ""}`,
      ],
      [`Training ${W.tries}`, `${saved.tries}${s ? ` · noisy ${W.tries} ${s.noisyUsed ? `included: ${s.noisyUsed} of ${s.noisyTotal}` : `left out (${s.noisyTotal})`}` : ""}`],
      ["Only act when sure", <Minimum key="m" threshold={saved.threshold}>{Math.round(saved.threshold * 100)}%</Minimum>],
      ["Setup", s ? `${s.speed[0].toUpperCase()}${s.speed.slice(1)} dot · ${s.headset}, ${s.sensors}` : "—"],
      ["When", <When key="w" d={saved.at} />],
    ];
    return (
      <>
        <div className="flex flex-1 flex-col gap-6 short:gap-5">
          <StepHeader
            n={6}
            title={`${runName(saved, W.tech)} saved`}
            // iteration 4: two short lines, as on the other steps
            lead={`Saved in “${project?.name ?? "this project"}” with every command, the ${W.profile} version and the settings.`}
          />
          <div className={WORK_SIDE}>
            <Card className="relative flex flex-col">
              <Marker n={9} />
              <CardHeader
                title="What was saved"
                right={
                  saved.stopped ? (
                    <Badge tone="warn">Stopped early · no verdict</Badge>
                  ) : (
                    <Badge tone={v.tone === "good" ? "blue" : v.tone === "fair" ? "warn" : "bad"}>{v.title}</Badge>
                  )
                }
              />
              <dl className="flex flex-col divide-y divide-raised">
                {rows.map(([k, val]) => (
                  <div key={k} className="grid grid-cols-[180px_1fr] gap-4 px-5 py-2.5 text-[16px]">
                    <dt className="text-muted">{k}</dt>
                    <dd className="text-bone">{val}</dd>
                  </div>
                ))}
              </dl>
              {/* RUN-01: optional notes, saved with the test; iteration 5: folded, they're optional */}
              <div className="border-t border-raised px-5 py-3">
              <MoreDetails label="Add notes: cap placement, how the wearer felt">
              <div className="grid grid-cols-1 gap-4 pt-1 lg:grid-cols-2">
                <label className="flex flex-col gap-1.5 text-[16px] text-bone">
                  Cap placement notes <span className="text-[14px] font-normal text-muted">Optional</span>
                  <textarea
                    rows={2}
                    maxLength={200}
                    defaultValue={s?.cap ?? ""}
                    onBlur={(e) => note({ cap: e.target.value.trim() || undefined })}
                    placeholder="For example: Cz 1 cm forward, extra gel at C4"
                    className="resize-none rounded-lg border border-divider bg-surface px-3 py-2 text-[15px] text-bone outline-none placeholder:text-dim focus:border-pulse"
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-[16px] text-bone">
                  How the wearer felt <span className="text-[14px] font-normal text-muted">Optional</span>
                  <textarea
                    rows={2}
                    maxLength={200}
                    defaultValue={s?.felt ?? ""}
                    onBlur={(e) => note({ felt: e.target.value.trim() || undefined })}
                    placeholder="For example: a bit tired after the second batch"
                    className="resize-none rounded-lg border border-divider bg-surface px-3 py-2 text-[15px] text-bone outline-none placeholder:text-dim focus:border-pulse"
                  />
                </label>
              </div>
              </MoreDetails>
              </div>
            </Card>

            <Card className="flex flex-col">
              <CardHeader title="What next" />
              <div className="flex flex-col divide-y divide-raised">
                {/* iteration 5: "Test again" and "Compare" are the two buttons at the bottom; only what they don't cover stays here */}
                <NextAction title={`Record more and retrain`} text={`Add ${W.tries}, then train a new ${W.profile} version.`} action="Record more" onClick={onRecordMore} />
                {/* iteration 5: Export works (D3 / RES-06 had it disabled): the same menu as on Test results */}
                <div className="flex items-center gap-4 px-5 py-3">
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-[16px] text-bone">Export</span>
                    <span className="text-[15px] text-muted">
                      {W.w(`${W.Result}s as a spreadsheet, or the whole project.`, "Runs as CSV, or the project as JSON.")}
                    </span>
                  </span>
                  <ExportMenu data={exportData} look="button" className={NEXT_W} />
                </div>
              </div>
              {/* iteration 5: "Next time, with the same wearer" moved to Set up → Technical details (the template), as it's
                  about the next session, not this test. The link reads left-aligned, like the text above it */}
              <div className="mt-auto border-t border-raised px-5 py-3">
                <button type="button" onClick={onExample} className="text-left text-[16px] text-pulse hover:underline">
                  What a researcher could build with it: the hand rehab example →
                </button>
              </div>
            </Card>
          </div>
        </div>
        <StepFooter status={<span className="flex items-center gap-2 text-pulse"><CheckIcon /> Saved.</span>}>
          <Button variant="secondary" onClick={onResults}>
            Compare in {W.w("Test results", "Runs")}
          </Button>
          <Button onClick={() => setPhase("ready")}>
            Test again <ArrowIcon />
          </Button>
        </StepFooter>
      </>
    );
  }

  return (
    <>
      <div className="flex flex-1 flex-col gap-6 short:gap-5">
        <StepHeader
          n={6}
          title="Test and improve"
          // iteration 5: one line
          lead={W.w(`Test the ${W.profile} live. You can pause or take over at any moment.`, "Run a closed-loop online test; pause or override at any moment.")}
        />
        {/* G-09 */}

        {phase === "ready" && (
          <>
            {/* iteration 5: a model only works for the person it was trained on */}
            {model?.wearer && session?.wearer && model.wearer !== session.wearer && (
              <div role="alert" className="flex items-center gap-4 rounded-lg border border-warn/40 bg-warn/[0.07] px-4 py-2.5">
                <AlertIcon className="h-5 w-5 shrink-0 text-warn" />
                <p className="min-w-0 flex-1 text-[16px] text-soft">
                  <span className="font-medium text-bone">
                    {W.Profile} v{model.version} was trained on {model.wearer}, not {session.wearer}.
                  </span>{" "}
                  It won&apos;t work for another person: train a {W.profile} for {session.wearer} first.
                </p>
                <Button size="sm" variant="secondary" onClick={onTrain}>
                  Train for {session.wearer}
                </Button>
              </div>
            )}
            {last && !last.saved && (
              <div role="status" className="flex items-center gap-4 rounded-lg border border-warn/40 bg-warn/[0.07] px-4 py-2.5">
                <AlertIcon className="h-5 w-5 shrink-0 text-warn" />
                <p className="min-w-0 flex-1 text-[16px] text-soft">Your last test isn&apos;t saved yet. Starting a new one replaces it.</p>
                {/* iteration 4: or let it go now, so the warning goes too */}
                <Button size="sm" variant="secondary" onClick={discard}>
                  Discard it
                </Button>
                <Button size="sm" variant="secondary" onClick={() => setPhase("done")}>
                  Back to it
                </Button>
              </div>
            )}
            {/* iteration 4: "Before you start" on the left, read first; the test settings on the right, both the same width */}
            <div className={HALVES}>
              <Card className="flex flex-col">
                <CardHeader title="Before you start" />
                <div className="flex flex-1 flex-col gap-4 p-5">
                  {/* LIVE-01: what the dot is */}
                  <ol className="flex flex-col gap-2 text-[16px] leading-[1.5] text-soft">
                    {[
                      "A target appears on the left or the right.",
                      `The wearer imagines squeezing that hand. Each command the ${W.profile} is sure about moves the dot one step.`,
                      "The dot stands for your app. Reach the target, and the next one appears.",
                    ].map((s, i) => (
                      <li key={s} className="flex gap-3">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-divider text-[14px] text-muted">{i + 1}</span>
                        {s}
                      </li>
                    ))}
                  </ol>
                  <div className="pointer-events-none" aria-hidden="true">
                    <Track pos={CENTER} goal={goalOf("LEFT")} state="intro" compact />
                  </div>
                  {/* LIVE-01, iteration 5: how to stop or take over, here instead of a card of its own */}
                  <div className="relative mt-auto flex flex-col gap-2 border-t border-raised pt-4 text-[15px] leading-[1.5] text-soft">
                    <Marker n={1} className="-left-8 top-3" />
                    <span className="flex items-center gap-2 font-medium text-bone">
                      <ShieldIcon /> You stay in control
                    </span>
                    <span>
                      <Kbd>Space</Kbd> or <span className="text-bone">Pause</span> stops all commands. <Kbd>←</Kbd> <Kbd>→</Kbd> move the dot yourself.
                    </span>
                  </div>
                </div>
              </Card>

              {/* iteration 5: both cards the same height; the settings card fills its column (it sat in a wrapper that
                  stretched while the card didn't) */}
              <div className="flex flex-col">
                {/* LIVE-04: the settings, pre-filled with the last values, before every test */}
                <Card className="flex flex-1 flex-col">
                  <CardHeader title="Test settings" right={previous && <Badge>Last: {runName(previous, W.tech)} · {previous.hits} of {previous.targets} reached</Badge>} />
                  <div className="flex flex-col gap-5 p-5 short:gap-4">
                    <Segmented
                      label="Targets"
                      value={String(targets)}
                      options={TARGET_COUNTS.map((n) => [String(n), String(n)])}
                      onChange={(v) => onTargets(Number(v))}
                      note={`${testTime(targets, output.speed)[0].toUpperCase()}${testTime(targets, output.speed).slice(1)}.`}
                    />
                    {/* the same block as on Send to an app: the title and value, one line, the slider */}
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-3">
                        <label htmlFor="test-gate" className="flex items-center gap-2 text-[16px] text-bone">
                          <ShieldIcon /> Only act when sure
                        </label>
                        <span className="font-mono text-[16px] text-safety">{pctT}%</span>
                      </div>
                      <p className="text-[15px] leading-[1.45] text-muted">
                        {W.w("Higher: fewer commands, fewer mistakes.", "Threshold on classifier probability. Higher: fewer false positives.")}
                      </p>
                      <MinimumSlider id="test-gate" value={pctT} onChange={(v) => onOutput({ ...output, threshold: v / 100 })} />
                    </div>
                    <Segmented
                      label="Dot speed"
                      value={output.speed}
                      options={(["slow", "normal", "fast"] as Speed[]).map((sp) => [sp, sp[0].toUpperCase() + sp.slice(1)])}
                      onChange={(sp) => onOutput({ ...output, speed: sp as Speed })}
                      note="Slower is easier to follow."
                    />
                    {output.target === "app" && (
                      <p className="text-[15px] text-muted">You chose your own app. Here a sample app stands in for it, so the test runs on the demo game with the same settings.</p>
                    )}
                  </div>
                </Card>
              </div>
            </div>
          </>
        )}

        {phase === "live" && game && target && (
          // iteration 5: the live test fills the screen down to the bottom bar; the game area takes the extra height
          <div className={`${WORK_SIDE} flex-1`}>
            <Card className="relative flex flex-col overflow-hidden">
              <div className="flex min-h-[56px] items-center gap-4 border-b border-raised px-5 py-2">
                <Badge tone={paused ? "muted" : "blue"}>
                  <Dot tone={paused ? "muted" : "blue"} pulse={!paused} /> {paused ? "Paused" : "Live"}
                </Badge>
                <span className="text-[16px] text-bone">
                  Target {game.round + 1} of {sides.length}
                </span>
                <span className="text-[15px] text-muted">· {hits + byHand} reached</span>
                {/* G-04: the pause is the app's primary button, not pink */}
                <Button size="sm" className="relative ml-auto" onClick={() => setPaused((p) => !p)}>
                  {paused ? <PlayIcon /> : <PauseIcon />}
                  <Marker n={1} className="-left-3 -top-2" />
                  {paused ? "Resume" : "Pause"}
                  <span className="rounded border border-white/40 px-1 font-mono text-[13px]">Space</span>
                </Button>
              </div>

              <div className="relative flex flex-1 flex-col items-center justify-center gap-6 px-6 py-6 short:gap-5 short:py-4">
                <Marker n={2} className="left-4 top-4" />
                <p className="text-center text-[20px] font-semibold text-bone" aria-live="polite">
                  {game.stage === "after"
                    ? rounds[game.round]?.result === "miss"
                      ? "Missed. Next target…"
                      : "Reached. Next target…"
                    : `Target on the ${target === "LEFT" ? "left" : "right"}: the wearer imagines their ${target === "LEFT" ? "left" : "right"} hand`}
                </p>
                <Track pos={game.pos} goal={goalOf(target)} state={game.stage === "after" ? (rounds[game.round]?.result === "miss" ? "miss" : "hit") : game.stage} />
                {/* LIVE-01 */}
                <p className="max-w-[60ch] text-center text-[15px] leading-[1.5] text-muted">
                  The dot is the app&apos;s output: it moves only on commands <span className="text-safety">at least {pctT}% sure</span>.
                  <br />
                  Press{" "}
                  <span className="whitespace-nowrap">
                    <Kbd>←</Kbd> <Kbd>→</Kbd>
                  </span>{" "}
                  to move it yourself.
                </p>
              </div>

              {/* point 11: the wearer's live signal. Iteration 5: under the game, the card's full width, no label; a
                  warning only when a sensor needs checking */}
              <div className="relative mt-auto border-t border-raised bg-void/30 px-5 py-3 short:py-2">
                <Marker n={7} className="-left-3 top-1" />
                {signal !== "good" && <p className="mb-1.5 text-[14px] text-warn">Check a sensor: the signal isn&apos;t good.</p>}
                <div className="relative h-[100px] overflow-hidden rounded-md border border-raised bg-void/50 short:h-[84px]" aria-label="The wearer's live signal">
                  {!paused && !lost && <EegCanvas labels={liveLabels} names={names} seconds={3} artifact={W.w("BLINK", "ARTIFACT")} />}
                </div>
              </div>

              {paused && (
                <div className="absolute inset-x-0 bottom-0 top-[57px] z-10 flex flex-col items-center justify-center gap-4 bg-carbon/85 backdrop-blur-sm" role="status">
                  <span className="flex items-center gap-2 text-[20px] font-semibold text-bone">
                    <PauseIcon className="h-5 w-5 text-pulse" /> Paused
                  </span>
                  <span className="text-[16px] text-soft">Nothing is sent to the app. The arrow keys are off too.</span>
                  <Button onClick={() => setPaused(false)}>Resume</Button>
                </div>
              )}
              {lost && !paused && (
                // point 12: the headset disconnected during the live test
                <div className="absolute inset-x-0 bottom-0 top-[57px] flex flex-col items-center justify-center gap-4 bg-carbon/85 backdrop-blur-sm" role="alert">
                  <span className="flex items-center gap-2 text-[20px] font-semibold text-bone">
                    <AlertIcon className="h-5 w-5 text-warn" /> The headset disconnected
                  </span>
                  <span className="text-[16px] text-soft">The output is paused: nothing is sent.</span>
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
                {feed.length === 0 && <li className="px-5 py-4 text-[15px] text-muted">Waiting for a command…</li>}
              </ol>
            </Card>
          </div>
        )}

        {phase === "done" && (
          // iteration 5: "Show every target" opens over this whole area (the cards and the list's own card), at its size
          <div className="relative flex flex-col gap-5 short:gap-4">
            {/* iteration 4: built like Train profile's result, to scan: each card a question, the number alone, short rows,
                then the verdict with the checks behind it (it was a banner above two paragraphs) */}
            <div className="grid grid-cols-1 items-stretch gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_minmax(0,1fr)]" inert={showTargets}>
              <Card className="relative flex flex-col gap-4 p-5">
                <span className="text-[15px] font-medium text-bone">{W.w("How many targets did it reach?", "Targets reached")}</span>
                <span className="flex flex-col">
                  <span className="whitespace-nowrap text-[30px] font-semibold leading-[1.1] tracking-[-0.02em] text-pulse">
                    {hits} of {tried}
                  </span>
                  <span className="text-[15px] text-muted">{W.w("with brain commands", "by decoded commands")}</span>
                </span>
                {/* LIVE-02: guessing is the baseline row, as on Train profile */}
                {/* iteration 5: three rows; the offline score and the rest are in Technical details */}
                <Rows
                  rows={[
                    ...(stopped ? ([[W.w("Targets tried", "Targets"), `${tried} of ${rounds.length}, stopped early`]] as [ReactNode, ReactNode][]) : []),
                    [W.w("Reached by hand", "Manual (operator)"), String(byHand)],
                    [W.w("Missed", "Missed"), String(misses)],
                    [W.w("Baseline: pure guessing", "Chance level"), tried >= MIN_FOR_CHANCE ? `about ${chance} of ${tried}` : W.w("too few to tell", "n too small")],
                  ]}
                />
                <Hint className="mt-auto text-[14px] leading-[1.45] text-muted">Missed: not reached within {MAX_CMDS} commands.</Hint>
              </Card>

              <Card className="relative flex flex-col gap-4 p-5">
                <span className="text-[15px] font-medium text-bone">{W.w("Did the commands go the right way?", "Online command accuracy")}</span>
                <span className="flex flex-col">
                  <span className="whitespace-nowrap text-[30px] font-semibold leading-[1.1] tracking-[-0.02em] text-pulse">
                    {toward} of {sentCount}
                  </span>
                  <span className="text-[15px] text-muted">{W.w("sent commands went toward the target", "sent commands correct")}</span>
                </span>
                {/* the colours of "Each target" below: blue toward, red away, amber ignored */}
                <Rows
                  rows={[
                    [<><Dot tone="blue" /> {W.w("Toward the target", "Correct")}</>, String(toward)],
                    [<><Dot tone="bad" /> {W.w("Away from the target", "Wrong")}</>, String(wrongCount)],
                    [<><Dot tone="warn" /> {W.w("Ignored, not sent", "Gated, not sent")}</>, String(ignoredCount)],
                  ]}
                />
                {wrongCount > 0 && (
                  <p className="mt-auto flex items-start gap-2 text-[15px] leading-[1.45] text-warn">
                    <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      {wrongCount} moved it the wrong way. <span className="text-soft">Raise the minimum to ignore more.</span>
                    </span>
                  </p>
                )}
              </Card>

              {/* point 11: the verdict and the checks behind it; none if the test was stopped early */}
              {(() => {
                const good = !stopped && v.tone === "good";
                const amber = stopped || v.tone === "fair";
                const checks: [boolean, string][] = [
                  [tried > 0 && hits >= tried * 0.8, W.w("Reached at least 8 of 10 targets", "80%+ of targets reached")],
                  ...(tried >= MIN_FOR_CHANCE ? ([[hits > chance, W.w("Better than guessing", "Above chance")]] as [boolean, string][]) : []),
                  ...(stopped ? ([[false, `Stopped after ${tried} of ${rounds.length} targets: run the whole test for a verdict`]] as [boolean, string][]) : []),
                ];
                return (
                  <Card className={`relative flex flex-col gap-3 p-5 ${good ? "border-neural/50 bg-neural/[0.07]" : amber ? "border-warn/40 bg-warn/[0.06]" : "border-bad/40 bg-bad/[0.06]"}`}>
                    <Marker n={4} />
                    <span className="text-[15px] font-medium text-bone">{W.w("Can you use it?", "Verdict")}</span>
                    <span
                      role="status"
                      className={`flex items-center gap-2 text-[26px] font-semibold leading-[1.3] tracking-[-0.02em] ${good ? "text-pulse" : amber ? "text-warn" : "text-bad"}`}
                    >
                      {good ? <CheckIcon className="h-7 w-7" /> : <AlertIcon className="h-7 w-7" />}
                      {stopped ? "Can't tell yet" : v.title}
                    </span>
                    {/* a check when met, an amber warning when not */}
                    <ul className="flex flex-col gap-2 text-[15px] leading-[1.4]">
                      {checks.map(([ok, text]) => (
                        <li key={text} className={`flex items-start gap-2 ${ok ? "text-soft" : "text-warn"}`}>
                          {ok ? <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-pulse" /> : <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />}
                          <span>{text}</span>
                        </li>
                      ))}
                    </ul>
                    {/* what to do next, as a hint under the checks */}
                    {!stopped && (v.tone !== "good" || usedTries < RECOMMENDED_TRIES) && (
                      <p className="flex items-start gap-2 text-[15px] leading-[1.4] text-muted">
                        <InfoIcon className="mt-0.5 h-4 w-4 shrink-0" />
                        {v.tone === "good"
                          ? W.w(
                              `Everyday use: ${RECOMMENDED_TRIES - usedTries} more ${W.tries} (${usedTries} of ${RECOMMENDED_TRIES})`,
                              `Regular use: ${RECOMMENDED_TRIES - usedTries} more trials (${usedTries}/${RECOMMENDED_TRIES})`,
                            )
                          : v.tone === "fair"
                            ? `Record more ${W.tries}, then retrain.`
                            : "Check the headset fit, then retrain."}
                      </p>
                    )}
                    {/* iteration 5: "Record more and retrain" lives here now (it was a card of its own under the results) */}
                    {!stopped && v.tone !== "poor" && (v.tone !== "good" || usedTries < RECOMMENDED_TRIES) && (
                      <Button size="sm" variant="secondary" onClick={onRecordMore} className="mt-auto self-start">
                        Record more
                      </Button>
                    )}
                    {!stopped && v.tone === "poor" && (
                      <Button size="sm" variant="secondary" onClick={onConnect} className="mt-auto self-start">
                        Check the fit
                      </Button>
                    )}
                  </Card>
                );
              })()}
            </div>

            <Card className="relative flex flex-col">
              <Marker n={5} />
              <TargetsHeader title={`Each target: what you expected, what the ${W.profile} did`} />
              <div className="px-5 py-3" inert={showTargets}>
                <FoldButton ref={showTargetsBtn} open={false} onClick={() => setShowTargets(true)} controls="every-target" label="Show every target" />
              </div>
            </Card>

            {showTargets && (
              <div
                className="absolute inset-0 z-10 flex flex-col overflow-hidden rounded-xl border border-raised bg-carbon shadow-[0_-12px_32px_rgb(0_0_0/0.35)]"
                onKeyDown={(e) => e.key === "Escape" && setShowTargets(false)}
              >
                <div className="flex min-h-0 flex-1 flex-col bg-surface/50">
                  <TargetsHeader title={`Each target: what you expected, what the ${W.profile} did`} />
                  <div className="px-5 pt-3">
                    <FoldButton ref={hideTargets} open onClick={() => setShowTargets(false)} controls="every-target" label="Hide details" />
                  </div>
                  <ol id="every-target" className="grid min-h-0 flex-1 grid-cols-1 content-start gap-x-8 overflow-y-auto px-5 pb-3 pt-1 xl:grid-cols-2">
                    {rounds.map((r, i) => (
                      <li key={i} className="flex items-center gap-3 border-b border-raised py-1.5 text-[16px]">
                        <span className="w-[84px] whitespace-nowrap font-mono text-[14px] text-muted">Target {i + 1}</span>
                        <span className="w-14 font-mono text-[14px] text-soft">{r.target}</span>
                        <span className="flex flex-1 flex-wrap gap-1">
                          {r.cmds.map((c) => (
                            <Chip key={c.id} c={c} tech={W.tech} />
                          ))}
                        </span>
                        <span className={`flex items-center gap-1.5 ${r.result === "hit" ? "text-pulse" : r.result === "manual" ? "text-soft" : r.result === "miss" ? "text-warn" : "text-dim"}`}>
                          {r.result === "hit" ? <CheckIcon className="h-3.5 w-3.5" /> : r.result === "miss" ? <AlertIcon className="h-3.5 w-3.5" /> : null}
                          {r.result === "hit" ? "Reached" : r.result === "manual" ? "By hand" : r.result === "miss" ? "Missed" : "Not tried"}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {phase === "ready" && (
        <StepFooter
          status={
            // iteration 4: as on Send to an app: the shield leads, the minimum stays pink
            <span className="flex items-center gap-2">
              <ShieldIcon />
              <span>
                The test takes {testTime(targets, output.speed)}. The dot moves only when Silvia is{" "}
                <span className="text-safety">{pctT >= 100 ? "100% sure" : `at least ${pctT}% sure`}</span>.
              </span>
            </span>
          }
        >
          <Button onClick={start}>
            Start test <ArrowIcon />
          </Button>
        </StepFooter>
      )}
      {phase === "live" && (
        <StepFooter
          status={
            <span className="flex items-center gap-2">
              {paused ? <PauseIcon className="h-4 w-4 shrink-0 text-pulse" /> : <Dot tone="blue" pulse />}
              {paused ? "Paused. Nothing is sent." : "Testing live. Press Space or Pause to stop all commands."}
            </span>
          }
        >
          <Button variant="secondary" onClick={end}>
            Stop test
          </Button>
        </StepFooter>
      )}
      {phase === "done" && (
        <StepFooter status={W.w(`Save it to compare it with other tests.`, "Save the run to compare it with others.")}>
          <Button variant="secondary" onClick={() => setPhase("ready")} disabled={saving}>
            Run another test
          </Button>
          <Button onClick={save} loading={saving} disabled={tried === 0 || !!saved} className="relative">
            <Marker n={6} className="-right-3 -top-3" />
            {saving ? "Saving…" : `Save ${W.result}`}
          </Button>
        </StepFooter>
      )}
    </>
  );
}

/** a time shown in the browser only (the server's clock and locale may differ) */
function When({ d }: { d: Date }) {
  const [text, setText] = useState("");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the browser's locale, after hydration
    setText(d.toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }));
  }, [d]);
  return <>{text}</>;
}

/** iteration 5: the buttons in "What next" share one width (Record more, Export) */
const NEXT_W = "w-[136px]";

function NextAction({ title, text, action, onClick, primary = false }: { title: string; text: string; action: string; onClick: () => void; primary?: boolean }) {
  return (
    <div className="flex items-center gap-4 px-5 py-3">
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[16px] text-bone">{title}</span>
        <span className="text-[15px] text-muted">{text}</span>
      </span>
      <Button size="sm" variant={primary ? "primary" : "secondary"} onClick={onClick} className={NEXT_W}>
        {action}
      </Button>
    </div>
  );
}

/** the per-target card's title bar, with the colour key */
function TargetsHeader({ title }: { title: string }) {
  return (
    <CardHeader
      title={title}
      right={
        <span className="flex items-center gap-3 text-[14px] text-muted">
          <span className="flex items-center gap-1.5">
            <Dot tone="blue" /> toward
          </span>
          <span className="flex items-center gap-1.5">
            <Dot tone="bad" /> away
          </span>
          <span className="flex items-center gap-1.5">
            <Dot tone="warn" /> ignored
          </span>
        </span>
      }
    />
  );
}

/** looks like "More details" (a blue link with a turning chevron), for a fold this screen opens itself */
function FoldButton({ open, onClick, controls, label, ref }: { open: boolean; onClick: () => void; controls: string; label: string; ref?: Ref<HTMLButtonElement> }) {
  return (
    <button
      ref={ref}
      type="button"
      aria-expanded={open}
      aria-controls={controls}
      onClick={onClick}
      className="inline-flex items-center gap-1.5 text-[16px] text-pulse hover:underline"
    >
      <span aria-hidden="true" className={`inline-block transition-transform ${open ? "rotate-90" : ""}`}>
        ›
      </span>
      {label}
    </button>
  );
}


function Segmented({ label, value, options, onChange, note }: { label: string; value: string; options: [string, string][]; onChange: (v: string) => void; note?: string }) {
  return (
    <fieldset className="flex flex-wrap items-center gap-3">
      <legend className="sr-only">{label}</legend>
      <span className="w-[130px] text-[16px] text-bone" aria-hidden="true">
        {label}
      </span>
      <span className="flex gap-1 rounded-lg border border-raised p-0.5">
        {options.map(([v, text]) => (
          <label
            key={v}
            className={`cursor-pointer rounded-md px-3 py-1 text-[15px] transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-pulse ${
              value === v ? "bg-raised text-bone" : "text-muted hover:text-soft"
            }`}
          >
            <input type="radio" name={label} checked={value === v} onChange={() => onChange(v)} className="sr-only" />
            {text}
          </label>
        ))}
      </span>
      {note && <span className="text-[15px] text-muted">{note}</span>}
    </fieldset>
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
        className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-pulse transition-[left] duration-300 ease-out ${compact ? "h-5 w-5" : "h-8 w-8 short:h-7 short:w-7"}`}
        style={{ left: x(pos) }}
      />
    </div>
  );
}

/** point 3: a command's sureness is grey; the safety minimum it's held against is the accent */
function FeedRow({ c, threshold }: { c: Cmd & { target: Cue }; threshold: number }) {
  const text =
    c.outcome === "manual" ? (
      `You moved it ${c.dir < 0 ? "left" : "right"}`
    ) : c.outcome === "ignored" ? (
      c.conf * 100 < threshold ? (
        `Ignored, under ${threshold}%`
      ) : (
        "Ignored: set to do nothing"
      )
    ) : c.outcome === "moved" ? (
      "Toward the target"
    ) : (
      "Away from the target"
    );
  // iteration 4: the colours of Send to an app: blue toward, amber ignored; a wrong move is red
  const tone = c.outcome === "moved" ? "text-pulse" : c.outcome === "wrong" ? "text-bad" : c.outcome === "manual" ? "text-bone" : "text-warn";
  return (
    <li className="proto-in flex items-center gap-3 border-b border-raised px-5 py-2 text-[16px] last:border-b-0">
      <span className="w-14 font-mono text-[14px] text-soft">{c.cue ?? "HAND"}</span>
      {c.outcome === "manual" ? <span className="w-[84px] font-mono text-[14px] text-muted">—</span> : <Sure conf={c.conf} className="w-[84px] text-[14px]" />}
      <span className={`ml-auto whitespace-nowrap text-right ${tone}`}>{text}</span>
    </li>
  );
}

function Chip({ c, tech }: { c: Cmd; tech: boolean }) {
  const cls =
    c.outcome === "moved"
      ? "border-neural/50 bg-neural/15 text-pulse"
      : c.outcome === "wrong"
        ? "border-bad/50 bg-bad/10 text-bad"
        : c.outcome === "manual"
          ? "border-divider bg-raised text-bone"
          : "border-warn/40 bg-warn/[0.06] text-warn";
  const sure = `${Math.floor(c.conf * 100)}%`;
  // Plain hides the % in a tooltip (the clarity review, finding 12)
  const label = c.outcome === "manual" ? "hand" : tech ? sure : null;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[14px] ${cls}`}
      title={`${c.cue ?? "By hand"}${c.outcome === "manual" ? "" : ` · ${sure} sure`}${c.outcome === "ignored" ? " · ignored" : ""}`}
    >
      {c.dir < 0 ? "←" : c.dir > 0 ? "→" : "·"}
      {label && <span className={c.outcome === "manual" ? "" : "text-muted"}>{label}</span>}
    </span>
  );
}

function Kbd({ children }: { children: string }) {
  return <kbd className="rounded border border-divider bg-surface px-1.5 py-0.5 font-mono text-[14px] text-bone">{children}</kbd>;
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

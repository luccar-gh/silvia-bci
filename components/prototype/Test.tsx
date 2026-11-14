"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { SPEED_MS, type Cue, type Headset, type Model, type Output, type Project, type Run, type Session } from "./model";
import { AlertIcon, ArrowIcon, Badge, Button, Card, CardHeader, CheckIcon, Dot, Stat, StepFooter, StepHeader, TILES, WORK_SIDE } from "./ui";
import { Blocked, ShieldIcon } from "./Send";
import { Marker } from "./notes";

/**
 * Step 6 · TEST AND IMPROVE (story map v2)
 * - Run a supervised test and watch my brain commands move the app.
 * - [Safety] Pause or override the output at any moment so I stay in control.
 * - After the run, check each command against what I expected.
 * - Save the data, model and settings so I can repeat the run.
 * The demo game: a dot moves along a track; reach the target two steps away.
 */

const SIDES: Cue[] = ["LEFT", "RIGHT", "RIGHT", "LEFT", "RIGHT", "LEFT", "LEFT", "RIGHT", "LEFT", "RIGHT"];
const SLOTS = 7;
const CENTER = 3;
/** commands allowed per target (L6): with the 75% safety gate, an 83% model reaches about 8 of 10 targets, a 92% one 9 of 10 */
const MAX_CMDS = 5;
/**
 * Every run starts from the same seed, so a test session is repeatable. 1562 was chosen
 * by simulating this loop: the first three targets are always reached (the old seed, 11,
 * missed the very first one); with the default 75% gate an 83% model reaches 8 of 10;
 * and a better model or a looser gate never reaches fewer targets.
 */
const SEED = 1562;
const TIMING = { intro: 1100, run: 800, after: 1100 } as const;

type Outcome = "moved" | "wrong" | "ignored" | "manual";
type Cmd = { id: number; cue: Cue | null; conf: number; outcome: Outcome; dir: number; delay: number };
type Round = { target: Cue; cmds: Cmd[]; result: "hit" | "miss" | "manual" | null };
type Game = { round: number; pos: number; stage: keyof typeof TIMING; n: number };
type Phase = "ready" | "live" | "done" | "finished";

const other = (c: Cue): Cue => (c === "LEFT" ? "RIGHT" : "LEFT");
const goalOf = (c: Cue) => CENTER + (c === "LEFT" ? -2 : 2);

export function Test({
  project,
  headset,
  onConnect,
  onTrain,
  session,
  model,
  output,
  paused,
  setPaused,
  onLive,
  onFirstCommand,
  run,
  onSave,
  onRecordMore,
  onFinish,
}: {
  project: Project | null;
  headset: Headset | null;
  onConnect: () => void;
  onTrain: () => void;
  session: Session | null;
  model: Model | null;
  output: Output;
  paused: boolean;
  setPaused: (p: boolean | ((p: boolean) => boolean)) => void;
  onLive: (live: boolean) => void;
  onFirstCommand: () => void;
  run: Run | null;
  onSave: (r: Run) => void;
  onRecordMore: () => void;
  onFinish: () => void;
}) {
  const [phase, setPhase] = useState<Phase>("ready");
  const [game, setGame] = useState<Game | null>(null);
  const gameRef = useRef<Game | null>(null);
  useEffect(() => {
    gameRef.current = game;
  }, [game]);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [saving, setSaving] = useState(false);
  const [firstAt, setFirstAt] = useState<number | null>(null);
  const startedAt = useRef(0);
  const seed = useRef(SEED);
  const ids = useRef(0);
  /** brain commands so far: about 1 in 6 is wrong at ~83% accuracy, 1 in 10 at ~90% */
  const k = useRef(0);
  const rand = () => (seed.current = (seed.current * 9301 + 49297) % 233280) / 233280;
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // leaving the screen always switches the output off
  useEffect(() => () => onLive(false), [onLive]);

  const accuracy = model?.accuracy ?? 0.8;
  const latency = model?.latency ?? 165;

  const start = () => {
    seed.current = SEED;
    k.current = 0;
    setRounds(SIDES.map((target) => ({ target, cmds: [], result: null })));
    setGame({ round: 0, pos: CENTER, stage: "intro", n: 0 });
    setFirstAt(null);
    setSavedId(null);
    startedAt.current = performance.now();
    setPaused(false);
    setPhase("live");
    onLive(true);
  };

  const end = () => {
    setGame(null);
    setPhase("done");
    setPaused(false);
    onLive(false);
  };

  const addCmd = (round: number, cmd: Cmd, result?: Round["result"]) =>
    setRounds((rs) => rs.map((r, i) => (i === round ? { ...r, cmds: [...r.cmds, cmd], result: result ?? r.result } : r)));

  // the game loop: target appears → decoded commands arrive → reached or missed
  useEffect(() => {
    if (phase !== "live" || !game || paused) return;
    const id = window.setTimeout(() => {
      const target = SIDES[game.round];
      if (game.stage === "intro") return setGame({ ...game, stage: "run" });
      if (game.stage === "after") {
        if (game.round + 1 >= SIDES.length) return end();
        return setGame({ round: game.round + 1, pos: CENTER, stage: "intro", n: 0 });
      }
      // one decoded command
      const every = accuracy >= 0.9 ? 10 : accuracy >= 0.8 ? 6 : 4;
      const correct = k.current++ % every !== every - 2;
      const cue = correct ? target : other(target);
      const conf = correct ? 0.64 + rand() * 0.33 : 0.5 + rand() * 0.26;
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
    }, game.stage === "run" ? SPEED_MS[output.speed] : TIMING[game.stage]);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one step per game state; the helpers read the latest refs
  }, [phase, game, paused]);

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
  }, [phase, setPaused]);

  const save = () => {
    setSaving(true);
    timer.current = window.setTimeout(() => {
      const cmds = rounds.flatMap((r) => r.cmds).filter((c) => c.outcome !== "manual");
      const id = `run-${String((run ? Number(run.id.slice(4)) : 0) + 1).padStart(3, "0")}`;
      setSavedId(id);
      onSave({
        id,
        model: model?.version ?? 1,
        targets: rounds.length,
        hits: rounds.filter((r) => r.result === "hit").length,
        byHand: rounds.filter((r) => r.result === "manual").length,
        delay: cmds.length ? Math.round(cmds.reduce((s, c) => s + c.delay, 0) / cmds.length) : latency,
      });
      setSaving(false);
    }, 900);
  };

  const hits = rounds.filter((r) => r.result === "hit").length;
  const byHand = rounds.filter((r) => r.result === "manual").length;
  const misses = rounds.filter((r) => r.result === "miss").length;
  const brainCmds = rounds.flatMap((r) => r.cmds).filter((c) => c.outcome !== "manual");
  const avgDelay = brainCmds.length ? Math.round(brainCmds.reduce((s, c) => s + c.delay, 0) / brainCmds.length) : latency;
  const feed = rounds.flatMap((r, i) => r.cmds.map((c) => ({ ...c, round: i, target: r.target }))).slice(-7).reverse();
  const saved = savedId !== null;
  const target = game ? SIDES[game.round] : null;
  const pctT = Math.round(output.threshold * 100);

  // a live test needs an up-to-date model (L1) and a connected headset (L2)
  if (phase !== "finished" && !model)
    return (
      <Blocked
        n={6}
        title="Test and improve"
        text="The model is out of date because the recordings changed. Train it again before testing it live."
        action="Go to Train model"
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

  if (phase === "finished")
    return (
      <>
        <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-neural text-white shadow-[0_0_40px_rgba(37,99,235,0.5)]">
            <CheckIcon className="h-7 w-7" />
          </span>
          <h1 className="text-[30px] font-semibold tracking-[-0.02em] text-bone">You went through the whole flow</h1>
          <p className="max-w-[56ch] text-[16px] leading-[25px] text-muted">
            From a new project to a brain command that moved an app, with every step saved so it can be repeated.
          </p>
          <Card className="w-full max-w-[560px] text-left">
            <ul className="flex flex-col divide-y divide-raised text-[14.5px]">
              {[
                ["Project", project?.name ?? "—"],
                ["Recording", session ? `${session.participant} · ${session.trials.length} trials` : "—"],
                ["Model", model ? `v${model.version} · ${Math.round(model.accuracy * 100)}% accurate` : "—"],
                ["Run", run ? `${run.id} · ${run.hits} of ${run.targets} targets reached` : "—"],
              ].map(([k, v]) => (
                <li key={k} className="flex items-center justify-between gap-4 px-5 py-3">
                  <span className="text-muted">{k}</span>
                  <span className="text-bone">{v}</span>
                </li>
              ))}
            </ul>
          </Card>
          <div className="flex gap-3">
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
      <div className="flex flex-1 flex-col gap-8 short:gap-6">
        <StepHeader
          n={6}
          title="Test and improve"
          lead="Try the model live, then see what worked. You can pause or take over at any moment."
        />

        {phase === "ready" && (
          <div className={WORK_SIDE}>
            <Card className="flex flex-col">
              <CardHeader
                title="A short test: 10 targets"
                right={
                  run && (
                    <Badge>
                      Last run: {run.id} · {run.hits} of {run.targets} reached
                    </Badge>
                  )
                }
              />
              <div className="flex flex-1 flex-col gap-5 p-5">
              <ol className="flex flex-col gap-3 text-[15px] leading-[23px] text-soft">
                {[
                  "A target appears on the left or the right.",
                  "The participant imagines moving that hand. Each command the model is sure about moves the dot one step.",
                  "Reach the target in a few moves. Then the next one appears.",
                ].map((s, i) => (
                  <li key={s} className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-divider font-mono text-[11.5px] text-muted">
                      {i + 1}
                    </span>
                    {s}
                  </li>
                ))}
              </ol>
              <div className="pointer-events-none" aria-hidden="true">
                <Track pos={CENTER} goal={goalOf("LEFT")} state="intro" compact />
              </div>
              {output.target === "app" && (
                <p className="text-[13.5px] text-muted">
                  You chose your own app. In this prototype it isn&apos;t connected, so the test uses the demo game with the same settings.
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
                <li>Commands below {pctT}% sure are never sent.</li>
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

              <div className="relative flex flex-col items-center gap-6 px-6 py-8 short:py-6">
                <Marker n={2} className="left-4 top-4" />
                <p className="text-[20px] font-semibold text-bone" aria-live="polite">
                  {game.stage === "after"
                    ? rounds[game.round]?.result === "miss"
                      ? "Missed. Next target…"
                      : "Reached!"
                    : `Target on the ${target}: imagine moving your ${target === "LEFT" ? "left" : "right"} hand`}
                </p>
                <Track pos={game.pos} goal={goalOf(target)} state={game.stage === "after" ? (rounds[game.round]?.result === "miss" ? "miss" : "hit") : game.stage} />
                <p className="text-[13.5px] text-muted">
                  Only commands at least <span className="text-safety">{pctT}%</span> sure move the dot. Use <Kbd>←</Kbd> <Kbd>→</Kbd> to take
                  over.
                </p>
              </div>

              {paused && (
                <div className="absolute inset-x-0 bottom-0 top-[53px] flex flex-col items-center justify-center gap-4 bg-carbon/85 backdrop-blur-sm" role="status">
                  <span className="flex items-center gap-2 text-[20px] font-semibold text-bone">
                    <PauseIcon className="h-5 w-5 text-safety" /> Paused
                  </span>
                  <span className="text-[15px] text-soft">Nothing is sent to the app.</span>
                  <Button onClick={() => setPaused(false)}>Resume</Button>
                </div>
              )}
            </Card>

            <Card className="relative flex flex-col">
              <Marker n={3} />
              <CardHeader title="What the model sent" />
              <ol className="flex flex-col">
                {feed.map((c) => (
                  <FeedRow key={c.id} c={c} threshold={pctT} />
                ))}
                {feed.length === 0 && <li className="px-5 py-4 text-[13.5px] text-muted">Waiting for the first command…</li>}
              </ol>
            </Card>
          </div>
        )}

        {phase === "done" && (
          <div className="flex flex-col gap-6 short:gap-5">
            <div className={TILES}>
              <Stat
                label="Targets reached with brain commands"
                value={hits}
                unit={`of ${rounds.length || run?.targets}`}
                note={[byHand ? `${byHand} reached by hand.` : "", misses ? `${misses} missed.` : "", !byHand && !misses ? "None needed a hand." : ""].filter(Boolean).join(" ")}
              />
              <Stat label="Average delay" value={avgDelay} unit="ms" note="From the brain signal to the dot moving." />
              <Stat label="First brain command that moved the game" value={firstAt === null ? "—" : (firstAt / 1000).toFixed(1)} unit="s" note="After the test started." />
            </div>

            <Card className="relative flex flex-col">
              <Marker n={4} />
              <CardHeader
                title="Each target: what you expected, what the model did"
                right={
                <span className="flex items-center gap-3 font-mono text-[11.5px] text-muted">
                  <span className="flex items-center gap-1.5">
                    <Dot tone="blue" /> right way
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Dot tone="warn" /> wrong way
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Dot /> ignored
                  </span>
                </span>
                }
              />
              <ol className="grid grid-cols-1 gap-x-8 px-5 py-2 xl:grid-cols-2">
                {rounds.map((r, i) => (
                  <li key={i} className="flex items-center gap-3 border-b border-raised py-2 text-[13.5px] short:py-1.5 last:border-b-0 xl:[&:nth-last-child(2)]:border-b-0">
                    <span className="w-[76px] whitespace-nowrap font-mono text-[12px] text-muted">Target {i + 1}</span>
                    <span className="w-12 font-mono text-[12px] text-soft">{r.target}</span>
                    <span className="flex flex-1 flex-wrap gap-1">
                      {r.cmds.map((c) => (
                        <Chip key={c.id} c={c} />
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
                <CheckIcon /> Saved as {run?.id}: the data, model v{run?.model} and these settings.
              </span>
            ) : (
              "Save the run so you can repeat it, or record more and retrain."
            )
          }
        >
          <Button variant="ghost" onClick={onRecordMore}>
            Record more and retrain
          </Button>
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
              <Marker n={5} className="-right-3 -top-3" />
              {saving ? "Saving…" : "Save run"}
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
    <div className={`relative w-full max-w-[640px] ${compact ? "h-16" : "h-28 short:h-24"}`} role="img" aria-label={`The dot is at position ${pos + 1} of ${SLOTS}; the target is at ${goal + 1}`}>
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

/** a command's confidence in whole percent, rounded down: 74.9% shows as 74%, so an ignored command never reads as "75%" next to a 75% gate */
const percent = (conf: number) => Math.floor(conf * 100);

function FeedRow({ c, threshold }: { c: Cmd & { target: Cue }; threshold: number }) {
  const pct = percent(c.conf);
  const text =
    c.outcome === "manual"
      ? `You moved it ${c.dir < 0 ? "left" : "right"}`
      : c.outcome === "ignored"
        ? c.conf * 100 < threshold
          ? `Ignored, under ${threshold}%`
          : "Ignored, set to do nothing"
        : c.outcome === "moved"
          ? `Moved ${c.dir < 0 ? "left" : "right"}`
          : `Moved the wrong way`;
  const tone = c.outcome === "moved" ? "text-pulse" : c.outcome === "wrong" ? "text-warn" : c.outcome === "manual" ? "text-safety" : "text-muted";
  return (
    <li className="proto-in flex items-center gap-3 border-b border-raised px-5 py-2 text-[13px] last:border-b-0">
      <span className="w-12 font-mono text-[12px] text-soft">{c.cue ?? "HAND"}</span>
      <span className="w-14 font-mono text-[12px] text-muted">{c.outcome === "manual" ? "—" : `${pct}%`}</span>
      <span className={`ml-auto text-right ${tone}`}>{text}</span>
    </li>
  );
}

function Chip({ c }: { c: Cmd }) {
  const cls =
    c.outcome === "moved"
      ? "border-neural/50 bg-neural/15 text-pulse"
      : c.outcome === "wrong"
        ? "border-warn/50 bg-warn/10 text-warn"
        : c.outcome === "manual"
          ? "border-safety/50 bg-safety/10 text-safety"
          : "border-raised text-dim";
  const label = c.outcome === "manual" ? "hand" : `${percent(c.conf)}%`;
  return (
    <span className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[11px] ${cls}`} title={`${c.cue ?? "By hand"} · ${label}`}>
      {c.dir < 0 ? "←" : c.dir > 0 ? "→" : "·"} {label}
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

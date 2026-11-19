"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ForceMode, MODES, type Mode } from "@/lib/mode";
import { track } from "@/lib/analytics";
import {
  DEFAULT_OUTPUT,
  DEVICES,
  RESULTS,
  SEEDS,
  USE_CASE,
  STEPS,
  batch,
  simulateRun,
  stepName,
  trainModel,
  type Fault,
  type Headset,
  type Model,
  type Output,
  type Project,
  type Run,
  type Session,
  type Signal,
} from "./model";
import { Badge, Button, CheckIcon, LockIcon } from "./ui";
import { Marker, NotesPanel, NotesProvider } from "./notes";
import { Facilitator, type Clock } from "./Facilitator";
import { Welcome } from "./Welcome";
import { SetUp } from "./SetUp";
import { Connect } from "./Connect";
import { Record } from "./Record";
import { Train } from "./Train";
import { Send } from "./Send";
import { Test, PauseIcon } from "./Test";
import { Results } from "./Results";
import { UseCase } from "./UseCase";
import { Score, useWords } from "./words";
import { ThemeToggle } from "@/components/chrome/ThemeToggle";

/**
 * Open a step with everything before it already done, on sample data
 * (`?demo=4` opens Train profile with a project, a headset and 8 recorded tries;
 * `?demo=7` opens Test results with two saved tests and two profiles).
 * Used to show one screen quickly, and by scripts/flows.mjs.
 */
/** `?story=rehab`: the sample data follows one example, a rehab team training a profile for a patient after a stroke */
const STORIES = {
  rehab: { project: "Hand therapy after a stroke", wearer: "P-07" },
} as const;
export type Story = keyof typeof STORIES;

function seed(demo: number, story?: Story) {
  const names = story ? STORIES[story] : { project: "Left or right hand project", wearer: "W-01" };
  const n = Math.min(Math.max(Math.round(demo) || 1, 1), STEPS.length + 2) - 1;
  // ?demo=7 (Test results) and ?demo=8 (the example) open with two saved tests and two profiles
  const results = n >= RESULTS;
  // a first batch of 20 tries, enough for a first profile; Test results adds a second batch of 8
  const trials = results ? [...batch(0, 20), ...batch(20, 8)] : batch(0, 20);
  const session: Session | null = n >= 3 ? { wearer: names.wearer, access: "me", trials } : null;
  const profiles: Model[] = [];
  const runs: Run[] = [];
  if (n >= 4 && session) profiles.push({ ...trainModel(batch(0, 20), 1), at: new Date(Date.now() - 20 * 60_000) });
  if (results && session) {
    profiles.push({ ...trainModel(session.trials, 2, "update", 1), at: new Date(Date.now() - 6 * 60_000) });
    const at = Date.now();
    runs.push(simulateRun(profiles[0], DEFAULT_OUTPUT, SEEDS[0], { n: 1, wearer: names.wearer, at: new Date(at - 14 * 60_000) }));
    runs.push(simulateRun(profiles[1], DEFAULT_OUTPUT, SEEDS[1], { n: 2, wearer: names.wearer, at: new Date(at - 3 * 60_000) }));
  }
  return {
    step: n,
    done: STEPS.map((_, i) => i < n),
    project: n >= 1 ? ({ name: names.project, template: "hands" } as Project) : null,
    wearer: names.wearer,
    headset: n >= 2 ? DEVICES[0] : null,
    signal: (n >= 2 ? "good" : "none") as Signal,
    session,
    profiles,
    runs,
  };
}

/**
 * The Silvia app as a clickable prototype: a welcome screen, then a menu with the six
 * steps of user story map v2 and the saved test results, one screen per step, and the
 * chain under the top bar that shows what each link has produced.
 * `notes` turns the annotation layer on; `facilitator` shows the usability-test panel.
 */
export function Prototype({
  demo = 1,
  welcome = false,
  notes = false,
  facilitator = false,
  mode: initialMode = "plain",
  story,
}: {
  demo?: number;
  /** point 6: "How Silvia works" opens every visit that isn't a `?demo=` link */
  welcome?: boolean;
  notes?: boolean;
  facilitator?: boolean;
  mode?: Mode;
  story?: Story;
}) {
  const [init] = useState(() => seed(demo, story));
  const [mode, setMode] = useState<Mode>(initialMode);
  const [intro, setIntro] = useState(welcome);
  const [step, setStep] = useState(init.step);
  const [done, setDone] = useState<boolean[]>(init.done);
  const [project, setProject] = useState<Project | null>(init.project);
  const [headset, setHeadset] = useState<Headset | null>(init.headset);
  const [signal, setSignal] = useState<Signal>(init.signal);
  const [battery, setBattery] = useState<number | null>(null);
  const [lost, setLost] = useState(false);
  const [session, setSession] = useState<Session | null>(init.session);
  // every trained version stays (point 14); the newest is the one in use, unless new tries made it out of date
  const [profiles, setProfiles] = useState<Model[]>(init.profiles);
  const [model, setModel] = useState<Model | null>(init.profiles.at(-1) ?? null);
  const [output, setOutput] = useState<Output>(DEFAULT_OUTPUT);
  const [live, setLive] = useState(false);
  const [paused, setPaused] = useState(false);
  const [runs, setRuns] = useState<Run[]>(init.runs);
  // each new test takes the next checked seed, so reruns vary a little (point 14)
  const [tests, setTests] = useState(init.runs.length);
  // point 12: errors the facilitator arms; each shows once, where it would happen
  const [faults, setFaults] = useState<Fault[]>([]);
  const clearFault = useCallback((f: Fault) => setFaults((fs) => fs.filter((x) => x !== f)), []);
  // "I want this" on integrations that aren't available yet (counted, no personal data)
  const [requests, setRequests] = useState<string[]>([]);
  // headsets asked for that aren't listed
  const [headsetRequests, setHeadsetRequests] = useState<string[]>([]);
  const onRequest = useCallback(
    (id: string) => {
      if (!requests.includes(id)) track("proto_vote", { integration: id });
      setRequests((r) => (r.includes(id) ? r.filter((x) => x !== id) : [...r, id]));
    },
    [requests],
  );
  const [notesOn, setNotesOn] = useState(notes);
  // usability-test timings, in ms since the page loaded (performance.now())
  const [clock, setClock] = useState<Clock>(() => ({
    enter: STEPS.map((_, i) => (i === init.step && !welcome ? 0 : null)),
    done: STEPS.map(() => null),
    help: STEPS.map(() => false),
    cleanSignal: null,
    firstCommand: null,
  }));
  const mainRef = useRef<HTMLElement>(null);
  const router = useRouter();
  // L8: leaving in the middle of a recording or a live test asks first
  const [recording, setRecording] = useState(false);
  const [leaving, setLeaving] = useState<{ to: number | "site" } | null>(null);
  const busy = recording || live;
  useEffect(() => {
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [step]);

  // N shows or hides the notes (not while typing)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // L10: in a usability test (?test=1) only the switch changes the notes, so a participant can't by accident
      if (facilitator || e.key.toLowerCase() !== "n" || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName))) return;
      setNotesOn((v) => !v);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [facilitator]);

  const navigate = useCallback((i: number) => {
    const t = performance.now();
    setStep(i);
    setClock((c) => (c.enter[i] === null ? { ...c, enter: c.enter.map((v, k) => (k === i ? t : v)) } : c));
  }, []);

  const go = (i: number) => {
    if (busy && i !== step) {
      if (live) setPaused(true); // safety first: nothing is sent while you decide
      setLeaving({ to: i });
      return;
    }
    navigate(i);
  };
  const leave = () => {
    const to = leaving?.to;
    setLeaving(null);
    if (to === "site") router.push("/");
    else if (to !== undefined) navigate(to);
  };

  const mark = useCallback(
    (i: number, value: boolean) => {
      setDone((d) => d.map((v, k) => (k === i ? value : v)));
      if (!value || clock.done[i] !== null) return;
      const t = performance.now();
      setClock((c) => ({ ...c, done: c.done.map((v, k) => (k === i ? t : v)) }));
      const from = clock.enter[i] ?? 0;
      // L9: help counts live in the facilitator's "Copy results", not here (they're ticked after the step)
      track("proto_step", { step: STEPS[i].id, seconds: Math.round((t - from) / 1000) });
      if (i === STEPS.length - 1) track("proto_finish", { seconds: Math.round(t / 1000) });
    },
    [clock],
  );
  // Send and Test need a trained, up-to-date profile (L1); Test results are always open
  const unlocked = (i: number) => i === 0 || i >= RESULTS || ((done[i] || done[i - 1]) && (i < 4 || !!model));

  const onHeadset = useCallback(
    (h: Headset | null) => {
      setHeadset(h);
      setLost(false);
      if (!h) {
        setSignal("none");
        setBattery(null);
        mark(1, false);
      }
    },
    [mark],
  );
  const onSignal = useCallback((s: Signal) => {
    setSignal(s);
    if (s === "good") {
      const t = performance.now();
      setClock((c) => (c.cleanSignal === null ? { ...c, cleanSignal: t } : c));
    }
  }, []);
  const onModel = useCallback((m: Model) => {
    setModel(m);
    setProfiles((ps) => [...ps.filter((p) => p.version !== m.version), m]);
  }, []);
  const onFirstCommand = useCallback(() => {
    const t = performance.now();
    setClock((c) => (c.firstCommand === null ? { ...c, firstCommand: t } : c));
  }, []);
  // new tries don't make the profile out of date: they're tries it has never seen, to check it on (the data scientist review, finding 3)
  const onSession = (s: Session) => setSession(s);
  const unseen = model && session ? session.trials.filter((t) => t.use && !model.signature.split(",").includes(`${t.n}+`)) : [];
  const start = () => {
    setIntro(false);
    setClock((c) => ({ ...c, enter: c.enter.map((v, k) => (k === step && v === null ? performance.now() : v)) }));
  };

  let screen;
  if (step === 0)
    screen = (
      <SetUp
        project={project}
        onCreate={(p) => {
          setProject(p);
          mark(0, true);
          go(1);
        }}
      />
    );
  else if (step === 1)
    screen = (
      <Connect
        headset={headset}
        signal={signal}
        battery={battery}
        onBattery={setBattery}
        onHeadset={onHeadset}
        onSignal={onSignal}
        faults={faults}
        onFault={clearFault}
        requested={headsetRequests}
        wanted={requests}
        onWant={onRequest}
        onRequestHeadset={(r) => {
          // counted without the free text, so nothing personal can slip in
          track("proto_headset_request", { link: r.link, lsl: r.lsl });
          setHeadsetRequests((rs) => (rs.includes(r.name) ? rs : [...rs, r.name]));
        }}
        onNext={() => {
          mark(1, true);
          go(2);
        }}
      />
    );
  else if (step === 2)
    screen = (
      <Record
        headset={headset}
        onDisconnect={() => onHeadset(null)}
        signal={signal}
        session={session}
        onSession={onSession}
        onBusy={setRecording}
        onLost={setLost}
        faults={faults}
        onFault={clearFault}
        onConnect={() => go(1)}
        wearer={init.wearer}
        onNext={() => {
          mark(2, true);
          go(3);
        }}
      />
    );
  else if (step === 3)
    screen = (
      <Train
        session={session}
        model={model}
        unseen={unseen}
        nextVersion={(profiles.at(-1)?.version ?? 0) + 1}
        onModel={onModel}
        onRecordMore={() => go(2)}
        onNext={() => {
          mark(3, true);
          go(4);
        }}
      />
    );
  else if (step === 4)
    screen = (
      <Send
        model={model}
        session={session}
        onTrain={() => go(3)}
        output={output}
        onOutput={setOutput}
        requests={requests}
        onRequest={onRequest}
        onNext={() => {
          mark(4, true);
          go(5);
        }}
      />
    );
  else if (step === 5)
    screen = (
      <Test
        project={project}
        session={session}
        headset={headset}
        onConnect={() => go(1)}
        onTrain={() => go(3)}
        model={model}
        output={output}
        onSpeed={(speed) => setOutput((o) => ({ ...o, speed }))}
        paused={paused}
        setPaused={setPaused}
        onLive={setLive}
        onLost={setLost}
        faults={faults}
        onFault={clearFault}
        onFirstCommand={onFirstCommand}
        runs={runs}
        seed={SEEDS[tests % SEEDS.length]}
        onStart={() => setTests((t) => t + 1)}
        onSave={(r) => setRuns((rs) => [...rs, r])}
        onRecordMore={() => go(2)}
        onResults={() => go(RESULTS)}
        onExample={() => go(USE_CASE)}
        onFinish={() => mark(5, true)}
        onDone={() => mark(5, true)}
      />
    );
  else if (step === USE_CASE) screen = <UseCase model={model} output={output} onTest={() => go(5)} />;
  else
    screen = (
      <Results
        runs={runs}
        profiles={profiles}
        model={model}
        onUse={(v) => setModel(profiles.find((p) => p.version === v) ?? null)}
        wanted={requests}
        onWant={onRequest}
        canTest={unlocked(5)}
        onTest={() => go(5)}
      />
    );

  return (
    <ForceMode mode={mode}>
      <NotesProvider value={{ on: notesOn && !intro, step }}>
        <div className={`proto-root theme-app fixed inset-0 bg-carbon font-sans text-soft ${notesOn && !intro ? "notes-on" : ""}`}>
          {/* phones and small windows: the app is made for a computer next to the headset */}
          <div className="flex h-full flex-col items-center justify-center gap-5 px-6 text-center lg:hidden">
            <Wordmark />
            <p className="max-w-[34ch] text-[17px] leading-[27px] text-soft">
              The Silvia prototype is made for a laptop or desktop screen. Open this page on a computer.
            </p>
            <Link href="/" className="text-[15px] text-pulse underline-offset-4 hover:underline">
              Back to the Silvia website
            </Link>
          </div>

          <div className="hidden h-full flex-col lg:flex">
            <TopBar
              project={project}
              live={live}
              paused={paused}
              togglePause={() => setPaused((p) => !p)}
              notes={notesOn}
              toggleNotes={intro ? undefined : () => setNotesOn((v) => !v)}
              mode={mode}
              setMode={setMode}
              onLeaveSite={(e) => {
                if (!busy) return;
                e.preventDefault();
                if (live) setPaused(true);
                setLeaving({ to: "site" });
              }}
              extra={
                facilitator && (
                  <Facilitator
                    clock={clock}
                    done={done}
                    step={step}
                    setHelp={(i, v) => setClock((c) => ({ ...c, help: c.help.map((h, k) => (k === i ? v : h)) }))}
                    faults={faults}
                    setFault={(f, on) => setFaults((fs) => (on ? [...fs.filter((x) => x !== f), f] : fs.filter((x) => x !== f)))}
                  />
                )
              }
            />
            {intro ? (
              <main className="proto-main min-h-0 flex-1 overflow-y-auto" data-lenis-prevent>
                <Welcome onStart={start} />
              </main>
            ) : (
              <>
                <Chain
                  headset={headset}
                  signal={signal}
                  battery={battery}
                  lost={lost}
                  model={model}
                  unseen={unseen.length}
                  stale={!model && profiles.length > 0}
                  output={done[4] ? output : null}
                  live={live}
                  paused={paused}
                />
                <div className="flex min-h-0 flex-1">
                  <Menu step={step} done={done} unlocked={unlocked} go={go} compact={notesOn} needsModel={!model} results={runs.length} />
                  <main ref={mainRef} className="proto-main min-w-0 flex-1 overflow-y-auto" data-lenis-prevent>
                    <div key={step} className="proto-in mx-auto flex min-h-full max-w-[1120px] flex-col px-10 pt-7 short:pt-5">
                      {screen}
                    </div>
                  </main>
                  {notesOn && <NotesPanel step={step} />}
                </div>
              </>
            )}
          </div>
        </div>
        {leaving && <LeaveDialog what={live ? "test" : "recording"} onStay={() => setLeaving(null)} onLeave={leave} />}
      </NotesProvider>
    </ForceMode>
  );
}

/** L8: "Leave?" while a recording or a live test is running */
function LeaveDialog({ what, onStay, onLeave }: { what: "recording" | "test"; onStay: () => void; onLeave: () => void }) {
  const W = useWords();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onStay();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onStay]);
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="leave-title">
      <div className="proto-in w-[440px] rounded-xl border border-raised bg-surface p-6 shadow-[0_30px_80px_rgba(0,0,0,0.6)]">
        <h2 id="leave-title" className="text-[18px] font-semibold text-bone">
          {what === "recording" ? "Stop the recording?" : "Stop the live test?"}
        </h2>
        <p className="mt-2 text-[14.5px] leading-[22px] text-soft">
          {what === "recording"
            ? `If you leave now, the recording stops. The ${W.tries} recorded so far are kept.`
            : `The output is paused. If you leave now, the test stops and this ${W.result} isn't saved.`}
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={onLeave}>
            Leave
          </Button>
          <Button onClick={onStay} autoFocus>
            {what === "recording" ? "Keep recording" : "Stay on the test"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function Wordmark() {
  return (
    <span className="font-heavy text-[20px] font-black uppercase leading-none tracking-[-0.04em] text-bone">
      Silvia<span className="text-neural">.</span>
    </span>
  );
}

function TopBar({
  project,
  live,
  paused,
  togglePause,
  notes,
  toggleNotes,
  mode,
  setMode,
  extra,
  onLeaveSite,
}: {
  extra?: ReactNode;
  onLeaveSite: (e: React.MouseEvent) => void;
  project: Project | null;
  live: boolean;
  paused: boolean;
  togglePause: () => void;
  notes: boolean;
  /** none on the welcome screen: there is nothing to annotate yet */
  toggleNotes?: () => void;
  mode: Mode;
  setMode: (m: Mode) => void;
}) {
  return (
    <div className="flex h-14 shrink-0 items-center gap-4 border-b border-raised bg-void/60 px-5">
      <Wordmark />
      <span className="h-5 w-px bg-raised" aria-hidden="true" />
      <span className="truncate text-[14px] text-bone">{project ? project.name : "New project"}</span>
      <div className="ml-auto flex items-center gap-4">
        {extra}
        {/* the safety control: wherever you are, one click stops every command */}
        {live && (
          <button
            type="button"
            onClick={togglePause}
            className="relative inline-flex h-8 items-center gap-2 rounded-lg bg-safety px-3 text-[13px] font-semibold text-void transition-transform hover:brightness-110 active:translate-y-px"
          >
            <Marker n={1} step={5} className="-left-3 -top-2" />
            <PauseIcon className="h-3.5 w-3.5" />
            {paused ? "Output paused · Resume" : "Pause output"}
          </button>
        )}
        {/* point 2: plain words for everyone, or the technical ones */}
        <div role="group" aria-label="Words" className="flex rounded-lg border border-raised p-0.5 text-[12.5px]">
          {MODES.map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
              title={m === "plain" ? "Plain words for anyone" : "The usual BCI terms: trials, model, accuracy, sensor codes"}
              className={`rounded-md px-2.5 py-1 transition-colors ${mode === m ? "bg-raised text-bone" : "text-muted hover:text-soft"}`}
            >
              {m === "plain" ? "Plain" : "Technical"}
            </button>
          ))}
        </div>
        {toggleNotes && (
          <button
            type="button"
            role="switch"
            aria-checked={notes}
            onClick={toggleNotes}
            className="flex items-center gap-2 rounded-lg px-2 py-1 text-[13px] text-soft transition-colors hover:bg-raised/60"
          >
            <span className={`relative h-5 w-8 rounded-full border transition-colors ${notes ? "border-neural bg-neural" : "border-divider bg-raised"}`}>
              <span className={`absolute top-0.5 h-3.5 w-3.5 rounded-full bg-white transition-[left] duration-200 ${notes ? "left-[14px]" : "left-0.5"}`} />
            </span>
            Notes
            <kbd className="rounded border border-raised px-1 font-mono text-[11px] text-muted">N</kbd>
          </button>
        )}
        <ThemeToggle variant="app" />
        <Badge>Prototype · simulated data</Badge>
        {/* back to where the landing offers the prototype */}
        <Link href="/#try" onClick={onLeaveSite} className="text-[13px] text-muted transition-colors hover:text-bone">
          Back to the website
        </Link>
      </div>
    </div>
  );
}

function Menu({
  step,
  done,
  unlocked,
  go,
  compact,
  needsModel,
  results,
}: {
  needsModel: boolean;
  step: number;
  done: boolean[];
  unlocked: (i: number) => boolean;
  go: (i: number) => void;
  /** with notes on, the menu shrinks to its numbers so the screen keeps its width */
  compact: boolean;
  /** how many test results are saved */
  results: number;
}) {
  const W = useWords();
  const count = done.filter(Boolean).length;
  const item = (i: number, current: boolean, open: boolean) =>
    `group flex w-full items-center gap-3 rounded-lg py-2.5 text-left text-[14px] transition-colors ${compact ? "justify-center px-0" : "px-2"} ${
      current ? "bg-raised text-bone" : open ? "text-soft hover:bg-raised/60" : "cursor-not-allowed text-dim"
    }`;
  return (
    <nav
      aria-label="Steps"
      className={`relative flex shrink-0 flex-col gap-1 border-r border-raised bg-void/30 transition-[width] duration-300 ${compact ? "w-[68px] p-3" : "w-[264px] p-4"}`}
    >
      <Marker n={4} step={0} className={compact ? "bottom-4 left-[22px]" : "-right-3 top-3"} />
      {!compact && (
        <div className="mb-3 flex items-baseline justify-between px-2">
          <span className="font-mono text-[11.5px] uppercase tracking-[0.12em] text-muted">Steps</span>
          <span className="font-mono text-[11.5px] text-dim">{count} of 6 done</span>
        </div>
      )}
      <ol className="flex flex-col gap-1">
        {STEPS.map((s, i) => {
          const current = i === step;
          const open = unlocked(i);
          const name = stepName(i, W.tech);
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => go(i)}
                disabled={!open}
                aria-current={current ? "step" : undefined}
                aria-label={compact ? name : undefined}
                title={open ? (compact ? name : undefined) : i >= 4 && needsModel && (done[i] || done[i - 1]) ? `Train the ${W.profile} first` : `Finish “${stepName(i - 1, W.tech)}” first`}
                className={item(i, current, open)}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-[11.5px] ${
                    done[i] ? "border-neural bg-neural text-white" : current ? "border-pulse text-pulse" : "border-divider text-muted"
                  }`}
                >
                  {done[i] ? <CheckIcon className="h-3.5 w-3.5" /> : i + 1}
                </span>
                {!compact && <span className="flex-1">{name}</span>}
                {!compact && !open && <LockIcon className="h-3.5 w-3.5 text-dim" />}
              </button>
            </li>
          );
        })}
      </ol>
      {/* point 14: the 7th item, always reachable */}
      <div className="relative mt-3 border-t border-raised pt-3">
        <Marker n={8} step={5} className={compact ? "-left-1 top-1" : "-right-3 top-2"} />
        <button
          type="button"
          onClick={() => go(RESULTS)}
          aria-current={step === RESULTS ? "page" : undefined}
          aria-label={compact ? stepName(RESULTS, W.tech) : undefined}
          title={compact ? stepName(RESULTS, W.tech) : undefined}
          className={item(RESULTS, step === RESULTS, true)}
        >
          <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${step === RESULTS ? "border-pulse text-pulse" : "border-divider text-muted"}`}>
            <ListIcon />
          </span>
          {!compact && <span className="flex-1">{stepName(RESULTS, W.tech)}</span>}
          {!compact && <span className="font-mono text-[11.5px] text-dim">{results}</span>}
        </button>
        {/* point 6 of the second round: one real-world example, open any time */}
        <button
          type="button"
          onClick={() => go(USE_CASE)}
          aria-current={step === USE_CASE ? "page" : undefined}
          aria-label={compact ? stepName(USE_CASE) : undefined}
          title={compact ? stepName(USE_CASE) : undefined}
          className={`mt-1 ${item(USE_CASE, step === USE_CASE, true)}`}
        >
          <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${step === USE_CASE ? "border-pulse text-pulse" : "border-divider text-muted"}`}>
            <HandIcon />
          </span>
          {!compact && <span className="flex-1">{stepName(USE_CASE)}</span>}
        </button>
      </div>
      {!compact && (
        <p className="mt-auto rounded-lg border border-raised p-3 text-[12.5px] leading-[19px] text-muted">
          A prototype for testing. Every headset and signal here is simulated; nothing connects to real hardware.
        </p>
      )}
    </nav>
  );
}

const HandIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden="true">
    <path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11V4.5a1.5 1.5 0 0 1 3 0V12M14 11.5V6a1.5 1.5 0 0 1 3 0v8a6 6 0 0 1-6 6h-.5a5.5 5.5 0 0 1-4.6-2.5L4 14.5a1.5 1.5 0 0 1 2.5-1.6L8 15" />
  </svg>
);

const ListIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" className="h-3.5 w-3.5" aria-hidden="true">
    <path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />
  </svg>
);

type LinkState = "off" | "on" | "warn" | "live";

/**
 * Point 5: the chain under the top bar, Headset → Signal → Profile → Output. Each link
 * lights up when it has produced something and names it; the line between two lit
 * links lights up too. It replaces the old status bar at the bottom.
 */
function Chain({
  headset,
  signal,
  battery,
  lost,
  model,
  stale,
  unseen,
  output,
  live,
  paused,
}: {
  headset: Headset | null;
  signal: Signal;
  battery: number | null;
  lost: boolean;
  model: Model | null;
  /** tries recorded since the profile was trained: it hasn't been checked on them */
  unseen: number;
  /** a profile was trained, but none is in use */
  stale: boolean;
  output: Output | null;
  live: boolean;
  paused: boolean;
}) {
  const W = useWords();
  const where = output?.target === "app" ? "your app" : "demo game";
  const links: { label: string; state: LinkState; value: ReactNode }[] = [
    {
      label: "Headset",
      state: lost ? "warn" : headset ? (battery !== null && battery <= 15 ? "warn" : "on") : "off",
      value: lost ? "Disconnected" : headset ? `${headset.name}${battery !== null && battery <= 15 ? ` · battery ${battery}%` : ""}` : "Not connected",
    },
    {
      label: "Signal",
      state: lost ? "off" : signal === "good" ? "on" : signal === "issue" ? "warn" : "off",
      value: lost
        ? "No signal"
        : { none: "No signal", checking: "Checking sensors…", issue: "A sensor needs adjusting", good: `Good · ${headset?.count ?? 0} of ${headset?.count ?? 0} sensors` }[signal],
    },
    {
      label: W.Profile,
      state: model ? (unseen ? "warn" : "on") : stale ? "warn" : "off",
      value: model ? (
        unseen ? (
          `${W.Profile} v${model.version} · not checked on ${W.count(unseen)} new`
        ) : (
          <>
            {W.Profile} v{model.version} · <Score accuracy={model.accuracy} short />
          </>
        )
      ) : stale ? (
        `No ${W.profile} in use`
      ) : (
        "Not trained"
      ),
    },
    {
      label: "Output",
      state: live ? (paused ? "warn" : "live") : output && model ? "on" : output ? "warn" : "off",
      // the live test always runs on the demo game, whatever the output (the consistency review, finding 11)
      value: live ? (paused ? "Paused · nothing sent" : "Live · demo game") : output && !model ? `Needs a ${W.profile}` : output ? `Ready · ${where}` : "Off",
    },
  ];
  const lit = (s: LinkState) => s === "on" || s === "live";
  return (
    <div className="relative flex h-12 shrink-0 items-center gap-2 border-b border-raised bg-void/30 px-5" role="status" aria-label="How far Silvia has got">
      <Marker n={5} step={0} className="left-1 top-1" />
      {links.map((l, i) => (
        <div key={l.label} className="flex min-w-0 items-center gap-2" style={{ flex: i < links.length - 1 ? "1 1 0" : "0 1 auto" }}>
          <span
            className={`flex min-w-0 items-center gap-2 rounded-lg border px-2.5 py-1 transition-colors duration-500 ${
              l.state === "warn" ? "border-warn/40 bg-warn/[0.07]" : lit(l.state) ? "border-neural/50 bg-neural/[0.09]" : "border-raised"
            }`}
          >
            <span
              aria-hidden="true"
              className={`h-2 w-2 shrink-0 rounded-full ${l.state === "warn" ? "bg-warn" : lit(l.state) ? "bg-pulse" : "bg-dim"} ${l.state === "live" ? "animate-soft-pulse" : ""}`}
            />
            <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-dim">{l.label}</span>
            <span className={`truncate text-[13px] ${l.state === "warn" ? "text-warn" : lit(l.state) ? "text-bone" : "text-muted"}`}>{l.value}</span>
          </span>
          {i < links.length - 1 && (
            <span className="relative h-px min-w-6 flex-1 overflow-hidden bg-divider" aria-hidden="true">
              {lit(l.state) && lit(links[i + 1].state) && <span className="proto-flow absolute inset-y-[-2px] left-0 w-full" />}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

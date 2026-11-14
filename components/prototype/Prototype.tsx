"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ForceMode } from "@/lib/mode";
import { track } from "@/lib/analytics";
import {
  DEFAULT_OUTPUT,
  DEVICES,
  STEPS,
  batch,
  signature,
  trainModel,
  type Headset,
  type Model,
  type Output,
  type Project,
  type Run,
  type Session,
  type Signal,
} from "./model";
import { Badge, Button, CheckIcon, Dot, LockIcon, type Tone } from "./ui";
import { Marker, NotesPanel, NotesProvider } from "./notes";
import { Facilitator, type Clock } from "./Facilitator";
import { SetUp } from "./SetUp";
import { Connect } from "./Connect";
import { Record } from "./Record";
import { Train } from "./Train";
import { Send } from "./Send";
import { Test, PauseIcon } from "./Test";
import { ThemeToggle } from "@/components/chrome/ThemeToggle";

/**
 * Open a step with everything before it already done, on sample data
 * (`?demo=4` opens Train model with a project, a headset and 8 recorded trials).
 * Used to show one screen quickly, and by scripts/wireframes.mjs.
 */
function seed(demo: number) {
  const n = Math.min(Math.max(Math.round(demo) || 1, 1), STEPS.length) - 1;
  const session: Session | null = n >= 3 ? { participant: "P-01", access: "me", trials: batch(0, 8) } : null;
  const model = n >= 4 && session ? trainModel(session.trials, 1) : null;
  return {
    step: n,
    done: STEPS.map((_, i) => i < n),
    project: n >= 1 ? ({ name: "Left or right hand study", template: "hands", simulated: true } as Project) : null,
    headset: n >= 2 ? DEVICES[0] : null,
    signal: (n >= 2 ? "good" : "none") as Signal,
    session,
    model,
  };
}

/**
 * The Silvia app as a clickable prototype: a menu with the six steps of user story
 * map v2, one screen per step, and a status bar that always shows the system's state.
 * Always dark (the app layer of the brand), whatever mode the landing was left in.
 * `notes` turns the annotation layer on; `facilitator` shows the usability-test panel.
 */
export function Prototype({ demo = 1, notes = false, facilitator = false }: { demo?: number; notes?: boolean; facilitator?: boolean }) {
  const [init] = useState(() => seed(demo));
  const [step, setStep] = useState(init.step);
  const [done, setDone] = useState<boolean[]>(init.done);
  const [project, setProject] = useState<Project | null>(init.project);
  const [headset, setHeadset] = useState<Headset | null>(init.headset);
  const [signal, setSignal] = useState<Signal>(init.signal);
  const [session, setSession] = useState<Session | null>(init.session);
  const [model, setModel] = useState<Model | null>(init.model);
  const [trained, setTrained] = useState(init.model ? 1 : 0);
  const [output, setOutput] = useState<Output>(DEFAULT_OUTPUT);
  const [live, setLive] = useState(false);
  const [paused, setPaused] = useState(false);
  const [run, setRun] = useState<Run | null>(null);
  // "I want this" on integrations that aren't available yet (counted, no personal data)
  const [requests, setRequests] = useState<string[]>([]);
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
    enter: STEPS.map((_, i) => (i === init.step ? 0 : null)),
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
  // Send and Test need a trained, up-to-date model (L1)
  const unlocked = (i: number) => i === 0 || ((done[i] || done[i - 1]) && (i < 4 || !!model));

  const onHeadset = useCallback(
    (h: Headset | null) => {
      setHeadset(h);
      if (!h) {
        setSignal("none");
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
    setTrained((n) => Math.max(n, m.version));
  }, []);
  const onFirstCommand = useCallback(() => {
    const t = performance.now();
    setClock((c) => (c.firstCommand === null ? { ...c, firstCommand: t } : c));
  }, []);
  // new or re-selected trials make the trained model out of date
  const onSession = (s: Session) => {
    setSession(s);
    if (model && model.signature !== signature(s.trials)) {
      setModel(null);
      mark(3, false);
    }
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
        project={project}
        headset={headset}
        signal={signal}
        onHeadset={onHeadset}
        onSignal={onSignal}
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
        session={session}
        onSession={onSession}
        onBusy={setRecording}
        onConnect={() => go(1)}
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
        nextVersion={trained + 1}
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
  else
    screen = (
      <Test
        project={project}
        session={session}
        headset={headset}
        onConnect={() => go(1)}
        onTrain={() => go(3)}
        model={model}
        output={output}
        paused={paused}
        setPaused={setPaused}
        onLive={setLive}
        onFirstCommand={onFirstCommand}
        run={run}
        onSave={setRun}
        onRecordMore={() => go(2)}
        onFinish={() => mark(5, true)}
      />
    );

  return (
    <ForceMode mode="plain">
      <NotesProvider value={{ on: notesOn, step }}>
        <div className={`proto-root theme-app fixed inset-0 bg-carbon font-sans text-soft ${notesOn ? "notes-on" : ""}`}>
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
              toggleNotes={() => setNotesOn((v) => !v)}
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
                  />
                )
              }
            />
            <div className="flex min-h-0 flex-1">
              <Menu step={step} done={done} unlocked={unlocked} go={go} compact={notesOn} needsModel={!model} />
              <main ref={mainRef} className="proto-main min-w-0 flex-1 overflow-y-auto" data-lenis-prevent>
                <div key={step} className="proto-in mx-auto flex min-h-full max-w-[1120px] flex-col px-10 pt-8 short:pt-6">
                  {screen}
                </div>
              </main>
              {notesOn && <NotesPanel step={step} />}
            </div>
            <StatusBar headset={headset} signal={signal} model={model} output={done[4] ? output : null} live={live} paused={paused} />
          </div>

        </div>
        {leaving && <LeaveDialog what={live ? "test" : "recording"} onStay={() => setLeaving(null)} onLeave={leave} />}
      </NotesProvider>
    </ForceMode>
  );
}

/** L8: "Leave?" while a recording or a live test is running */
function LeaveDialog({ what, onStay, onLeave }: { what: "recording" | "test"; onStay: () => void; onLeave: () => void }) {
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
            ? "If you leave now, the recording stops. The trials recorded so far are kept."
            : "The output is paused. If you leave now, the test stops and this run isn't saved."}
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
  toggleNotes: () => void;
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
}: {
  needsModel: boolean;
  step: number;
  done: boolean[];
  unlocked: (i: number) => boolean;
  go: (i: number) => void;
  /** with notes on, the menu shrinks to its numbers so the screen keeps its width */
  compact: boolean;
}) {
  const count = done.filter(Boolean).length;
  return (
    <nav
      aria-label="Steps"
      className={`relative flex shrink-0 flex-col gap-1 border-r border-raised bg-void/30 transition-[width] duration-300 ${compact ? "w-[68px] p-3" : "w-[264px] p-4"}`}
    >
      <Marker n={5} step={0} className={compact ? "bottom-4 left-[22px]" : "-right-3 top-3"} />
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
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => go(i)}
                disabled={!open}
                aria-current={current ? "step" : undefined}
                aria-label={compact ? s.name : undefined}
                title={open ? (compact ? s.name : undefined) : i >= 4 && needsModel && (done[i] || done[i - 1]) ? "Train the model first" : `Finish “${STEPS[i - 1].name}” first`}
                className={`group flex w-full items-center gap-3 rounded-lg py-2.5 text-left text-[14px] transition-colors ${compact ? "justify-center px-0" : "px-2"} ${
                  current ? "bg-raised text-bone" : open ? "text-soft hover:bg-raised/60" : "cursor-not-allowed text-dim"
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-[11.5px] ${
                    done[i]
                      ? "border-neural bg-neural text-white"
                      : current
                        ? "border-pulse text-pulse"
                        : "border-divider text-muted"
                  }`}
                >
                  {done[i] ? <CheckIcon className="h-3.5 w-3.5" /> : i + 1}
                </span>
                {!compact && <span className="flex-1">{s.name}</span>}
                {!compact && !open && <LockIcon className="h-3.5 w-3.5 text-dim" />}
              </button>
            </li>
          );
        })}
      </ol>
      {!compact && (
        <p className="mt-auto rounded-lg border border-raised p-3 text-[12.5px] leading-[19px] text-muted">
          A prototype for testing. Every headset and signal here is simulated; nothing connects to real hardware.
        </p>
      )}
    </nav>
  );
}

function StatusBar({
  headset,
  signal,
  model,
  output,
  live,
  paused,
}: {
  headset: Headset | null;
  signal: Signal;
  model: Model | null;
  output: Output | null;
  live: boolean;
  paused: boolean;
}) {
  const where = output?.target === "app" ? "your app" : "demo game";
  const sig: Record<Signal, [Tone, string]> = {
    none: ["muted", "No signal"],
    checking: ["muted", "Checking sensors…"],
    issue: ["warn", "A sensor needs adjusting"],
    good: ["blue", "Good"],
  };
  const items: [string, Tone, string, boolean?][] = [
    ["Headset", headset ? "blue" : "muted", headset ? `${headset.name} · connected` : "Not connected", !!headset],
    ["Signal", sig[signal][0], sig[signal][1]],
    ["Model", model ? "blue" : "muted", model ? `v${model.version} · ${Math.round(model.accuracy * 100)}% accurate` : "Not trained"],
    live
      ? paused
        ? ["Output", "warn", "Paused · nothing sent"]
        : ["Output", "blue", `Live · ${where}`, true]
      : output && !model
        ? ["Output", "warn", "Needs a trained model"]
        : ["Output", "muted", output ? `Ready · ${where}` : "Off"],
  ];
  return (
    <div className="flex h-10 shrink-0 items-center gap-8 border-t border-raised bg-void/60 px-5 font-mono text-[12px]" role="status">
      {items.map(([label, tone, value, pulse]) => (
        <span key={label} className="flex items-center gap-2">
          <Dot tone={tone} pulse={pulse} />
          <span className="text-dim">{label}</span>
          <span className={tone === "muted" ? "text-muted" : tone === "warn" ? "text-warn" : "text-soft"}>{value}</span>
        </span>
      ))}
    </div>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { type Mode } from "@/lib/mode";
import { track } from "@/lib/analytics";
import {
  DEFAULT_OUTPUT,
  DEVICES,
  INTEGRATIONS,
  RESULTS,
  SEEDS,
  SYSTEM,
  USE_CASE,
  VERSION,
  MODELS,
  STEPS,
  batch,
  emptyProject,
  simulateRun,
  stepName,
  trainModel,
  type Algo,
  type Fault,
  type Headset,
  type LastTest,
  type Model,
  type Output,
  type ProjectData,
  type Run,
  type Session,
  type Signal,
  type TrainSettings,
} from "./model";
import { Button, CheckIcon, InspectContext, LockIcon } from "./ui";
import { Marker, NotesPanel, NotesProvider } from "./notes";
import { Facilitator, type Clock } from "./Facilitator";
import { SetUp } from "./SetUp";
import { Connect } from "./Connect";
import { Record } from "./Record";
import { Train } from "./Train";
import { Send } from "./Send";
import { Test, PauseIcon } from "./Test";
import { Results } from "./Results";
import { UseCase } from "./UseCase";
import { Projects } from "./Projects";
import { Inspect, hasInspect, inspectReady } from "./Inspect";
import { System } from "./System";
import { Version } from "./Version";
import { Models } from "./Models";
import { type ExportData } from "./Export";
import { Score, useWords } from "./words";
import { MotionToggle, ThemeToggle } from "@/components/chrome/ThemeToggle";

/** `?story=rehab`: the sample data follows one example, a research team's hand-therapy study with participant P-07 */
const STORIES = {
  rehab: { project: "Hand therapy after a stroke", wearer: "P-07" },
} as const;
export type Story = keyof typeof STORIES;

/** where the prototype keeps its projects (NAV-02, NAV-05) */
const STORE_KEY = "silvia-prototype-projects";
const HEADSET_KEY = "silvia-prototype-headset";
type Workspace = { projects: ProjectData[]; active: string };

const uid = () => Math.random().toString(36).slice(2, 10);

/**
 * Open a step with everything before it already done, on sample data
 * (`?demo=4` opens Train profile with a project, a headset and 20 recorded tries;
 * `?demo=7` opens Test results with two saved tests and two profiles).
 * Used to show one screen quickly, and by the screenshot scripts. These links don't read or
 * write the saved projects, so they always look the same.
 */
function seed(demo: number, story?: Story): ProjectData {
  const names = story ? STORIES[story] : { project: "Left or right hand project", wearer: "W-01" };
  // iteration 5: ?demo=9 opens How Silvia works
  const n = Math.min(Math.max(Math.round(demo) || 1, 1), STEPS.length + 3) - 1;
  // ?demo=7 (Test results) and ?demo=8 (the example) open with two saved tests and two profiles
  const results = n >= RESULTS;
  const trials = results ? [...batch(0, 20), ...batch(20, 8)] : batch(0, 20);
  const session: Session | null = n >= 3 ? { wearer: names.wearer, access: "me", trials } : null;
  const profiles: Model[] = [];
  const runs: Run[] = [];
  if (n >= 4 && session) profiles.push({ ...trainModel(batch(0, 20), 1), wearer: names.wearer, at: new Date(Date.now() - 20 * 60_000) });
  if (results && session) {
    profiles.push({ ...trainModel(session.trials, 2, "update", 1), wearer: names.wearer, at: new Date(Date.now() - 6 * 60_000) });
    const at = Date.now();
    const setup = { speed: "normal" as const, noisyUsed: 0, noisyTotal: 3, headset: DEVICES[0].name, sensors: "4 of 4 good" };
    runs.push(simulateRun(profiles[0], DEFAULT_OUTPUT, SEEDS[0], { n: 1, wearer: names.wearer, at: new Date(at - 14 * 60_000), setup }));
    runs.push(simulateRun(profiles[1], DEFAULT_OUTPUT, SEEDS[1], { n: 2, wearer: names.wearer, at: new Date(at - 3 * 60_000), setup: { ...setup, noisyTotal: 5 } }));
  }
  return {
    ...emptyProject("demo"),
    step: n,
    done: STEPS.map((_, i) => i < n),
    project: n >= 1 ? { name: names.project, template: "hands" } : null,
    session,
    profiles,
    inUse: profiles.at(-1)?.version ?? null,
    runs,
  };
}

/** dates come back from local storage as strings */
function revive(p: ProjectData): ProjectData {
  const date = (d: unknown) => new Date(d as string);
  const run = (r: Run): Run => ({ ...r, at: date(r.at) });
  return {
    ...emptyProject(p.id),
    ...p,
    step: Number.isInteger(p.step) ? p.step : 0,
    done: STEPS.map((_, i) => !!p.done?.[i]),
    // older or partial entries get every nested default, so nothing reads undefined
    output: { ...DEFAULT_OUTPUT, ...(p.output ?? {}), map: { ...DEFAULT_OUTPUT.map, ...(p.output?.map ?? {}) } },
    targets: typeof p.targets === "number" ? p.targets : 10,
    session: p.session && Array.isArray(p.session.trials) ? p.session : null,
    profiles: (Array.isArray(p.profiles) ? p.profiles : []).map((m) => ({ ...m, at: date(m.at) })),
    runs: (Array.isArray(p.runs) ? p.runs : []).map(run),
    lastTest: p.lastTest && Array.isArray(p.lastTest.rounds) ? { ...p.lastTest, saved: p.lastTest.saved ? run(p.lastTest.saved) : null } : null,
  };
}

/** iteration 4: the prototype resets when the visitor goes back to the website, or arrives from it */
function clearSaved() {
  try {
    window.localStorage.removeItem(STORE_KEY);
    window.localStorage.removeItem(HEADSET_KEY);
  } catch {}
}

/**
 * iteration 4: the connected (simulated) headset is kept beside the projects, so a reload doesn't
 * ask to connect it again when Connect headset is already done. A save from before this falls back
 * to the built-in simulated headset.
 */
function savedHeadset(): Headset {
  let id: string | null = null;
  try {
    id = window.localStorage.getItem(HEADSET_KEY);
  } catch {}
  return DEVICES.find((d) => d.id === id) ?? DEVICES[0];
}

function load(): Workspace | null {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) return null;
    const ws = JSON.parse(raw) as Workspace;
    if (!Array.isArray(ws.projects)) return null;
    // one damaged entry is skipped, not the whole list
    const projects = ws.projects.flatMap((p) => {
      try {
        return p && typeof p.id === "string" ? [revive(p)] : [];
      } catch {
        return [];
      }
    });
    if (!projects.length) return null;
    return { projects, active: projects.some((p) => p.id === ws.active) ? ws.active : projects[0].id };
  } catch {
    // unreadable: keep a copy before the next save replaces it
    try {
      if (raw) window.localStorage.setItem(`${STORE_KEY}-unreadable`, raw);
    } catch {}
    return null;
  }
}

/**
 * The Silvia app as a clickable prototype: a menu with the six steps of user story map v2, the
 * saved test results and one example, one screen per step.
 * Iteration 4: projects are kept in local storage with a projects list and "New project"
 * (NAV-02); results survive moving between screens (NAV-05); the side menu is the one place that
 * shows progress (D1); the header always leads back to the website (NAV-01).
 * `notes` turns the annotation layer on; `facilitator` shows the usability-test panel.
 */
export function Prototype({
  demo = 1,
  welcome = false,
  start = false,
  notes = false,
  facilitator = false,
  story,
}: {
  demo?: number;
  /** true without a `?demo=` link: the saved projects are read and kept */
  welcome?: boolean;
  /** ?start=1 (the website's buttons): a clean prototype at its first step, Set up */
  start?: boolean;
  notes?: boolean;
  facilitator?: boolean;
  /** ?mode=technical: read by the shared wording provider (lib/mode.tsx); kept here for the page's call */
  mode?: Mode;
  story?: Story;
}) {
  // a ?demo= link opens sample data and leaves the saved projects alone
  const persist = welcome;
  const [ws, setWs] = useState<Workspace>(() => {
    const first = persist ? { ...emptyProject("p1"), done: STEPS.map(() => false) } : seed(demo, story);
    return { projects: [first], active: first.id };
  });
  const [ready, setReady] = useState(!persist);
  const sampleWearer = story ? STORIES[story].wearer : "W-01";
  const [view, setView] = useState<"step" | "projects">("step");
  // iteration 5: a step's Technical details, its second stage (the step stays open underneath)
  const [inspecting, setInspecting] = useState(false);
  /** iteration 5: the model version whose page is open (VERSION), and the screen to go back to */
  const [openVersion, setOpenVersion] = useState<{ v: number; back: number } | null>(null);
  // "Run another test" from Test results opens the test's settings, not the last summary
  const [freshTest, setFreshTest] = useState(false);

  // the hardware is the same whichever project is open
  const demoHeadset = !persist && Math.round(demo) >= 3;
  const [headset, setHeadset] = useState<Headset | null>(demoHeadset ? DEVICES[0] : null);
  const [signal, setSignal] = useState<Signal>(demoHeadset ? "good" : "none");
  const [battery, setBattery] = useState<number | null>(null);
  const [lost, setLost] = useState(false);
  const [live, setLive] = useState(false);
  const [paused, setPaused] = useState(false);
  // point 12: errors the facilitator arms; each shows once, where it would happen
  const [faults, setFaults] = useState<Fault[]>([]);
  const clearFault = useCallback((f: Fault) => setFaults((fs) => fs.filter((x) => x !== f)), []);
  const [headsetRequests, setHeadsetRequests] = useState<string[]>([]);
  const [notesOn, setNotesOn] = useState(notes);

  // A page opened in a background tab can keep React's streamed copy of this screen hidden in
  // the DOM (its swap waits for an animation frame that a background tab doesn't get). React
  // never uses it, but its duplicate ids would confuse labels and the wearer's full-screen view.
  useEffect(() => {
    document.querySelectorAll('div[hidden][id^="S:"]').forEach((el) => {
      if (el.querySelector(".proto-root")) el.remove();
    });
  }, []);

  // load the saved projects once in the browser (the server can't see local storage)
  useEffect(() => {
    if (!persist) return;
    // ?start=1 (iteration 4, the website's buttons): a clean prototype at its first step, Set up.
    // What was saved before is cleared; the link is then tidied, so a reload keeps today's work.
    if (start) clearSaved();
    const saved = start ? null : load();
    if (start) {
      const url = new URL(window.location.href);
      url.searchParams.delete("start");
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate from local storage after the server render
    if (saved) setWs(saved);
    const open = saved?.projects.find((p) => p.id === saved.active);
    if (open?.done[1]) {
      setHeadset(savedHeadset());
      setSignal("good");
    }
    setReady(true);
  }, [persist, start]);
  // another tab changed the projects: take its version (not in the middle of a recording or a test)
  const busyRef = useRef(false);
  useEffect(() => {
    if (!persist) return;
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORE_KEY || busyRef.current) return;
      const next = load();
      if (next) setWs(next);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [persist]);
  // and keep them, on every change
  useEffect(() => {
    if (!persist || !ready) return;
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(ws));
    } catch {}
  }, [ws, persist, ready]);

  const cur = ws.projects.find((p) => p.id === ws.active) ?? ws.projects[0];
  const { project, step, done, session, profiles, output, runs, lastTest } = cur;
  const model = profiles.find((p) => p.version === cur.inUse) ?? null;
  /** iteration 5: what Export puts in its files (Test results and the saved test) */
  const exportData: ExportData = { project, session, profiles, model, output, runs };

  /** change the open project */
  const patch = useCallback((f: (p: ProjectData) => Partial<ProjectData>) => {
    setWs((w) => ({ ...w, projects: w.projects.map((p) => (p.id === w.active ? { ...p, ...f(p), updated: Date.now() } : p)) }));
  }, []);

  // usability-test timings, in ms since the page loaded (performance.now())
  const [clock, setClock] = useState<Clock>(() => ({
    enter: STEPS.map((_, i) => (i === cur.step ? 0 : null)),
    done: STEPS.map(() => null),
    help: STEPS.map(() => false),
    cleanSignal: null,
    firstCommand: null,
  }));
  const mainRef = useRef<HTMLElement>(null);
  const router = useRouter();
  // L8: leaving in the middle of a recording or a live test asks first
  const [recording, setRecording] = useState(false);
  const [leaving, setLeaving] = useState<{ to: number | "site" | "projects" } | null>(null);
  const busy = recording || live;
  useEffect(() => {
    busyRef.current = busy;
  }, [busy]);
  useEffect(() => {
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [step, view, ws.active, inspecting]);

  // N shows or hides the notes (not while typing)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // L10: in a usability test (?test=1) only the button changes the notes, so a participant can't by accident
      if (facilitator || e.key.toLowerCase() !== "n" || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName))) return;
      setNotesOn((v) => !v);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [facilitator]);

  const navigate = useCallback(
    (i: number) => {
      const t = performance.now();
      if (i !== 5) setFreshTest(false);
      setInspecting(false);
      setView("step");
      patch(() => ({ step: i }));
      setClock((c) => (c.enter[i] === null ? { ...c, enter: c.enter.map((v, k) => (k === i ? t : v)) } : c));
    },
    [patch, setClock],
  );

  const go = (i: number) => {
    if (busy && (i !== step || view !== "step")) {
      if (live) setPaused(true); // safety first: nothing is sent while you decide
      setLeaving({ to: i });
      return;
    }
    navigate(i);
  };
  const openProjects = () => {
    if (busy) {
      if (live) setPaused(true);
      setLeaving({ to: "projects" });
      return;
    }
    setInspecting(false);
    setView("projects");
  };
  const leave = () => {
    const to = leaving?.to;
    setLeaving(null);
    if (to === "site") {
      if (persist) clearSaved();
      router.push("/");
    }
    else if (to === "projects") {
      setInspecting(false);
      setView("projects");
    }
    else if (to !== undefined) navigate(to);
  };

  const mark = useCallback(
    (i: number, value: boolean) => {
      patch((p) => ({ done: p.done.map((v, k) => (k === i ? value : v)) }));
      if (!value || clock.done[i] !== null) return;
      const t = performance.now();
      setClock((c) => ({ ...c, done: c.done.map((v, k) => (k === i ? t : v)) }));
      const from = clock.enter[i] ?? 0;
      // L9: help counts live in the facilitator's "Copy results", not here (they're ticked after the step)
      track("proto_step", { step: STEPS[i].id, seconds: Math.round((t - from) / 1000) });
      if (i === STEPS.length - 1) track("proto_finish", { seconds: Math.round(t / 1000) });
    },
    [clock, patch, setClock],
  );
  // Send and Test need a trained, up-to-date profile (L1); Test results and the example are always open
  const unlocked = (i: number) => i === 0 || i >= RESULTS || (!!project && (done[i] || done[i - 1]) && (i < 4 || !!model));

  const onHeadset = useCallback(
    (h: Headset | null) => {
      setHeadset(h);
      setLost(false);
      if (persist)
        try {
          if (h) window.localStorage.setItem(HEADSET_KEY, h.id);
          else window.localStorage.removeItem(HEADSET_KEY);
        } catch {}
      if (!h) {
        setSignal("none");
        setBattery(null);
        mark(1, false);
      }
    },
    [mark, persist],
  );
  const onSignal = useCallback((s: Signal) => {
    setSignal(s);
    if (s === "good") {
      const t = performance.now();
      setClock((c) => (c.cleanSignal === null ? { ...c, cleanSignal: t } : c));
    }
  }, [setClock]);
  const onModel = useCallback(
    // iteration 5: a model keeps the code of the wearer it was trained on
    (m: Model) => patch((p) => ({ profiles: [...p.profiles.filter((x) => x.version !== m.version), { ...m, wearer: m.wearer ?? p.session?.wearer }], inUse: m.version })),
    [patch],
  );
  const onFirstCommand = useCallback(() => {
    const t = performance.now();
    setClock((c) => (c.firstCommand === null ? { ...c, firstCommand: t } : c));
  }, [setClock]);
  const onSession = useCallback((s: Session) => patch(() => ({ session: s })), [patch]);
  /** iteration 5: Compare models → "Use this": a new version of the profile with that model, put in use */
  const onUseAlgo = useCallback(
    (a: Algo) => {
      if (!session) return;
      const next = (profiles.reduce((v, p) => Math.max(v, p.version), 0) || 0) + 1;
      onModel({ ...trainModel(session.trials, next, model ? "update" : "new", model?.version, a), at: new Date() });
      track("proto_algo", { algo: a });
    },
    [session, profiles, model, onModel],
  );
  const setOutput = useCallback((o: Output) => patch(() => ({ output: o })), [patch]);
  /** iteration 5: open one model version's page */
  const openModel = (v: number) => {
    setOpenVersion({ v, back: step === VERSION ? (openVersion?.back ?? 3) : step });
    go(VERSION);
  };
  // new tries don't make the profile out of date: they're tries it has never seen, to check it on (the data scientist review, finding 3)
  const unseen = model && session ? session.trials.filter((t) => t.use && !model.signature.split(",").includes(`${t.n}+`)) : [];

  /** NAV-02: a new, empty project; the open one stays in the list */
  const newProject = () => {
    if (busy) return;
    const empty = ws.projects.find((p) => !p.project);
    const id = empty?.id ?? uid();
    setWs((w) => ({ projects: empty ? w.projects : [...w.projects, emptyProject(id)], active: id }));
    setInspecting(false);
    setView("step");
    track("proto_new_project", {});
  };
  const openProject = (id: string) => {
    setWs((w) => ({ ...w, active: id }));
    setInspecting(false);
    setView("step");
  };

  let screen: ReactNode;
  if (view === "projects")
    screen = (
      <Projects
        projects={ws.projects}
        active={ws.active}
        saved={persist}
        onOpen={openProject}
        onNew={newProject}
      />
    );
  else if (step === 0)
    screen = (
      <SetUp
        project={project}
        onSystem={() => go(SYSTEM)}
        onCreate={(p) => {
          patch(() => ({ project: p }));
          mark(0, true);
          navigate(1);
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
        wearer={sampleWearer}
        hold={leaving !== null}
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
        nextVersion={(profiles.reduce((v, p) => Math.max(v, p.version), 0) || 0) + 1}
        onModel={onModel}
        onRecordMore={() => go(2)}
        onOpen={openModel}
        onConnect={() => go(1)}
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
        signal={signal}
        onConnect={() => go(1)}
        onTrain={() => go(3)}
        model={model}
        output={output}
        onOutput={setOutput}
        targets={cur.targets}
        onTargets={(n) => patch(() => ({ targets: n }))}
        paused={paused}
        setPaused={setPaused}
        onLive={setLive}
        onLost={setLost}
        faults={faults}
        onFault={clearFault}
        onFirstCommand={onFirstCommand}
        runs={runs}
        last={lastTest}
        onLast={(l: LastTest | null) => patch(() => ({ lastTest: l }))}
        onSave={(r) => patch((p) => ({ runs: [...p.runs.filter((x) => x.n !== r.n), r] }))}
        onRecordMore={() => go(2)}
        onResults={() => go(RESULTS)}
        onExample={() => go(USE_CASE)}
        onDone={() => mark(5, true)}
        fresh={freshTest}
        exportData={exportData}
      />
    );
  else if (step === SYSTEM) screen = <System go={go} />;
  else if (step === MODELS)
    screen = (
      <Models profiles={profiles} runs={runs} inUse={cur.inUse} wearer={session?.wearer} onOpen={openModel} onUse={(v) => patch(() => ({ inUse: v }))} onTrain={() => go(3)} />
    );
  else if (step === VERSION && openVersion && profiles.some((p) => p.version === openVersion.v)) {
    const m = profiles.find((p) => p.version === openVersion.v)!;
    const next = profiles.reduce((v, p) => Math.max(v, p.version), 0) + 1;
    screen = (
      <Version
        key={m.version}
        model={m}
        inUse={cur.inUse === m.version}
        runs={runs}
        nextVersion={next}
        canTrain={!!session?.trials.length}
        onUse={() => patch(() => ({ inUse: m.version }))}
        onTune={(a: Algo, st: TrainSettings) => {
          if (!session) return null;
          // the same trials this version learned from, so only the settings change; a candidate until saved
          const learned = new Set(m.signature.split(",").filter((x) => x.endsWith("+")).map((x) => Number(x.slice(0, -1))));
          const same = session.trials.map((t) => ({ ...t, use: learned.has(t.n) }));
          track("proto_tune", { algo: a });
          return { ...trainModel(same, next, "update", m.version, a, st), at: new Date() };
        }}
        onSave={(c: Model) => {
          onModel({ ...c, at: new Date() });
          setOpenVersion((o) => (o ? { ...o, v: c.version } : o));
        }}
        onAddData={() => {
          // the next training updates this version with the new trials
          patch(() => ({ inUse: m.version }));
          go(2);
        }}
        onTest={() => go(5)}
        onCompare={() => go(RESULTS)}
        onBack={() => go(openVersion.back)}
      />
    );
  }
  else if (step === USE_CASE)
    // only back to the test when it's open (the example itself is open any time)
    screen = <UseCase model={model} output={output} onTest={unlocked(5) ? () => go(5) : undefined} hasResult={!!lastTest && unlocked(5)} />;
  else
    screen = (
      <Results
        runs={runs}
        exportData={exportData}
        onOpen={openModel}
        canTest={unlocked(5)}
        onTest={() => {
          setFreshTest(true);
          go(5);
        }}
      />
    );

  const notesShown = notesOn && view === "step";

  return (
    <>
      <NotesProvider value={{ on: notesShown, step }}>
        <div className={`proto-root theme-app fixed inset-0 bg-carbon font-sans text-soft ${notesShown ? "notes-on" : ""}`}>
          {/* phones and small windows: the app is made for a computer next to the headset */}
          <div className="flex h-full flex-col items-center justify-center gap-5 px-6 text-center lg:hidden">
            <Wordmark />
            <p className="max-w-[34ch] text-[17px] leading-[27px] text-soft">
              The Silvia prototype is made for a laptop or desktop screen. Open this page on a computer.
            </p>
            <Link href="/" onClick={() => persist && clearSaved()} className="text-[16px] text-pulse underline-offset-4 hover:underline">
              ← Back to the Silvia website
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
              onProjects={openProjects}
              projectsOpen={view === "projects"}
              onRename={(name) => patch((p) => ({ project: p.project && { ...p.project, name } }))}
              onLeaveSite={(e) => {
                // iteration 4: going back to the website resets the prototype (asked first when busy, see leave())
                if (!busy) {
                  if (persist) clearSaved();
                  return;
                }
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
                    onReset={() => {
                      // a ?demo link never touched the saved projects, so it doesn't clear them either
                      if (persist)
                        try {
                          window.localStorage.removeItem(STORE_KEY);
                        } catch {}
                      window.location.reload();
                    }}
                  />
                )
              }
            />
            <div className="flex min-h-0 flex-1">
              <Menu
                step={view === "projects" ? -1 : step}
                done={done}
                unlocked={unlocked}
                go={go}
                needsModel={!model}
                results={runs.length}
                models={profiles.length}
                status={[
                  project ? "Left or right hand" : null,
                  headset
                    ? lost
                      ? { warn: "Headset disconnected" }
                      : battery !== null && battery <= 15
                        ? { warn: `Battery ${battery}%` }
                        : signal === "issue"
                          ? { warn: "A sensor needs adjusting" }
                          : headset.name
                    : null,
                  session ? `${session.trials.filter((t) => t.use).length} clean of ${session.trials.length}` : null,
                  model ? (
                    unseen.length ? (
                      { warn: `v${model.version} · not checked on ${unseen.length} new` }
                    ) : (
                      <>
                        v{model.version} · <Score accuracy={model.accuracy} short />
                      </>
                    )
                  ) : profiles.length ? (
                    { warn: "None in use" }
                  ) : null,
                  done[4] ? `${INTEGRATIONS.find((x) => x.target === output.target)?.name} · ${Math.round(output.threshold * 100)}% sure` : null,
                  live ? (paused ? { warn: "Paused: nothing is sent" } : "Live test running") : runs.length ? `${runs.length} saved` : null,
                ]}
              />
              <main ref={mainRef} className="proto-main min-w-0 flex-1 overflow-y-auto" data-lenis-prevent>
                {ready && (
                  <InspectContext.Provider
                    value={{
                      // not during a recording or a live test: those must stay on screen
                      // iteration 5: hidden until the step has data to show (it was disabled)
                      available: view === "step" && hasInspect(step) && !busy && inspectReady(step, { headset, session, model, last: lastTest, runs }),
                      open: () => setInspecting(true),
                    }}
                  >
                    {/* the step stays mounted while its Technical details are open, so nothing in it is lost */}
                    <FitScreen key={`${ws.active}-${view}-${step}`} hidden={inspecting}>
                      {screen}
                    </FitScreen>
                    {inspecting && view === "step" && (
                      <FitScreen key={`inspect-${ws.active}-${step}`}>
                        <Inspect
                          step={step}
                          headset={headset}
                          signal={signal}
                          session={session}
                          model={model}
                          profiles={profiles}
                          output={output}
                          last={lastTest}
                          runs={runs}
                          onBack={() => setInspecting(false)}
                          onUseAlgo={onUseAlgo}
                          go={go}
                        />
                      </FitScreen>
                    )}
                  </InspectContext.Provider>
                )}
              </main>
              {notesShown && <NotesPanel step={step} onClose={() => setNotesOn(false)} />}
            </div>
          </div>
        </div>
        {leaving && (
          <LeaveDialog
            what={live ? "test" : "recording"}
            onStay={() => setLeaving(null)}
            onLeave={leave}
          />
        )}
      </NotesProvider>
    </>
  );
}

/** the screen's width at full size (the content column) */
const SCREEN_WIDTH = 1120;
/** never smaller than this: below it, the page scrolls instead (text would get too small) */
const MIN_FIT = 0.7;

/**
 * No scrolling (the team's request, 2026-11-28): each screen measures its own height and, when it's
 * taller than the window, scales itself down with CSS zoom just enough to fit, keeping its width.
 * It re-fits when the window or the notes panel changes size and when the screen's content changes
 * (a new phase, a warning). Long lists scroll inside their own card, so they don't count.
 */
function FitScreen({ children, hidden = false }: { children: ReactNode; hidden?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    // iteration 5: hidden while its Technical details are open; it fits itself again when it comes back
    if (hidden) return;
    const el = box.current;
    // the scrolling window is the parent (a parent's ref isn't attached yet when a child's layout effect runs)
    const m = el?.parentElement;
    if (!m || !el) return;
    let current = 1;
    const at = (zoom: number) => {
      el.style.zoom = String(zoom);
      el.style.maxWidth = `${SCREEN_WIDTH / zoom}px`;
      el.style.minHeight = "0px";
      // the visual height of the content alone (getBoundingClientRect includes the zoom)
      return el.getBoundingClientRect().height;
    };
    const fit = () => {
      const avail = m.clientHeight;
      if (!avail) return;
      let zoom = 1;
      let h = at(1);
      // a few steps: a smaller zoom gives each line more room, so the height drops a bit more than in proportion
      for (let k = 0; k < 5 && h > avail + 0.5 && zoom > MIN_FIT; k++) {
        zoom = Math.max(MIN_FIT, zoom * (avail / h) - 0.004);
        h = at(zoom);
      }
      // a slightly larger fit than the current one is left alone, so the screen doesn't twitch as content changes
      if (zoom > current && zoom - current < 0.015) zoom = current;
      at(zoom);
      current = zoom;
      // fill the window, so the action bar sits at the bottom
      el.style.minHeight = `${avail / zoom}px`;
    };
    fit();
    let timer = 0;
    const later = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(fit, 60);
    };
    const ro = new ResizeObserver(later);
    ro.observe(m);
    const mo = new MutationObserver(later);
    // "open" too: a folded "More details" that opens changes the height
    mo.observe(el, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["open"] });
    return () => {
      window.clearTimeout(timer);
      ro.disconnect();
      mo.disconnect();
    };
  }, [hidden]);
  return (
    <div ref={box} hidden={hidden} className="proto-in mx-auto flex w-full flex-col px-10 pt-7 short:pt-5">
      {children}
    </div>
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
    <div
      data-leave-dialog
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="leave-title"
    >
      <div className="proto-in w-[460px] rounded-xl border border-raised bg-surface p-6 shadow-[0_30px_80px_rgba(0,0,0,0.4)]">
        <h2 id="leave-title" className="text-[19px] font-semibold text-bone">
          {what === "recording" ? "Stop the recording?" : "Stop the live test?"}
        </h2>
        <p className="mt-2 text-[16px] leading-[1.5] text-soft">
          {what === "recording"
            ? `The recording is paused. If you leave now, it stops; the ${W.tries} recorded so far are kept.`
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

/**
 * Iteration 5: the project's name in the top bar. Double-click it (or press Enter on it) to rename the project
 * in place: Enter or clicking away saves, Escape cancels, and an empty name keeps the old one.
 */
function ProjectName({ name, onRename }: { name: string; onRename: (name: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(name);
  const input = useRef<HTMLInputElement>(null);
  const start = () => {
    setValue(name);
    setEditing(true);
  };
  useEffect(() => {
    if (editing) input.current?.select();
  }, [editing]);
  const save = () => {
    const next = value.trim();
    if (next && next !== name) onRename(next);
    setEditing(false);
  };
  if (editing)
    return (
      <input
        ref={input}
        value={value}
        maxLength={60}
        aria-label="Project name"
        onChange={(e) => setValue(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === "Enter") save();
          if (e.key === "Escape") setEditing(false);
        }}
        style={{ width: `${Math.max(10, value.length + 2)}ch` }}
        className="h-9 min-w-0 max-w-[320px] rounded-lg border border-neural bg-surface px-2 text-[14px] font-medium text-bone outline-none"
      />
    );
  return (
    <button
      type="button"
      onDoubleClick={start}
      onKeyDown={(e) => e.key === "Enter" && start()}
      title="Double-click to rename"
      className="group inline-flex h-9 min-w-0 items-center gap-1.5 rounded-lg px-2 text-[14px] font-medium text-bone transition-colors hover:bg-raised/60"
    >
      <span className="truncate">{name}</span>
      <PencilIcon className="h-3.5 w-3.5 shrink-0 text-dim opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
    </button>
  );
}

const PencilIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />
  </svg>
);

/**
 * NAV-01 / NAV-03 (iteration 4): the logo and "Back to website" on the left, always one click to
 * the landing page (with a question first during a recording or a live test); the projects next
 * to them; on the right the Pause button when live, the design notes, the
 * display controls and one status badge for the simulated data.
 */
function TopBar({
  project,
  live,
  paused,
  togglePause,
  notes,
  toggleNotes,
  extra,
  onLeaveSite,
  onProjects,
  projectsOpen,
  onRename,
}: {
  /** a new name for the open project */
  onRename: (name: string) => void;
  extra?: ReactNode;
  onLeaveSite: (e: React.MouseEvent) => void;
  project: ProjectData["project"];
  live: boolean;
  paused: boolean;
  togglePause: () => void;
  notes: boolean;
  toggleNotes: () => void;
  onProjects: () => void;
  projectsOpen: boolean;
}) {
  return (
    <div className="flex h-16 shrink-0 items-center gap-3 border-b border-raised bg-surface px-4 xl:gap-4 xl:px-5">
      <Link href="/" onClick={onLeaveSite} aria-label="Silvia website" className="rounded-md">
        <Wordmark />
      </Link>
      <Link
        href="/#try"
        onClick={onLeaveSite}
        className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-[14px] text-soft transition-colors hover:bg-raised/60 hover:text-bone"
      >
        <span aria-hidden="true">←</span> Back to website
      </Link>
      <span className="h-6 w-px bg-raised" aria-hidden="true" />
      <button
        type="button"
        onClick={onProjects}
        aria-pressed={projectsOpen}
        className={`inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border px-3 text-[14px] transition-colors ${
          projectsOpen ? "border-neural bg-neural/10 text-bone" : "border-raised text-soft hover:border-divider hover:text-bone"
        }`}
        title="All your projects, and New project"
      >
        <GridIcon />
        Projects
      </button>
      {/* iteration 5: double-click the name to rename the project, right there */}
      {project ? <ProjectName name={project.name} onRename={onRename} /> : <span className="min-w-0 truncate text-[14px] font-medium text-bone">New project</span>}

      <div className="ml-auto flex shrink-0 items-center gap-2 whitespace-nowrap xl:gap-3">
        {extra}
        {/* the safety control: wherever you are, one click stops every command (G-04: not a pink button) */}
        {live && (
          <button
            type="button"
            onClick={togglePause}
            className="relative inline-flex h-9 items-center gap-2 rounded-lg bg-neural px-3 text-[14px] font-semibold text-white transition-colors hover:bg-[#3b78f5] active:translate-y-px"
          >
            <Marker n={1} step={5} className="-left-3 -top-2" />
            <PauseIcon className="h-3.5 w-3.5" />
            {paused ? "Resume output" : "Pause output"}
          </button>
        )}
        {/* iteration 5: no wording switch in the prototype: one wording for everyone (words.tsx) */}
        {/* NAV-07: a button that opens a notes panel, labelled; it never changes the side menu */}
        <button
          type="button"
          aria-pressed={notes}
          onClick={toggleNotes}
          title="Numbered notes that explain each part of this screen, for reviewers of the design. Shortcut: N"
          className={`inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-[14px] transition-colors ${
            notes ? "border-neural bg-neural/10 text-bone" : "border-raised text-soft hover:border-divider hover:text-bone"
          }`}
        >
          <NoteIcon />
          <span className="hidden xl:inline">Design notes</span>
          <span className="sr-only xl:hidden">Design notes</span>
        </button>
        <span className="h-6 w-px bg-raised" aria-hidden="true" />
        <ThemeToggle variant="app" />
        <MotionToggle variant="app" />
        {/* D2: one disclaimer, as an obvious status badge */}
        <span
          tabIndex={0}
          role="note"
          title="Nothing here connects to real hardware. The headset, the wearer and every signal are simulated."
          aria-label="Demo with simulated data. Nothing here connects to real hardware: the headset, the wearer and every signal are simulated."
          className="inline-flex h-8 cursor-help items-center gap-1.5 whitespace-nowrap rounded-full border border-warn/60 px-3 text-[13px] font-medium text-warn"
        >
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-warn" />
          Demo · simulated data
        </span>
      </div>
    </div>
  );
}

type Status = ReactNode | { warn: string } | null;
const isWarn = (s: Status): s is { warn: string } => !!s && typeof s === "object" && "warn" in (s as object);

/**
 * D1 / NAV-06 (iteration 4): the one navigation and progress element. Each item looks and acts
 * like a link (hover, pointer, focus ring), shows done / current / not yet available, and names
 * what that step has produced (the old chain under the top bar is gone).
 */
function Menu({
  step,
  done,
  unlocked,
  go,
  needsModel,
  results,
  models,
  status,
}: {
  needsModel: boolean;
  step: number;
  done: boolean[];
  unlocked: (i: number) => boolean;
  go: (i: number) => void;
  /** how many test results are saved */
  results: number;
  /** iteration 5: how many model versions are kept */
  models: number;
  /** what each step has produced, one short line (amber when it needs you) */
  status: Status[];
}) {
  const W = useWords();
  const count = done.filter(Boolean).length;
  const lockReason = (i: number) =>
    i >= 4 && needsModel && (done[i] || done[i - 1]) ? `Train the ${W.profile} first` : i > 0 ? `Finish “${stepName(i - 1, W.tech)}” first` : "";
  const item = (current: boolean, open: boolean) =>
    `group flex w-full items-start gap-3 rounded-lg px-2.5 py-2.5 text-left text-[16px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-pulse ${
      current ? "bg-neural/10 text-bone ring-1 ring-inset ring-neural/40" : open ? "cursor-pointer text-soft hover:bg-raised/70 hover:text-bone" : "cursor-not-allowed text-dim"
    }`;
  return (
    <nav aria-label="Steps" className="relative flex w-[280px] shrink-0 flex-col gap-1 overflow-y-auto border-r border-raised bg-surface p-4" data-lenis-prevent>
      <Marker n={4} step={0} className="-right-3 top-3" />
      <div className="mb-2 flex items-baseline justify-between px-2.5">
        <span className="text-[14px] font-medium uppercase tracking-[0.1em] text-muted">Steps</span>
        <span className="text-[14px] text-muted">{count} of 6 done</span>
      </div>
      <ol className="flex flex-col gap-1">
        {STEPS.map((s, i) => {
          const current = i === step;
          const open = unlocked(i);
          const name = stepName(i, W.tech);
          const st = status[i];
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => open && go(i)}
                aria-disabled={!open || undefined}
                aria-current={current ? "step" : undefined}
                title={open ? undefined : lockReason(i)}
                className={item(current, open)}
              >
                <span
                  className={`mt-px flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[14px] font-medium ${
                    done[i] ? "border-neural bg-neural text-white" : current ? "border-pulse text-pulse" : "border-divider text-muted"
                  }`}
                >
                  {done[i] ? <CheckIcon className="h-3.5 w-3.5" /> : i + 1}
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className={current ? "font-semibold" : ""}>{name}</span>
                  {st && (open || done[i]) && (
                    <span className={`truncate text-[14px] ${isWarn(st) ? "text-warn" : "text-muted"}`}>{isWarn(st) ? st.warn : st}</span>
                  )}
                  <span className="sr-only">{done[i] ? ", done" : current ? ", current step" : open ? "" : `, not available yet: ${lockReason(i)}`}</span>
                </span>
                {!open && <LockIcon className="mt-1 h-3.5 w-3.5 text-dim" />}
                {open && !current && <span aria-hidden="true" className="mt-0.5 text-dim opacity-0 transition-opacity group-hover:opacity-100">›</span>}
              </button>
            </li>
          );
        })}
      </ol>
      {/* point 14: test results, always reachable */}
      <div className="relative mt-3 flex flex-col gap-1 border-t border-raised pt-3">
        <Marker n={8} step={5} className="-right-3 top-2" />
        <button type="button" onClick={() => go(RESULTS)} aria-current={step === RESULTS ? "page" : undefined} className={item(step === RESULTS, true)}>
          <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${step === RESULTS ? "border-pulse text-pulse" : "border-divider text-muted"}`}>
            <ListIcon />
          </span>
          <span className={`flex-1 ${step === RESULTS ? "font-semibold" : ""}`}>{stepName(RESULTS, W.tech)}</span>
          <span className="text-[14px] text-muted">{results}</span>
        </button>
        {/* iteration 5: every trained model version (a model page counts as here) */}
        <button type="button" onClick={() => go(MODELS)} aria-current={step === MODELS || step === VERSION ? "page" : undefined} className={item(step === MODELS || step === VERSION, true)}>
          <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${step === MODELS || step === VERSION ? "border-pulse text-pulse" : "border-divider text-muted"}`}>
            <LayersIcon />
          </span>
          <span className={`flex-1 ${step === MODELS || step === VERSION ? "font-semibold" : ""}`}>{stepName(MODELS)}</span>
          <span className="text-[14px] text-muted">{models}</span>
        </button>
        {/* one real-world example, open any time */}
        <button type="button" onClick={() => go(USE_CASE)} aria-current={step === USE_CASE ? "page" : undefined} className={item(step === USE_CASE, true)}>
          <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${step === USE_CASE ? "border-pulse text-pulse" : "border-divider text-muted"}`}>
            <HandIcon />
          </span>
          <span className={`flex-1 ${step === USE_CASE ? "font-semibold" : ""}`}>{stepName(USE_CASE)}</span>
        </button>
        {/* iteration 5: the whole system, its plugins and what's simulated, open any time */}
        <button type="button" onClick={() => go(SYSTEM)} aria-current={step === SYSTEM ? "page" : undefined} className={item(step === SYSTEM, true)}>
          <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${step === SYSTEM ? "border-pulse text-pulse" : "border-divider text-muted"}`}>
            <FlowIcon />
          </span>
          <span className={`flex-1 ${step === SYSTEM ? "font-semibold" : ""}`}>{stepName(SYSTEM)}</span>
        </button>
      </div>
    </nav>
  );
}

const HandIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden="true">
    <path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11V4.5a1.5 1.5 0 0 1 3 0V12M14 11.5V6a1.5 1.5 0 0 1 3 0v8a6 6 0 0 1-6 6h-.5a5.5 5.5 0 0 1-4.6-2.5L4 14.5a1.5 1.5 0 0 1 2.5-1.6L8 15" />
  </svg>
);

const FlowIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden="true">
    <rect x="3" y="9" width="5" height="6" rx="1" />
    <rect x="16" y="9" width="5" height="6" rx="1" />
    <path d="M8 12h8M13 9.5l3 2.5-3 2.5" />
  </svg>
);

/** iteration 5: stacked versions, for Models */
const LayersIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden="true">
    <path d="M12 4l8 4-8 4-8-4z" />
    <path d="M4 12l8 4 8-4" />
    <path d="M4 16l8 4 8-4" />
  </svg>
);
const ListIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" className="h-3.5 w-3.5" aria-hidden="true">
    <path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />
  </svg>
);

const GridIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true">
    <rect x="4" y="4" width="6.5" height="6.5" rx="1" />
    <rect x="13.5" y="4" width="6.5" height="6.5" rx="1" />
    <rect x="4" y="13.5" width="6.5" height="6.5" rx="1" />
    <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1" />
  </svg>
);

const NoteIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true">
    <path d="M6 3.5h9l3.5 3.5v13.5H6z" />
    <path d="M9 11h6M9 14.5h6M9 7.5h3" />
  </svg>
);

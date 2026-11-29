/**
 * The Silvia prototype (PROTOTYPE_PLAN.md): one screen per step of user story map v2.
 * Everything is simulated in the browser; nothing talks to real hardware.
 */

export const STEPS = [
  { id: "setup", name: "Set up", tech: "Set up" },
  { id: "connect", name: "Connect headset", tech: "Connect headset" },
  { id: "record", name: "Record data", tech: "Record data" },
  { id: "train", name: "Train profile", tech: "Train model" },
  { id: "send", name: "Send to an app", tech: "Send to an app" },
  { id: "test", name: "Test and improve", tech: "Test and improve" },
] as const;
export const stepName = (i: number, tech = false) =>
  i === RESULTS ? (tech ? "Runs" : "Test results") : i === USE_CASE ? "Example: hand rehab" : tech ? STEPS[i].tech : STEPS[i].name;
/** the 7th item in the menu (point 14): every saved test result, always reachable; not a step */
export const RESULTS = 6;
/** the 8th item: one real-world example of what the training is for (point 6 of the second round) */
export const USE_CASE = 7;

/** the headset is chosen in Connect only (point 4), so a project is a name and a ready-made setup */
export type Project = { name: string; template: "hands" };

export type Headset = {
  id: string;
  name: string;
  brand: string;
  /** how it talks to the computer */
  link: string;
  /** sensor names, in the order the signal chart draws them */
  sensors: string[];
  count: number;
  rate: string;
  /** the prototype's scripted failure: this one is never found */
  fails?: boolean;
};

/** none: no headset · checking: first sensor check · issue: a sensor needs adjusting · good: every sensor is fine */
export type Signal = "none" | "checking" | "issue" | "good";

export const DEVICES: Headset[] = [
  // the simulated headset sits over the hand areas of the brain, as a left/right-hand profile needs (the data scientist review, finding 2)
  { id: "sim", name: "Simulated headset", brand: "Silvia", link: "Built in", sensors: ["C3", "Cz", "C4", "CPz"], count: 4, rate: "256 Hz" },
  { id: "muse", name: "Muse S", brand: "Interaxon", link: "Bluetooth", sensors: ["TP9", "AF7", "AF8", "TP10"], count: 4, rate: "256 Hz" },
  {
    id: "openbci",
    name: "OpenBCI Cyton",
    brand: "OpenBCI",
    link: "USB receiver",
    sensors: ["FC3", "FC4", "C3", "Cz", "C4", "CP3", "CPz", "CP4"],
    count: 8,
    rate: "250 Hz",
  },
];

/** headsets that aren't supported yet: listed so it's clear, with "I want this" (point 7 of the second round) */
export type LaterHeadset = { id: string; name: string; short: string; brand: string; count: number; link: string };
/** HS-01 / D3 (iteration 4): shown greyed out and can't be chosen, so nobody picks one that would fail */
export const LATER_DEVICES: LaterHeadset[] = [
  { id: "emotiv", name: "Emotiv EPOC X", short: "EPOC X", brand: "Emotiv", count: 14, link: "USB receiver or Bluetooth" },
  { id: "ganglion", name: "OpenBCI Ganglion", short: "Ganglion", brand: "OpenBCI", count: 4, link: "Bluetooth" },
  { id: "insight", name: "Emotiv Insight", short: "Insight", brand: "Emotiv", count: 5, link: "Bluetooth" },
  { id: "unicorn", name: "Unicorn Hybrid Black", short: "Unicorn", brand: "g.tec", count: 8, link: "Bluetooth" },
  { id: "muse2", name: "Muse 2", short: "Muse 2", brand: "Interaxon", count: 4, link: "Bluetooth" },
];

/** quality is 0–1; below these it is fair, then poor */
export const GOOD = 0.75;
export const FAIR = 0.5;
export type Level = "good" | "fair" | "poor";
export const level = (q: number): Level => (q >= GOOD ? "good" : q >= FAIR ? "fair" : "poor");

/* ── Record data and Train model (chunk 2) ─────────────────── */

export type Cue = "LEFT" | "RIGHT";
export type Trial = {
  n: number;
  cue: Cue;
  /** why a trial was flagged; noisy trials are left out of training unless the user adds them back */
  noisy: false | "Blink" | "Movement";
  use: boolean;
};
/**
 * a recording (Technical: a session) of one wearer; the code is never a name.
 * `consentRef` (iteration 4, D7): an optional reference to where consent is documented, like a form ID.
 */
export type Session = { wearer: string; access: "me" | "team"; trials: Trial[]; consentRef?: string };

/**
 * REC-06 (iteration 4): training needs at least this many clean tries of each hand (12 in all)
 * for a profile whose score can be told apart from guessing. 20 tries usually give that,
 * after the noisy ones are set aside.
 */
export const MIN_PER_HAND = 6;
export const MIN_CLEAN = MIN_PER_HAND * 2;
export const RECOMMENDED_TRIES = 20;

/** the order of cues in a batch of trials, and which trials of a batch are noisy (scripted for testing) */
export const CUE_ORDER: Cue[] = ["LEFT", "RIGHT", "RIGHT", "LEFT", "RIGHT", "LEFT", "LEFT", "RIGHT"];
export const NOISE_AT: Record<number, Trial["noisy"]> = { 2: "Blink", 5: "Movement", 13: "Blink", 27: "Movement" };

/** the trials a batch of recording produces, numbered from `start + 1` */
export const batch = (start: number, of: number): Trial[] =>
  Array.from({ length: of }, (_, i) => {
    const noisy = NOISE_AT[i] ?? false;
    return { n: start + i + 1, cue: CUE_ORDER[i % CUE_ORDER.length], noisy, use: !noisy };
  });

export type Model = {
  version: number;
  /** which trials it was trained on; new tries since are tries it has never seen */
  signature: string;
  used: number;
  accuracy: number;
  /** the likely range of the accuracy, from how many tries it was checked on (95% Wilson interval) */
  low: number;
  high: number;
  /** milliseconds of processing per command; each command also reads WINDOW_MS of signal */
  latency: number;
  /** a new profile, or an update of an earlier version (point 2 of the second round) */
  kind: "new" | "update";
  from?: number;
  at: Date;
  per: Record<Cue, { ok: number; total: number }>;
  /** trials it got wrong, or got right without being sure */
  unsure: { n: number; cue: Cue; conf: number; wrong: boolean }[];
  /** how sure it was on each trial it trained on (used to preview the safety gate) */
  conf: number[];
  ready: boolean;
};

/** a profile is good enough to test live from this accuracy, if its likely range is also above guessing */
export const READY = 0.7;
/** every command reads this much of the latest signal (the data scientist review, finding 6) */
export const WINDOW_MS = 1000;

/** how far the accuracy could be off with this few tries: a 95% Wilson interval */
export function range(p: number, n: number): [number, number] {
  if (!n) return [0, 1];
  const z = 1.96,
    z2 = z * z;
  const c = (p + z2 / (2 * n)) / (1 + z2 / n);
  const h = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / (1 + z2 / n);
  return [Math.max(0, c - h), Math.min(1, c + h)];
}

/**
 * Scoring a profile on tries it has never seen, without training (the check on a new day, or
 * on tries recorded since). Simulated: a little below its training score, as new data usually is.
 */
export function checkOn(model: Model, tries: Trial[]) {
  const n = tries.filter((t) => t.use).length;
  return { n, ok: Math.round(n * Math.max(0.5, model.accuracy - 0.04)) };
}

export const signature = (trials: Trial[]) => trials.map((t) => `${t.n}${t.use ? "+" : "-"}`).join(",");

/**
 * Simulated training, consistent with the trials used: a few mistakes, mostly on RIGHT,
 * and fewer once there is more data (so "record more, retrain" visibly helps).
 */
export function trainModel(trials: Trial[], version: number, kind: Model["kind"] = "new", from?: number): Model {
  const used = trials.filter((t) => t.use);
  const n = used.length;
  const errors = Math.max(1, Math.round(n * (n >= 12 ? 0.1 : 0.17)));
  const pools: Record<Cue, Trial[]> = {
    RIGHT: used.filter((t) => t.cue === "RIGHT").reverse(),
    LEFT: used.filter((t) => t.cue === "LEFT").reverse(),
  };
  const wrong = new Set<number>();
  const wrongPer: Record<Cue, number> = { LEFT: 0, RIGHT: 0 };
  for (let k = 0; wrong.size < errors && k < n * 2; k++) {
    const cue: Cue = k % 2 === 0 ? "RIGHT" : "LEFT";
    // never all of one command wrong
    if (wrongPer[cue] >= pools[cue].length - 1) continue;
    const t = pools[cue].find((x) => !wrong.has(x.n));
    if (!t) continue;
    wrong.add(t.n);
    wrongPer[cue]++;
  }
  const per: Model["per"] = { LEFT: { ok: 0, total: 0 }, RIGHT: { ok: 0, total: 0 } };
  for (const t of used) {
    per[t.cue].total++;
    if (!wrong.has(t.n)) per[t.cue].ok++;
  }
  const unsure: Model["unsure"] = used
    .filter((t) => wrong.has(t.n))
    .map((t) => ({ n: t.n, cue: t.cue, conf: 0.52 + ((t.n * 7) % 9) / 100, wrong: true }));
  const near = used.find((t) => !wrong.has(t.n) && t.cue === "RIGHT");
  if (near) unsure.push({ n: near.n, cue: near.cue, conf: 0.61, wrong: false });
  const accuracy = n ? (n - wrong.size) / n : 0;
  const [low, high] = range(accuracy, n);
  const conf = used.map((t) => {
    const u = unsure.find((x) => x.n === t.n);
    return u ? u.conf : 0.72 + ((t.n * 37) % 24) / 100;
  });
  return {
    version,
    signature: signature(trials),
    used: n,
    accuracy,
    low,
    high,
    latency: 15,
    kind,
    from,
    at: new Date(),
    per,
    unsure,
    conf,
    // ready only when the likely range is above guessing too (finding 1)
    ready: accuracy >= READY && low > 0.5,
  };
}

/* ── Send to an app and Test and improve (chunk 3) ─────────── */

export type Target = "game" | "app";
export type Action = "left" | "right" | "none";
/** where commands go, what each one does, and how sure the model must be (the safety gate) */
export type Speed = "slow" | "normal" | "fast";
export type Output = { target: Target; map: Record<Cue, Action>; threshold: number; speed: Speed };
/** the safety gate starts at 75%, so it isn't confused with the 70% "ready" line for accuracy */
export const DEFAULT_OUTPUT: Output = { target: "game", map: { LEFT: "left", RIGHT: "right" }, threshold: 0.75, speed: "normal" };
/** one decoded command every … ms in the demo game */
export const SPEED_MS: Record<Speed, number> = { slow: 1000, normal: 800, fast: 600 };

/** the catalogue on Send to an app: two work today, the rest collect "I want this" requests */
export type Integration = { id: string; name: string; text: string; group: "ready" | "later"; target?: Target; icon: string };
/** plain group names; the product names are in each one's text (the clarity review, finding 3) */
export const GROUPS = [
  { id: "ready", name: "Ready now" },
  { id: "later", name: "Coming later" },
] as const;
/** OUT-01 (iteration 4): `does` says in one line what each target does with LEFT and RIGHT */
export const INTEGRATIONS: (Integration & { does: string })[] = [
  { id: "game", name: "Demo game", text: "Move a dot to a target. Built in.", does: "LEFT moves a dot one step left, RIGHT one step right. Built into Silvia, for testing.", group: "ready", target: "game", icon: "game" },
  { id: "app", name: "Your app", text: "Any language, over a WebSocket. With a code snippet.", does: "Your app receives a small message for each command and decides what LEFT and RIGHT do.", group: "ready", target: "app", icon: "code" },
  { id: "ros", name: "Robot arm", text: "ROS 2: robot arms and mobile robots.", does: "LEFT turns the gripper left, RIGHT turns it right, over ROS 2.", group: "later", icon: "arm" },
  { id: "engines", name: "Game engines", text: "Unity and Unreal Engine: games and simulations.", does: "LEFT and RIGHT become inputs in a Unity or Unreal game, like steering.", group: "later", icon: "cube" },
  { id: "vr", name: "VR headsets", text: "Meta Quest and WebXR: hands and menus in VR.", does: "LEFT and RIGHT pick the previous or next item in a VR menu.", group: "later", icon: "goggles" },
  { id: "boards", name: "Small devices", text: "Arduino and Raspberry Pi: motors, lights and home-made devices.", does: "LEFT and RIGHT switch a motor or a light on an Arduino or Raspberry Pi.", group: "later", icon: "chip" },
  { id: "keys", name: "Keyboard & mouse", text: "Control any app on the computer.", does: "LEFT and RIGHT press the arrow keys, so any app on the computer can use them.", group: "later", icon: "keys" },
];
export const ACTION_LABEL: Record<Target, Record<Action, string>> = {
  game: { left: "The dot moves left", right: "The dot moves right", none: "Nothing happens" },
  app: { left: "Your app moves left", right: "Your app moves right", none: "Your app does nothing" },
};

/** a saved test result (Technical: a run), compared side by side in Test results (point 14) */
export type Run = {
  n: number;
  /** the profile (model) version it used, its score and how many tries it was trained on */
  model: number;
  accuracy: number;
  tries: number;
  /** the safety minimum used */
  threshold: number;
  targets: number;
  hits: number;
  byHand: number;
  missed: number;
  wrong: number;
  ignored: number;
  /** commands that moved the dot toward the target, of those sent (not ignored) */
  toward: number;
  sent: number;
  delay: number;
  worst: number;
  at: Date;
  wearer: string;
  seed: number;
  /** RUN-01 (iteration 4): the setup the test ran with, so tests can be compared fairly */
  setup?: RunSetup;
  /** stopped before its last target: scored on the targets it tried, with no verdict */
  stopped?: boolean;
};
/** what a test stores about how it was run (RUN-01) */
export type RunSetup = {
  /** the dot speed and how many targets */
  speed: Speed;
  /** noisy tries the profile was trained on (switched back on), of all noisy tries */
  noisyUsed: number;
  noisyTotal: number;
  headset: string;
  /** "4 of 4 good" */
  sensors: string;
  /** optional notes, written after the test */
  cap?: string;
  felt?: string;
};
export const runName = (r: { n: number }, tech = false) => (tech ? `run-${String(r.n).padStart(3, "0")}` : `Test ${r.n}`);

/**
 * The fixed seeds of the sample tests behind `?demo=7` and `?demo=8`, so those screens always look
 * the same. Live tests take a fresh seed each time (freshSeed, RUN-02 in iteration 4).
 */
export const SEEDS = [1562, 69, 12, 237];

/* ── the demo game's test (Test and improve) ───────────────── */

/** the target of each round: left or right of the centre */
export const SIDES: Cue[] = ["LEFT", "RIGHT", "RIGHT", "LEFT", "RIGHT", "LEFT", "LEFT", "RIGHT", "LEFT", "RIGHT"];
export const SLOTS = 7;
export const CENTER = 3;
/** commands allowed per target (L6): the target is two steps away */
export const MAX_CMDS = 5;
export const goalOf = (c: Cue) => CENTER + (c === "LEFT" ? -2 : 2);
export const other = (c: Cue): Cue => (c === "LEFT" ? "RIGHT" : "LEFT");
/** the same small random generator everywhere, so a seed always gives the same test */
export const nextRand = (s: number) => (s * 9301 + 49297) % 233280;

/**
 * One decoded command. RUN-02 (iteration 4): right or wrong at random, about as often as the
 * profile's accuracy says (a little worse live than in training), so two tests with the same
 * settings don't come out the same.
 */
export function decode(_k: number, target: Cue, accuracy: number, rand: () => number) {
  const live = Math.min(0.94, Math.max(0.55, accuracy - 0.03));
  const correct = rand() < live;
  const cue = correct ? target : other(target);
  const conf = correct ? 0.6 + rand() * 0.37 : 0.5 + rand() * 0.3;
  return { cue, conf };
}

/** a fresh seed for each live test (RUN-02); the sample data behind ?demo= keeps the fixed SEEDS */
export const freshSeed = () => 1 + Math.floor(Math.random() * 233279);

/** LIVE-04: how many targets a test has; 10 by default */
export const TARGET_COUNTS = [6, 10, 16] as const;
export const sidesFor = (n: number): Cue[] => Array.from({ length: n }, (_, i) => SIDES[i % SIDES.length]);
/** about how many targets random commands would reach (4 of 10) */
export const chanceOf = (n: number) => Math.round(n * 0.4);
/** fewer targets than this can't be compared with guessing in any useful way */
export const MIN_FOR_CHANCE = 5;
/** "guessing: about 4", or why there's no comparison */
export const chanceText = (n: number) => (n >= MIN_FOR_CHANCE ? `guessing: about ${chanceOf(n)}` : "too few targets to compare with guessing");

/** the settings a live test runs with; "Run another test" shows them again, pre-filled (LIVE-04) */
export type TestSettings = { targets: number; threshold: number; speed: Speed };

/* ── a live test's log, and a project as the prototype keeps it (iteration 4) ── */

export type Outcome = "moved" | "wrong" | "ignored" | "manual";
export type Cmd = { id: number; cue: Cue | null; conf: number; outcome: Outcome; dir: number; delay: number };
export type Round = { target: Cue; cmds: Cmd[]; result: "hit" | "miss" | "manual" | null };
/** NAV-05: the last finished test of a project, kept when you leave Test and improve and come back */
export type LastTest = { rounds: Round[]; stopped: boolean; saved: Run | null; settings: TestSettings };

/**
 * NAV-02 / NAV-05 (iteration 4): everything one project holds. The prototype keeps a list of
 * these in local storage, so you can open an earlier project, start a new one, and never lose a
 * result by moving between screens or reloading the page.
 */
export type ProjectData = {
  id: string;
  /** null until "Create project" on Set up */
  project: Project | null;
  step: number;
  done: boolean[];
  session: Session | null;
  profiles: Model[];
  /** the profile version in use, or null when none is */
  inUse: number | null;
  output: Output;
  /** how many targets the next live test has (LIVE-04) */
  targets: number;
  runs: Run[];
  lastTest: LastTest | null;
  /** when it last changed, ms */
  updated: number;
};

export const emptyProject = (id: string): ProjectData => ({
  id,
  project: null,
  step: 0,
  done: STEPS.map(() => false),
  session: null,
  profiles: [],
  inUse: null,
  output: DEFAULT_OUTPUT,
  targets: 10,
  runs: [],
  lastTest: null,
  updated: Date.now(),
});

/**
 * A whole test without anyone watching or taking over: the numbers a live test with this
 * profile, mapping and seed ends with. Used for the sample results behind `?demo=7`.
 */
export function simulateRun(model: Model, output: Output, seed: number, extra: { n: number; wearer: string; at: Date; setup?: RunSetup }): Run {
  let s = seed;
  const rand = () => (s = nextRand(s)) / 233280;
  let k = 0;
  let hits = 0;
  let wrong = 0;
  let ignored = 0;
  let toward = 0;
  const delays: number[] = [];
  for (const target of SIDES) {
    let pos = CENTER;
    for (let n = 1; n <= MAX_CMDS; n++) {
      const { cue, conf } = decode(k++, target, model.accuracy, rand);
      const act = output.map[cue];
      const gated = conf < output.threshold || act === "none";
      const dir = gated ? 0 : act === "left" ? -1 : 1;
      pos = Math.min(SLOTS - 1, Math.max(0, pos + dir));
      delays.push(WINDOW_MS + model.latency + Math.round(rand() * 22 - 11));
      if (gated) ignored++;
      else if (dir !== (target === "LEFT" ? -1 : 1)) wrong++;
      else toward++;
      if (pos === goalOf(target)) {
        hits++;
        break;
      }
    }
  }
  return {
    ...extra,
    model: model.version,
    accuracy: model.accuracy,
    tries: model.used,
    threshold: output.threshold,
    targets: SIDES.length,
    hits,
    byHand: 0,
    missed: SIDES.length - hits,
    wrong,
    ignored,
    toward,
    sent: toward + wrong,
    delay: Math.round(delays.reduce((a, b) => a + b, 0) / delays.length),
    worst: Math.max(...delays),
    seed,
  };
}

/* ── errors the facilitator can trigger (point 12) ───────────── */

export type Fault = "bluetooth" | "notfound" | "battery" | "lost" | "few";
export const FAULTS: { id: Fault; name: string; where: string }[] = [
  { id: "bluetooth", name: "Bluetooth is off", where: "next search" },
  { id: "notfound", name: "Headset not found", where: "next search" },
  { id: "battery", name: "Low battery", where: "next connection" },
  { id: "lost", name: "Connection lost", where: "next recording or live test" },
  { id: "few", name: "Too few clean tries", where: "next recording" },
];

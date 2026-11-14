/**
 * The Silvia prototype (PROTOTYPE_PLAN.md): one screen per step of user story map v2.
 * Everything is simulated in the browser; nothing talks to real hardware.
 */

export const STEPS = [
  { id: "setup", name: "Set up" },
  { id: "connect", name: "Connect headset" },
  { id: "record", name: "Record data" },
  { id: "train", name: "Train model" },
  { id: "send", name: "Send to an app" },
  { id: "test", name: "Test and improve" },
] as const;

export type Project = { name: string; template: "hands"; simulated: boolean };

export type Headset = {
  id: string;
  name: string;
  brand: string;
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
  { id: "sim", name: "Simulated headset", brand: "Silvia", sensors: ["TP9", "AF7", "AF8", "TP10"], count: 4, rate: "256 Hz" },
  { id: "muse", name: "Muse S", brand: "Interaxon", sensors: ["TP9", "AF7", "AF8", "TP10"], count: 4, rate: "256 Hz" },
  {
    id: "openbci",
    name: "OpenBCI Cyton",
    brand: "OpenBCI",
    sensors: ["FC3", "FC4", "C3", "Cz", "C4", "CP3", "CPz", "CP4"],
    count: 8,
    rate: "250 Hz",
  },
  { id: "emotiv", name: "Emotiv EPOC X", brand: "Emotiv", sensors: ["AF3", "F7", "F3", "FC5", "T7", "P7", "O1", "O2", "P8", "T8", "FC6", "F4", "F8", "AF4"], count: 14, rate: "256 Hz", fails: true },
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
export type Session = { participant: string; access: "me" | "team"; trials: Trial[] };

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
  /** which trials it was trained on; recording or re-selecting trials makes it out of date */
  signature: string;
  used: number;
  accuracy: number;
  /** milliseconds from brain signal to command */
  latency: number;
  per: Record<Cue, { ok: number; total: number }>;
  /** trials it got wrong, or got right without being sure */
  unsure: { n: number; cue: Cue; conf: number; wrong: boolean }[];
  /** how sure it was on each trial it trained on (used to preview the safety gate) */
  conf: number[];
  ready: boolean;
};

/** a model is good enough to try live above this accuracy */
export const READY = 0.7;

export const signature = (trials: Trial[]) => trials.map((t) => `${t.n}${t.use ? "+" : "-"}`).join(",");

/**
 * Simulated training, consistent with the trials used: a few mistakes, mostly on RIGHT,
 * and fewer once there is more data (so "record more, retrain" visibly helps).
 */
export function trainModel(trials: Trial[], version: number): Model {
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
  const conf = used.map((t) => {
    const u = unsure.find((x) => x.n === t.n);
    return u ? u.conf : 0.72 + ((t.n * 37) % 24) / 100;
  });
  return {
    version,
    signature: signature(trials),
    used: n,
    accuracy,
    latency: 168 - Math.min(n, 20),
    per,
    unsure,
    conf,
    ready: accuracy >= READY,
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
export type Integration = { id: string; name: string; text: string; group: "apps" | "robots" | "xr"; target?: Target; icon: string };
export const GROUPS = [
  { id: "apps", name: "Apps and games" },
  { id: "robots", name: "Robots" },
  { id: "xr", name: "VR and XR" },
] as const;
export const INTEGRATIONS: Integration[] = [
  { id: "game", name: "Demo game", text: "Move a dot to a target. Built in.", group: "apps", target: "game", icon: "game" },
  { id: "app", name: "Your app", text: "JavaScript or Python, with a snippet.", group: "apps", target: "app", icon: "code" },
  { id: "unity", name: "Unity", text: "Games and simulations.", group: "apps", icon: "cube" },
  { id: "keys", name: "Keyboard & mouse", text: "Control any app on the computer.", group: "apps", icon: "keys" },
  { id: "ros", name: "ROS 2", text: "Robot arms and mobile robots.", group: "robots", icon: "arm" },
  { id: "arduino", name: "Arduino", text: "Motors, lights and small builds.", group: "robots", icon: "chip" },
  { id: "pi", name: "Raspberry Pi", text: "Home-made devices and kiosks.", group: "robots", icon: "chip" },
  { id: "quest", name: "Meta Quest", text: "Hands and menus in VR.", group: "xr", icon: "goggles" },
  { id: "webxr", name: "WebXR", text: "VR and AR in the browser.", group: "xr", icon: "goggles" },
  { id: "unreal", name: "Unreal Engine", text: "High-end VR worlds.", group: "xr", icon: "cube" },
];
export const ACTION_LABEL: Record<Target, Record<Action, string>> = {
  game: { left: "Move left", right: "Move right", none: "Do nothing" },
  app: { left: "Send “left”", right: "Send “right”", none: "Send nothing" },
};

export type Run = { id: string; model: number; targets: number; hits: number; byHand: number; delay: number };

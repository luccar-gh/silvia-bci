/**
 * Iteration 5: the numbers behind the Technical details views (raw signal, spectrum, ERD, metrics,
 * model comparison, live metrics). Everything is simulated, but it follows from the project's own
 * data: the headset's sensors, the recorded tries, the trained profile and the last live test, so
 * the views agree with the rest of the prototype.
 */
import {
  ALGOS,
  ALGO_IDS,
  MIN_FOR_CHANCE,
  SPEED_MS,
  WINDOW_MS,
  chanceOf,
  range,
  trainModel,
  type Algo,
  type Cue,
  type Headset,
  type LastTest,
  type Model,
  type Run,
  type Session,
  type Signal,
  type Speed,
  type Trial,
} from "./model";

/** a small seeded random generator, so a view always draws the same thing for the same data */
export function rng(seed: number) {
  // the seed is mixed first: small seeds would otherwise start with tiny values
  let s = ((Math.abs(Math.floor(seed)) * 2654435761) % 2147483646) + 1;
  const next = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  next();
  next();
  return next;
}
const gauss = (r: () => number) => {
  const u = Math.max(1e-9, r());
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
};

/* ── sensors (Connect headset) ─────────────────────────────── */

export type SensorRow = {
  code: string;
  /** contact, 0–1 (the same scale as the Connect screen) */
  quality: number;
  /** contact impedance, kΩ */
  impedance: number;
  /** signal size, µV RMS, 8–30 Hz */
  rms: number;
  /** mains hum at 50 Hz, µV */
  line: number;
  /** contact over the last 60 s, one value a second */
  history: number[];
};

/** the sensor that needs adjusting is the last one (as on the Connect screen) */
export function sensorReport(headset: Headset, signal: Signal): SensorRow[] {
  const last = headset.sensors.length - 1;
  return headset.sensors.map((code, i) => {
    const r = rng(17 + i * 31);
    const poor = signal === "issue" && i === last;
    const history = Array.from({ length: 60 }, (_, k) => {
      if (poor) return 0.28 + r() * 0.08;
      // the fixed sensor came up from poor contact about 20 s ago
      if (signal === "good" && i === last && k < 40) return k < 34 ? 0.29 + r() * 0.07 : 0.3 + ((k - 34) / 6) * 0.58;
      return Math.min(0.98, 0.86 + r() * 0.1);
    });
    const quality = history[history.length - 1];
    return {
      code,
      quality,
      impedance: poor ? 48 + r() * 12 : 3.5 + r() * 4.5,
      rms: poor ? 31 + r() * 8 : 9 + r() * 5,
      line: poor ? 8.5 + r() * 3 : 0.6 + r() * 0.9,
      history,
    };
  });
}

/** good under 10 kΩ, fair under 25 */
export const impedanceLevel = (k: number) => (k < 10 ? "good" : k < 25 ? "fair" : "poor");

/**
 * A few seconds of one sensor's signal, µV, at 256 Hz. `filtered`: after the notch and the 8–30 Hz
 * band-pass (the slow drift, the hum and most noise gone). `erd`: from–to seconds where the rhythm
 * weakens (imagined movement on the other side of the head). `blink` / `move`: an artifact at a time.
 */
export function trace(
  seed: number,
  seconds: number,
  opts: { filtered?: boolean; poor?: boolean; erd?: [number, number]; blink?: number; blinkSize?: number; move?: number; rate?: number } = {},
) {
  const rate = opts.rate ?? 256;
  const n = Math.round(seconds * rate);
  const r = rng(seed);
  const fa = 9.5 + r() * 2;
  const fb = 18 + r() * 6;
  const ph = [r() * 6.28, r() * 6.28, r() * 6.28, r() * 6.28];
  const out = new Float32Array(n);
  let pink = 0;
  for (let k = 0; k < n; k++) {
    const t = k / rate;
    const env = 0.7 + 0.3 * Math.sin(t * 1.3 + ph[3]);
    let a = 1;
    if (opts.erd && t > opts.erd[0] && t < opts.erd[1]) {
      const into = Math.min(1, (t - opts.erd[0]) / 0.5, (opts.erd[1] - t) / 0.4);
      a = 1 - 0.62 * into;
    }
    let v = (11 * env * Math.sin(2 * Math.PI * fa * t + ph[0]) + 4 * Math.sin(2 * Math.PI * fb * t + ph[1])) * a;
    pink = pink * 0.9 + gauss(r) * 1.6;
    v += opts.filtered ? pink * 0.35 : pink;
    if (!opts.filtered) {
      v += 14 * Math.sin(2 * Math.PI * 0.4 * t + ph[2]) + 6 * Math.sin(2 * Math.PI * 5.5 * t + ph[1]);
      v += (opts.poor ? 18 : 1.2) * Math.sin(2 * Math.PI * 50 * t);
      if (opts.poor) v += gauss(r) * 9;
    }
    if (opts.blink !== undefined) {
      const d = t - opts.blink;
      if (d > 0 && d < 0.4) v += (opts.filtered ? 0.2 : 1) * (opts.blinkSize ?? 120) * Math.sin((d / 0.4) * Math.PI);
    }
    if (opts.move !== undefined) {
      const d = t - opts.move;
      if (d > 0 && d < 1.1) v += (opts.filtered ? 40 : 170) * Math.sin((d / 1.1) * Math.PI) * Math.sin(2 * Math.PI * 2.2 * d);
    }
    out[k] = v;
  }
  return out;
}

/** power spectrum, dB (10·log10 µV²/Hz), 1–60 Hz in 0.5 Hz steps */
export function spectrum(seed: number, opts: { poor?: boolean; filtered?: boolean } = {}) {
  const r = rng(seed);
  const fa = 9.5 + r() * 2;
  const fb = 19 + r() * 4;
  const pts: [number, number][] = [];
  for (let f = 1; f <= 60; f += 0.5) {
    let p = 18 / Math.pow(f, 1.1);
    p += 7 * Math.exp(-((f - fa) ** 2) / 2.2);
    p += 1.4 * Math.exp(-((f - fb) ** 2) / 10);
    const line = (opts.poor ? 260 : 3) * Math.exp(-((f - 50) ** 2) / 0.3);
    p += opts.filtered ? line * 0.01 : line;
    if (opts.poor) p += 0.9;
    if (opts.filtered && (f < 8 || f > 30)) p *= f < 8 ? Math.pow(f / 8, 4) : Math.pow(30 / f, 6);
    pts.push([f, 10 * Math.log10(p * (0.92 + r() * 0.16))]);
  }
  return pts;
}

/* ── recordings (Record data) ──────────────────────────────── */

/** the sensor over the other side of the head from the imagined hand, and the one on the same side */
export const motorPair = (sensors: string[]) => {
  const pairs: [string, string][] = [
    ["C3", "C4"],
    ["FC3", "FC4"],
    ["CP3", "CP4"],
    ["TP9", "TP10"],
  ];
  const p = pairs.find(([a, b]) => sensors.includes(a) && sensors.includes(b)) ?? [sensors[0], sensors[sensors.length - 1]];
  return { left: p[0], right: p[1] };
};

/** imagining the LEFT hand weakens the rhythm over the right side of the head, and the other way round */
export const contralateral = (cue: Cue, sensors: string[]) => {
  const p = motorPair(sensors);
  return cue === "LEFT" ? p.right : p.left;
};

/** one try, from 1 s before the cue to 4 s after it, every sensor */
export function epoch(t: Trial, sensors: string[], filtered: boolean) {
  const target = contralateral(t.cue, sensors);
  return sensors.map((s, i) => ({
    code: s,
    data: trace(t.n * 101 + i * 7, 5, {
      filtered,
      erd: s === target ? [1.3, 5] : undefined,
      blink: t.noisy === "Blink" ? 2.1 : undefined,
      move: t.noisy === "Movement" ? 2.4 : undefined,
    }),
  }));
}

/** peak-to-peak of a try's raw signal, µV: what the artifact check compares with 100 µV */
export function peakToPeak(t: Trial) {
  const r = rng(t.n * 13 + 5);
  if (t.noisy === "Blink") return 142 + r() * 48;
  if (t.noisy === "Movement") return 208 + r() * 70;
  return 46 + r() * 38;
}
export const ARTIFACT_UV = 100;

/**
 * Event-related desynchronization: the 8–13 Hz power of the two motor sensors over the try, as a
 * change from the second before the cue (%), averaged over the clean tries of each hand. Fewer tries
 * make a noisier average, as on real data.
 */
export function erdCurves(trials: Trial[], sensors: string[]) {
  const pair = motorPair(sensors);
  const clean = trials.filter((t) => t.use && !t.noisy);
  const curve = (cue: Cue, sensor: string) => {
    const of = clean.filter((t) => t.cue === cue);
    const contra = contralateral(cue, sensors) === sensor;
    const r = rng((cue === "LEFT" ? 3 : 5) * (sensor === pair.left ? 7 : 11) + of.length);
    const noise = 9 / Math.sqrt(Math.max(1, of.length));
    const pts: [number, number][] = [];
    for (let t = -1; t <= 4.001; t += 0.125) {
      const depth = contra ? -38 : -9;
      const on = t < 0.3 ? 0 : t < 1 ? (t - 0.3) / 0.7 : 1;
      const off = t > 3.7 ? Math.max(0, 1 - (t - 3.7) / 0.3) : 1;
      pts.push([t, depth * on * off + gauss(r) * noise]);
    }
    return { n: of.length, pts };
  };
  return {
    pair,
    LEFT: { [pair.left]: curve("LEFT", pair.left), [pair.right]: curve("LEFT", pair.right) },
    RIGHT: { [pair.left]: curve("RIGHT", pair.left), [pair.right]: curve("RIGHT", pair.right) },
  };
}

/* ── the profile (Train profile) ───────────────────────────── */

export type Scored = { n: number; cue: Cue; guess: Cue; conf: number; wrong: boolean; pRight: number };

/** the tries a profile was checked on, in order, with its guess and how sure it was */
export function scored(model: Model, session: Session | null): Scored[] {
  const nums = model.signature
    .split(",")
    .filter((x) => x.endsWith("+"))
    .map((x) => Number(x.slice(0, -1)));
  const byN = new Map((session?.trials ?? []).map((t) => [t.n, t]));
  return nums.flatMap((n, i) => {
    const t = byN.get(n);
    if (!t) return [];
    const u = model.unsure.find((x) => x.n === n);
    const wrong = !!u?.wrong;
    const guess: Cue = wrong ? (t.cue === "LEFT" ? "RIGHT" : "LEFT") : t.cue;
    const conf = model.conf[i] ?? 0.8;
    return [{ n, cue: t.cue, guess, conf, wrong, pRight: guess === "RIGHT" ? conf : 1 - conf }];
  });
}

/** P(X ≥ k) for X ~ Binomial(n, p) */
export function binomTail(k: number, n: number, p = 0.5) {
  let sum = 0;
  let c = 1;
  for (let i = 0; i <= n; i++) {
    if (i > 0) c = (c * (n - i + 1)) / i;
    if (i >= k) sum += c * p ** i * (1 - p) ** (n - i);
  }
  return Math.min(1, sum);
}

/** the accuracy guessing reaches by luck 5% of the time with this many tries (Combrisson & Jerbi, 2015) */
export function chanceLevel(n: number, p = 0.5, alpha = 0.05) {
  for (let k = 0; k <= n; k++) if (binomTail(k, n, p) < alpha) return k / n;
  return 1;
}

export const pText = (p: number) => (p < 0.001 ? "< 0.001" : p.toFixed(3));

/** everything the Performance tab shows */
export function evaluate(model: Model, session: Session | null) {
  const rows = scored(model, session);
  const n = rows.length || model.used;
  const cm = {
    LL: model.per.LEFT.ok,
    LR: model.per.LEFT.total - model.per.LEFT.ok,
    RR: model.per.RIGHT.ok,
    RL: model.per.RIGHT.total - model.per.RIGHT.ok,
  };
  const ok = cm.LL + cm.RR;
  const tot = cm.LL + cm.LR + cm.RR + cm.RL || 1;
  const sens = { LEFT: cm.LL / Math.max(1, cm.LL + cm.LR), RIGHT: cm.RR / Math.max(1, cm.RR + cm.RL) };
  const prec = { LEFT: cm.LL / Math.max(1, cm.LL + cm.RL), RIGHT: cm.RR / Math.max(1, cm.RR + cm.LR) };
  const f1 = (c: Cue) => (2 * prec[c] * sens[c]) / Math.max(1e-9, prec[c] + sens[c]);
  const po = ok / tot;
  const pe = ((cm.LL + cm.LR) * (cm.LL + cm.RL) + (cm.RR + cm.RL) * (cm.RR + cm.LR)) / (tot * tot);
  const kappa = (po - pe) / Math.max(1e-9, 1 - pe);
  // ROC from each try's P(RIGHT): sweep the cut, count true and false positives (RIGHT = positive)
  const pos = rows.filter((r) => r.cue === "RIGHT");
  const neg = rows.filter((r) => r.cue === "LEFT");
  const cuts = [...new Set([1.01, ...rows.map((r) => r.pRight), -0.01])].sort((a, b) => b - a);
  const roc: [number, number][] = cuts.map((c) => [
    neg.filter((r) => r.pRight >= c).length / Math.max(1, neg.length),
    pos.filter((r) => r.pRight >= c).length / Math.max(1, pos.length),
  ]);
  let auc = 0;
  for (const p of pos) for (const q of neg) auc += p.pRight > q.pRight ? 1 : p.pRight === q.pRight ? 0.5 : 0;
  auc /= Math.max(1, pos.length * neg.length);
  // how sure it was, right and wrong, in 5% bins from 50% to 100%
  const bins = Array.from({ length: 10 }, (_, i) => ({ from: 0.5 + i * 0.05, right: 0, wrong: 0 }));
  for (const r of rows) {
    const b = bins[Math.min(9, Math.floor((r.conf - 0.5) / 0.05))];
    if (b) b[r.wrong ? "wrong" : "right"]++;
  }
  return {
    n,
    ok,
    accuracy: model.accuracy,
    low: model.low,
    high: model.high,
    balanced: (sens.LEFT + sens.RIGHT) / 2,
    kappa,
    sens,
    spec: { LEFT: sens.RIGHT, RIGHT: sens.LEFT },
    prec,
    f1: { LEFT: f1("LEFT"), RIGHT: f1("RIGHT") },
    cm,
    roc,
    auc,
    bins,
    p: binomTail(ok, n),
    chance: chanceLevel(n),
    rows,
  };
}

/**
 * Accuracy as the profile gets more tries (each point: trained on the first m clean tries, checked by
 * cross-validation), with its 95% range. Simulated with a saturating curve that ends at the profile's
 * own score; EEGNet climbs slowly, which is why it needs more data.
 */
export function learningCurve(final: number, used: number, algo: Algo = "csp", upTo = used) {
  const A = ALGOS[algo];
  const scale = algo === "eegnet" ? 70 : algo === "fbcsp" ? 12 : 7;
  const shape = (m: number) => 1 - Math.exp(-m / scale);
  const top = 0.5 + (final - 0.5) / Math.max(0.05, shape(Math.max(used, 6)));
  const pts: { m: number; acc: number; lo: number; hi: number }[] = [];
  for (let m = 6; m <= upTo; m += m < 40 ? 2 : 10) {
    const acc = Math.min(0.97, Math.max(0.5, 0.5 + (top - 0.5) * shape(m) - (m < A.minTrials && algo !== "csp" ? 0.03 : 0)));
    const [lo, hi] = range(acc, m);
    pts.push({ m, acc, lo, hi });
  }
  return pts;
}

/** where the sensors sit on a head seen from above (nose up), on a unit circle */
export const POS: Record<string, [number, number]> = {
  C3: [-0.5, 0],
  Cz: [0, 0],
  C4: [0.5, 0],
  CPz: [0, 0.28],
  FC3: [-0.45, -0.26],
  FC4: [0.45, -0.26],
  CP3: [-0.45, 0.26],
  CP4: [0.45, 0.26],
  TP9: [-0.86, 0.32],
  TP10: [0.86, 0.32],
  AF7: [-0.52, -0.78],
  AF8: [0.52, -0.78],
};

/**
 * The two most useful spatial patterns of a CSP model: how much each sensor counts. The first
 * picks up the right side of the head (the LEFT hand), the second the left side (the RIGHT hand).
 */
export function cspPatterns(sensors: string[]) {
  const w = (s: string, side: "L" | "R") => {
    const [x, y] = POS[s] ?? [0, 0];
    const lat = side === "R" ? x : -x;
    const motor = Math.exp(-(y * y) / 0.18);
    return Math.max(0.05, Math.min(1, (0.2 + 0.85 * Math.max(0, lat) * 1.6) * motor));
  };
  return [
    { name: "Pattern 1", hand: "LEFT" as Cue, weights: sensors.map((s) => w(s, "R")) },
    { name: "Pattern 2", hand: "RIGHT" as Cue, weights: sensors.map((s) => w(s, "L")) },
  ];
}

/** each checked try in the space of the two CSP features, with the line LDA draws between them */
export function featureSpace(rows: Scored[]) {
  return rows.map((r) => {
    const g = rng(r.n * 29 + 3);
    const side = r.guess === "LEFT" ? -1 : 1;
    const margin = (r.conf - 0.5) * 1.5;
    const along = Math.max(-1, Math.min(1, gauss(g) * 0.4));
    // distance from the boundary follows how sure it was; along it, a spread (kept inside ±1.5)
    const d = side * (0.1 + margin);
    const clamp = (v: number) => Math.max(-1.5, Math.min(1.5, v));
    return { n: r.n, cue: r.cue, wrong: r.wrong, x: clamp((along + d) / 1.1), y: clamp((along - d) / 1.1) };
  });
}

/** every model, trained on the same tries */
export function compareAlgos(trials: Trial[]) {
  const used = trials.filter((t) => t.use).length;
  return ALGO_IDS.map((id) => {
    const m = trainModel(trials, 0, "new", undefined, id);
    const k = m.per.LEFT.ok + m.per.RIGHT.ok;
    const n = m.per.LEFT.total + m.per.RIGHT.total;
    const p0 = 0.5;
    const kappa = (k / Math.max(1, n) - p0) / (1 - p0);
    return { id, model: m, kappa, p: binomTail(k, n), enough: used >= ALGOS[id].minTrials };
  });
}

/* ── the safety minimum (Send to an app) ───────────────────── */

/** for each minimum from 50% to 100%: the share of commands sent, and how many of those are wrong */
export function gateCurve(model: Model) {
  const pts: { t: number; sent: number; wrong: number; wrongOfSent: number }[] = [];
  const n = Math.max(1, model.conf.length);
  // whole percents, so a minimum of 75% matches the Send screen exactly (no floating-point drift)
  for (let k = 50; k <= 100; k++) {
    const t = k / 100;
    const pass = model.conf.filter((c) => c >= t).length;
    const wrong = model.unsure.filter((u) => u.wrong && u.conf >= t).length;
    pts.push({ t, sent: pass / n, wrong: wrong / n, wrongOfSent: pass ? wrong / pass : 0 });
  }
  return pts;
}

/* ── the live test (Test and improve) ──────────────────────── */

/** bits per decision for N classes at accuracy P (Wolpaw) */
export function bitsPerDecision(P: number, N = 2) {
  if (P <= 1 / N) return 0;
  if (P >= 1) return Math.log2(N);
  return Math.log2(N) + P * Math.log2(P) + (1 - P) * Math.log2((1 - P) / (N - 1));
}

export function liveMetrics(last: LastTest, speed: Speed) {
  const cmds = last.rounds.flatMap((r, i) => r.cmds.map((c) => ({ ...c, round: i, target: r.target })));
  const auto = cmds.filter((c) => c.outcome !== "manual");
  const sent = auto.filter((c) => c.outcome === "moved" || c.outcome === "wrong");
  const toward = sent.filter((c) => c.outcome === "moved").length;
  const wrong = sent.length - toward;
  const ignored = auto.filter((c) => c.outcome === "ignored").length;
  const tried = last.rounds.filter((r) => r.result !== null);
  const hits = tried.filter((r) => r.result === "hit").length;
  const P = sent.length ? toward / sent.length : 0;
  const perMin = 60_000 / SPEED_MS[speed];
  const bits = bitsPerDecision(P);
  const delays = cmds.map((c) => c.delay).filter((d) => d > 0);
  const chance = tried.length >= MIN_FOR_CHANCE ? chanceOf(tried.length) : null;
  return {
    cmds,
    sent: sent.length,
    toward,
    wrong,
    ignored,
    manual: cmds.filter((c) => c.outcome === "manual").length,
    targets: tried.length,
    hits,
    chance,
    // the hit rate against what random commands reach (about 4 in 10 targets)
    p: tried.length ? binomTail(hits, tried.length, 0.4) : 1,
    P,
    bits,
    itr: bits * perMin * (sent.length / Math.max(1, auto.length)),
    perMin,
    delays,
    meanDelay: delays.length ? delays.reduce((a, b) => a + b, 0) / delays.length : WINDOW_MS,
    perTarget: tried.length ? auto.length / tried.length : 0,
  };
}

/* ── saved tests (Test results) ────────────────────────────── */

export const runRate = (r: Run) => r.hits / Math.max(1, r.targets);
export const runCmdAccuracy = (r: Run) => (r.sent ? r.toward / r.sent : 0);

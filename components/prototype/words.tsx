"use client";

import { createContext, useContext, type ReactNode } from "react";

/**
 * Plain words (ITERATION_3_DECISIONS.md, points 2 and 3). The prototype has its own
 * Plain / Technical switch in the top bar: Plain is for any newcomer, Technical keeps
 * the words a BCI researcher or ML engineer already uses.
 */
const NOUNS = {
  plain: {
    try: "try",
    tries: "tries",
    Try: "Try",
    Tries: "Tries",
    profile: "profile",
    Profile: "Profile",
    recording: "recording",
    Recording: "Recording",
    result: "test result",
    Result: "Test result",
    results: "test results",
    setup: "ready-made setup",
  },
  /** iteration 5: the prototype's one wording (Plain's words, with trial and model) */
  middle: {
    try: "trial",
    tries: "trials",
    Try: "Trial",
    Tries: "Trials",
    profile: "model",
    Profile: "Model",
    recording: "recording",
    Recording: "Recording",
    result: "test result",
    Result: "Test result",
    results: "test results",
    setup: "ready-made setup",
  },
  technical: {
    try: "trial",
    tries: "trials",
    Try: "Trial",
    Tries: "Trials",
    profile: "model",
    Profile: "Model",
    recording: "session",
    Recording: "Session",
    result: "run",
    Result: "Run",
    results: "runs",
    setup: "template",
  },
} as const;

export type Words = Record<keyof (typeof NOUNS)["plain"], string> & {
  tech: boolean;
  /** the plain string, or the technical one in Technical mode */
  w: <T extends ReactNode>(plain: T, technical: T) => T;
  /** "1 try", "8 tries" (or trials) */
  count: (n: number) => string;
};

/** iteration 5: Technical details are for data scientists, so they keep the technical words */
const WordsContext = createContext<"middle" | "technical">("middle");
export const TechnicalWords = ({ children }: { children: ReactNode }) => <WordsContext.Provider value="technical">{children}</WordsContext.Provider>;

export function useWords(): Words {
  // iteration 5: the prototype has one wording, in the middle: professional, without needless complexity. It is the
  // Plain text (explanations shown) with two standard terms, trial and model. Technical details use the technical words
  // (TechnicalWords). The website keeps its Plain / Technical switch.
  const tech = useContext(WordsContext) === "technical";
  const nouns = tech ? NOUNS.technical : NOUNS.middle;
  return {
    ...nouns,
    tech,
    w: (plain, technical) => (tech ? technical : plain),
    count: (n) => `${n} ${n === 1 ? nouns.try : nouns.tries}`,
  };
}

/**
 * G-03 / D5 (iteration 4): an explanatory hint, like "A code, not a name, so recordings don't show
 * who it is." Shown in Plain wording only: Technical hides it, as professionals already know.
 */
export function Hint({ children, className = "text-[15px] leading-[1.45] text-muted", as = "p" }: { children: ReactNode; className?: string; as?: "p" | "span" }) {
  const { tech } = useWords();
  if (tech) return null;
  const Tag = as;
  return <Tag className={className}>{children}</Tag>;
}

/** sensor codes (10–20 system) in plain words: the place first, the code small */
export const PLACE: Record<string, string> = {
  // Muse S (and the simulated headset)
  TP9: "Behind left ear",
  TP10: "Behind right ear",
  AF7: "Left forehead",
  AF8: "Right forehead",
  // OpenBCI Cyton on the motor strip
  FC3: "Top left, front",
  FC4: "Top right, front",
  C3: "Top left",
  Cz: "Top centre",
  C4: "Top right",
  CP3: "Top left, back",
  CPz: "Top centre, back",
  CP4: "Top right, back",
  // Emotiv EPOC X
  AF3: "Left forehead",
  AF4: "Right forehead",
  F7: "Left temple",
  F8: "Right temple",
  F3: "Left front",
  F4: "Right front",
  FC5: "Above left ear, front",
  FC6: "Above right ear, front",
  T7: "Above left ear",
  T8: "Above right ear",
  P7: "Behind left ear, high",
  P8: "Behind right ear, high",
  O1: "Back of head, left",
  O2: "Back of head, right",
};

/** short places for the rows of the live signal, in Plain words (the clarity review, finding 14) */
export const SHORT: Record<string, string> = {
  TP9: "L ear", TP10: "R ear", AF7: "L forehead", AF8: "R forehead", AF3: "L forehead", AF4: "R forehead",
  FC3: "Top L front", FC4: "Top R front", C3: "Top left", Cz: "Top", C4: "Top right", CP3: "Top L back", CPz: "Top back", CP4: "Top R back",
  F7: "L temple", F8: "R temple", F3: "L front", F4: "R front", FC5: "L above ear", FC6: "R above ear", T7: "L ear top", T8: "R ear top",
  P7: "L behind ear", P8: "R behind ear", O1: "Back left", O2: "Back right",
};

/** the live signal's row names: short places in Plain, the codes in Technical */
export function useSignalNames(sensors: string[]) {
  const { tech } = useWords();
  return tech ? undefined : sensors.map((s) => SHORT[s] ?? s);
}

/** "Behind right ear · TP10" in Plain, "TP10 · behind right ear" in Technical */
export function Sensor({ code, className = "" }: { code: string; className?: string }) {
  const { tech } = useWords();
  const place = PLACE[code] ?? code;
  return tech ? (
    <span className={className}>
      <span className="font-mono">{code}</span>
    </span>
  ) : (
    <span className={className}>
      {place} <span className="font-mono text-[0.85em] text-dim">· {code}</span>
    </span>
  );
}

/* ── the three numbers (point 3): each with its own look, everywhere ── */

/** "about 8 of 10" from 0.83 */
export const outOf10 = (accuracy: number) => Math.round(accuracy * 10);

/** the profile's overall score, in blue: "Right about 8 of 10 times" (Technical: "83% accuracy") */
export function Score({ accuracy, short = false, className = "" }: { accuracy: number; short?: boolean; className?: string }) {
  const { tech } = useWords();
  const pct = Math.round(accuracy * 100);
  return (
    <span className={`text-pulse ${className}`}>
      {/* iteration 5: the prototype's one wording: a percentage everyone reads, with "about 9 of 10" where there's room */}
      {tech || short ? `${pct}% accuracy` : `${pct}% accuracy, about ${outOf10(accuracy)} of 10`}
    </span>
  );
}

/** one command's sureness, in grey: "76% sure" (rounded down, so an ignored 74.9% never reads as 75%) */
export function Sure({ conf, className = "" }: { conf: number; className?: string }) {
  return <span className={`font-mono text-muted ${className}`}>{Math.floor(conf * 100)}% sure</span>;
}

/** the safety minimum, with the shield: "Only act when at least 75% sure". Pink as a text accent only, never a filled button (G-04). */
export function Minimum({ threshold, children, className = "" }: { threshold: number; children?: ReactNode; className?: string }) {
  // iteration 4: inline text, not a flex box, so it sits on the sentence's baseline (a flex box lined up
  // by the icon's bottom edge and rode high); the icon is nudged down to the middle of the letters
  return (
    <span className={`whitespace-nowrap text-safety ${className}`}>
      <ShieldIcon className="mr-1.5 inline-block h-4 w-4 align-[-0.2em] text-safety" />
      {children ?? <>at least {Math.round(threshold * 100)}% sure</>}
    </span>
  );
}

export const ShieldIcon = ({ className = "h-4 w-4 shrink-0 text-safety" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" />
    <path d="M9 12l2 2 4-4" />
  </svg>
);

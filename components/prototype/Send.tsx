"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ACTION_LABEL,
  GROUPS,
  INTEGRATIONS,
  SPEED_MS,
  type Action,
  type Cue,
  type Integration,
  type Model,
  type Output,
  type Speed,
} from "./model";
import { ArrowIcon, Badge, Button, Card, CardHeader, CheckIcon, Dot, StepFooter, StepHeader, WORK_SIDE } from "./ui";
import { Marker } from "./notes";

/**
 * Step 5 · SEND TO AN APP (story map v2)
 * - Link each brain command to an app action, like "left" moves the cursor left.
 * - Get a short code snippet to receive the commands in my own app.
 * - [Safety] Choose how sure the model must be before the app reacts.
 * Later: connect a VR or robot adapter. The catalogue shows what's coming and
 * counts "I want this" requests (evidence for the lean canvas).
 */

export function Send({
  model,
  output,
  onOutput,
  requests,
  onRequest,
  onNext,
  onTrain,
}: {
  model: Model | null;
  output: Output;
  onOutput: (o: Output) => void;
  requests: string[];
  onRequest: (id: string) => void;
  onNext: () => void;
  onTrain: () => void;
}) {
  const set = (patch: Partial<Output>) => onOutput({ ...output, ...patch });

  if (!model)
    return (
      <Blocked
        title="Send to an app"
        text="The model is out of date because the recordings changed. Train it again, then choose where its commands go."
        action="Go to Train model"
        onAction={onTrain}
      />
    );

  const pctT = Math.round(output.threshold * 100);
  const pass = model.conf.filter((c) => c >= output.threshold).length;
  const target = INTEGRATIONS.find((i) => i.target === output.target)!;

  return (
    <>
      <div className="flex flex-1 flex-col gap-8 short:gap-5">
        <StepHeader
          n={5}
          title="Send to an app"
          lead="Choose where the commands go and what each one does."
        />

        <div className={WORK_SIDE}>
          <div className="flex min-w-0 flex-col gap-6 short:gap-4">
            <Catalogue output={output} requests={requests} onPick={(t) => set({ target: t })} onRequest={onRequest} />

            <Card className="relative flex flex-1 flex-col">
              <Marker n={1} />
              {output.target === "game" ? (
                <>
                  <Route model={model} target={target} />
                  <GameOptions output={output} model={model} onSpeed={(speed) => set({ speed })} />
                </>
              ) : (
                <AppOptions output={output} model={model} target={target} />
              )}
            </Card>
          </div>

          {/* what each command does, and the safety gate: the same for every interface */}
          <Card className="relative flex flex-col">
            <Marker n={2} />
            <CardHeader title="What each command does" />
            <div className="flex flex-col gap-3 px-5 py-4 short:gap-2.5 short:py-3">
              {(["LEFT", "RIGHT"] as Cue[]).map((c) => (
                <label key={c} className="flex flex-col gap-1.5">
                  <span className="text-[13.5px] text-muted">
                    Imagine <span className="font-mono text-bone">{c}</span>
                  </span>
                  <select
                    value={output.map[c]}
                    onChange={(e) => set({ map: { ...output.map, [c]: e.target.value as Action } })}
                    className="h-10 rounded-lg border border-divider bg-surface px-3 text-[14.5px] text-bone outline-none focus:border-pulse"
                  >
                    {(["left", "right", "none"] as Action[]).map((a) => (
                      <option key={a} value={a}>
                        {ACTION_LABEL[output.target][a]}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
              <p className="text-[13px] text-muted">When the person rests, nothing is sent.</p>
            </div>

            <div className="relative mt-auto flex flex-col gap-3 border-t border-raised bg-safety/[0.05] px-5 py-4 short:gap-2 short:py-3">
              <Marker n={3} />
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="gate" className="flex items-center gap-2 text-[15px] font-semibold text-bone">
                  <ShieldIcon /> Only react when sure
                </label>
                <span className="font-mono text-[15px] text-safety">{pctT}%</span>
              </div>
              <input
                id="gate"
                type="range"
                min={50}
                max={95}
                step={5}
                value={pctT}
                onChange={(e) => set({ threshold: Number(e.target.value) / 100 })}
                className="w-full accent-safety"
                aria-valuetext={`${pctT}% sure`}
              />
              <p className="text-[13.5px] leading-[20px] text-soft">
                In your recording, <span className="text-bone">{pass} of {model.conf.length}</span> commands would get through. The rest are ignored,
                so the app never acts on a guess.
              </p>
            </div>
          </Card>
        </div>
      </div>

      <StepFooter
        status={
          <span>
            Commands go to <span className="text-soft">{target.name.toLowerCase()}</span>, only when the model is at least{" "}
            <span className="text-safety">{pctT}%</span> sure.
          </span>
        }
      >
        <Button onClick={onNext}>
          Next: Test it live <ArrowIcon />
        </Button>
      </StepFooter>
    </>
  );
}

/** a screen that can't be used yet, and the one thing to do about it */
export function Blocked({ title, text, action, onAction, n = 5 }: { title: string; text: string; action: string; onAction: () => void; n?: number }) {
  return (
    <>
      <div className="flex flex-1 flex-col gap-8 short:gap-5">
        <StepHeader n={n} title={title} lead="One thing to do first." />
        <Card className="flex max-w-[560px] flex-col items-start gap-4 p-6">
          <p className="text-[15px] leading-[23px] text-soft">{text}</p>
          <Button onClick={onAction}>
            {action} <ArrowIcon />
          </Button>
        </Card>
      </div>
      <StepFooter status="Not available yet.">{null}</StepFooter>
    </>
  );
}

/* ── A · the catalogue ─────────────────────────────────────── */

function Catalogue({
  output,
  requests,
  onPick,
  onRequest,
}: {
  output: Output;
  requests: string[];
  onPick: (t: NonNullable<Integration["target"]>) => void;
  onRequest: (id: string) => void;
}) {
  const later = INTEGRATIONS.filter((i) => !i.target).length;
  return (
    <Card className="relative flex flex-col">
      <CardHeader
        title="Where to send"
        right={
          <span className="relative text-[13px] text-muted">
            <Marker n={6} className="-left-8 -top-0.5" />
            {INTEGRATIONS.length - later} available · {later} coming later: tap <span className="font-mono text-pulse">+</span> to ask for one
          </span>
        }
      />
      <div className="flex flex-col gap-2 px-5 py-3.5 short:gap-1.5 short:py-2">
        {GROUPS.map((g) => (
          <div key={g.id} className="flex items-start gap-3">
            <span className="w-[112px] shrink-0 pt-1 text-[13px] text-muted">{g.name}</span>
            <div className="flex flex-wrap gap-2">
              {INTEGRATIONS.filter((i) => i.group === g.id).map((i) => {
                if (i.target) {
                  const on = output.target === i.target;
                  return (
                    <button
                      key={i.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => onPick(i.target!)}
                      title={i.text}
                      className={`inline-flex h-7 items-center gap-1.5 rounded-lg border px-2.5 text-[13px] transition-colors ${
                        on ? "border-neural bg-neural/15 text-bone" : "border-divider text-soft hover:border-dim hover:bg-raised/60"
                      }`}
                    >
                      <IntegrationIcon name={i.icon} />
                      {i.name}
                    </button>
                  );
                }
                const asked = requests.includes(i.id);
                return (
                  <button
                    key={i.id}
                    type="button"
                    aria-pressed={asked}
                    aria-label={`${i.name}, coming later. ${asked ? "Requested" : "I want this"}`}
                    onClick={() => onRequest(i.id)}
                    title={`${i.text} Coming later. ${asked ? "You asked for it." : "Click: I want this."}`}
                    className={`group inline-flex h-7 items-center gap-1.5 rounded-lg border border-dashed px-2.5 text-[13px] transition-colors ${
                      asked ? "border-safety/50 text-soft" : "border-divider text-muted hover:border-dim hover:text-soft"
                    }`}
                  >
                    <IntegrationIcon name={i.icon} />
                    {i.name}
                    <span className={`font-mono text-[12px] ${asked ? "text-safety" : "text-dim group-hover:text-pulse"}`} aria-hidden="true">
                      {asked ? "✓" : "+"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

/* ── C · options per interface ─────────────────────────────── */

/** model → interface, with commands flowing along the line */
function Route({ model, target, status }: { model: Model; target: Integration; status?: ReactNode }) {
  return (
    <div className="flex min-h-[52px] items-center gap-3 border-b border-raised px-5 py-2.5">
      <Badge tone="blue">Model v{model.version}</Badge>
      <span className="relative h-px flex-1 overflow-hidden bg-divider" aria-hidden="true">
        <span className="proto-flow absolute inset-y-[-2px] left-0 w-full" />
      </span>
      <span className="flex items-center gap-2 text-[15px] font-semibold text-bone">
        <IntegrationIcon name={target.icon} /> {target.name}
      </span>
      {status}
    </div>
  );
}

function GameOptions({ output, model, onSpeed }: { output: Output; model: Model; onSpeed: (s: Speed) => void }) {
  return (
    <div className="grid flex-1 grid-cols-1 gap-6 px-5 py-4 xl:grid-cols-[minmax(0,1fr)_200px] short:py-3">
      <GamePreview output={output} model={model} />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-[14px] font-medium text-bone">Dot speed</legend>
        <div className="flex gap-1.5 rounded-lg border border-raised p-1">
          {(["slow", "normal", "fast"] as Speed[]).map((s) => (
            <label
              key={s}
              className={`flex flex-1 cursor-pointer justify-center rounded-md px-2 py-1.5 text-[13px] capitalize transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-pulse ${
                output.speed === s ? "bg-raised text-bone" : "text-muted hover:text-soft"
              }`}
            >
              <input type="radio" name="speed" checked={output.speed === s} onChange={() => onSpeed(s)} className="sr-only" />
              {s}
            </label>
          ))}
        </div>
        <p className="text-[13px] leading-[19px] text-muted">How often a command can move the dot in the live test.</p>
      </fieldset>
    </div>
  );
}

/** the demo game, driven by simulated commands with this model, this mapping and this gate */
function GamePreview({ output, model }: { output: Output; model: Model }) {
  const [pos, setPos] = useState(3);
  const [last, setLast] = useState<string | null>(null);
  const k = useRef(0);
  useEffect(() => {
    const id = window.setInterval(() => {
      const i = k.current++;
      const cue: Cue = i % 4 < 2 ? "LEFT" : "RIGHT";
      const conf = model.conf[i % model.conf.length] ?? 0.8;
      const act = output.map[cue];
      const sent = conf >= output.threshold && act !== "none";
      if (sent) setPos((p) => (p <= 1 || p >= 5 ? 3 : p + (act === "left" ? -1 : 1)));
      // rounded down, like the live test: an ignored command never reads as the gate's own value
      setLast(`${cue} · ${Math.floor(conf * 100)}% sure → ${sent ? (act === "left" ? "moved left" : "moved right") : "ignored"}`);
    }, SPEED_MS[output.speed]);
    return () => window.clearInterval(id);
  }, [output, model]);
  return (
    <div className="flex flex-col gap-3">
      <span className="text-[14px] font-medium text-bone">Preview</span>
      <div className="relative h-14 rounded-lg border border-raised bg-void/40" aria-hidden="true">
        <span className="absolute inset-x-[8%] top-1/2 h-px bg-divider" />
        {Array.from({ length: 7 }).map((_, i) => (
          <span key={i} className="absolute top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-raised" style={{ left: `${8 + i * 14}%` }} />
        ))}
        <span
          className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-pulse shadow-[0_0_18px_rgba(96,165,250,0.7)] transition-[left] duration-300"
          style={{ left: `${8 + pos * 14}%` }}
        />
      </div>
      <p className="font-mono text-[12.5px] text-muted" aria-live="polite">
        {last ?? "Simulated commands with your model…"}
      </p>
    </div>
  );
}

function AppOptions({ output, model, target }: { output: Output; model: Model; target: Integration }) {
  const [lang, setLang] = useState<"js" | "py">("js");
  const [copied, setCopied] = useState(false);
  const [connected, setConnected] = useState(false);
  const [messages, setMessages] = useState<string[]>([]);
  const timer = useRef(0);
  const sent = useRef(0);

  // in this prototype, a sample app connects by itself after a moment
  useEffect(() => {
    const id = window.setTimeout(() => setConnected(true), 2200);
    return () => {
      window.clearTimeout(id);
      window.clearTimeout(timer.current);
    };
  }, []);

  const code = snippet(lang, output);
  const copy = () => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2000);
  };
  const test = () => {
    const i = sent.current++;
    const name: Cue = i % 2 ? "RIGHT" : "LEFT";
    const conf = Math.max(output.threshold, model.conf[i % model.conf.length] ?? 0.86);
    const at = new Date().toTimeString().slice(0, 8);
    setMessages((m) => [JSON.stringify({ name, confidence: Number(conf.toFixed(2)), model: `v${model.version}`, test: true, at }), ...m].slice(0, 3));
  };

  return (
    <>
    <Route
      model={model}
      target={target}
      status={
        <span className="relative ml-1 flex items-center gap-2 text-[13px] text-soft" title={connected ? "In your project, run the code to connect your app." : "In this prototype, a sample app connects by itself."}>
          <Marker n={4} className="-right-3 -top-5" />
          <Dot tone={connected ? "blue" : "muted"} pulse />
          {connected ? "Connected: sample app" : "Waiting for your app…"}
        </span>
      }
    />
    <div className="flex flex-1 flex-col gap-3 px-5 py-4 short:gap-2 short:py-2">
      <div className="relative flex min-w-0 flex-col overflow-hidden rounded-lg border border-raised">
        <div className="flex items-center gap-2 border-b border-raised px-3 py-1.5 short:py-1">
          <div role="tablist" aria-label="Language" className="flex rounded-md border border-raised p-0.5">
            {(
              [
                ["js", "JavaScript"],
                ["py", "Python"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                role="tab"
                type="button"
                aria-selected={lang === id}
                onClick={() => setLang(id)}
                className={`rounded px-2 py-0.5 text-[12.5px] transition-colors ${lang === id ? "bg-raised text-bone" : "text-muted hover:text-soft"}`}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="relative ml-auto flex min-w-0 items-center">
            <Marker n={5} className="-left-8 -top-0.5" />
            <span className="truncate text-[12px] text-muted" title="The key only works with simulated data.">
              Test key, simulated data only
            </span>
          </span>
          <Button size="sm" variant="secondary" onClick={copy}>
            {copied ? (
              <>
                <CheckIcon className="h-3.5 w-3.5 text-pulse" /> Copied
              </>
            ) : (
              "Copy code"
            )}
          </Button>
        </div>
        <pre className="overflow-x-auto bg-void/50 px-4 py-2.5 font-mono text-[12px] leading-[18px] text-soft short:py-1.5 short:leading-[16px]">
          <code>
            <Code code={code} />
          </code>
        </pre>
      </div>

      {/* is it connected? a test command, and exactly what arrived */}
      <div className="flex items-center gap-3">
        <Button size="sm" variant="secondary" onClick={test} disabled={!connected}>
          Send a test command
        </Button>
        <div className="min-w-0 flex-1 truncate rounded-md border border-raised bg-void/50 px-2.5 py-1.5 font-mono text-[11.5px] text-soft" title="What your app receives">
          {messages.length ? (
            <span key={messages.length} className="proto-in text-glow">
              {messages[0]}
            </span>
          ) : (
            <span className="text-dim">Your app receives each command as one small message.</span>
          )}
        </div>
      </div>
    </div>
    </>
  );
}

/* ── code snippet ──────────────────────────────────────────── */

/** a tiny highlighter: strings, numbers, keywords, comments */
function Code({ code }: { code: string }) {
  const parts = code.split(/("[^"]*"|\b\d+(?:\.\d+)?\b|\b(?:import|from|const|new|for|in|if|elif|return)\b|#.*|\/\/.*)/g);
  return (
    <>
      {parts.map((p, i) => {
        if (!p) return null;
        const cls = p.startsWith('"')
          ? "text-glow"
          : /^\d/.test(p)
            ? "text-warn"
            : p.startsWith("#") || p.startsWith("//")
              ? "text-dim"
              : /^(import|from|const|new|for|in|if|elif|return)$/.test(p)
                ? "text-pulse"
                : "";
        return cls ? (
          <span key={i} className={cls}>
            {p}
          </span>
        ) : (
          p
        );
      })}
    </>
  );
}

function snippet(lang: "js" | "py", o: Output) {
  const fn = (a: Action, py: boolean) => (a === "left" ? (py ? "move_left()" : "moveLeft()") : a === "right" ? (py ? "move_right()" : "moveRight()") : null);
  const t = o.threshold.toFixed(2);
  if (lang === "js") {
    const lines = (["LEFT", "RIGHT"] as Cue[]).flatMap((c) => (fn(o.map[c], false) ? [`  if (c.name === "${c}") ${fn(o.map[c], false)};`] : []));
    return [
      `import { Silvia } from "@silvia/sdk";`,
      `const model = new Silvia({ key: "sk_test_4f9a…" }).model("left-or-right-hand");`,
      `model.on("command", (c) => { // only commands above ${t} arrive`,
      ...lines,
      `});`,
    ].join("\n");
  }
  const lines = (["LEFT", "RIGHT"] as Cue[]).flatMap((c, i) => (fn(o.map[c], true) ? [`    ${i ? "elif" : "if"} c.name == "${c}":`, `        ${fn(o.map[c], true)}`] : []));
  return [
    `from silvia import Silvia`,
    `model = Silvia(key="sk_test_4f9a…").model("left-or-right-hand")`,
    `for c in model.commands():  # only commands above ${t} arrive`,
    ...lines,
  ].join("\n");
}

/* ── icons ─────────────────────────────────────────────────── */

const PATHS: Record<string, string> = {
  game: "M6 9h12a3 3 0 0 1 3 3v1a3 3 0 0 1-5 2.2L14.5 14h-5L8 15.2A3 3 0 0 1 3 13v-1a3 3 0 0 1 3-3z M8 11v2 M7 12h2 M16 12h.01",
  code: "M9 8l-4 4 4 4 M15 8l4 4-4 4",
  cube: "M12 3l8 4.5v9L12 21l-8-4.5v-9z M12 12l8-4.5 M12 12v9 M12 12L4 7.5",
  globe: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z M3 12h18 M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9 M12 3c-2.5 2.5-3.5 5.5-3.5 9s1 6.5 3.5 9",
  keys: "M3 7h18v10H3z M7 11h.01 M11 11h.01 M15 11h.01 M8 14h8",
  arm: "M5 20h8 M9 20v-5l5-5 M14 10l3-3 M17 7l2 2 M14 10l2 2",
  chip: "M7 7h10v10H7z M10 4v3 M14 4v3 M10 17v3 M14 17v3 M4 10h3 M4 14h3 M17 10h3 M17 14h3",
  goggles: "M3 9h18v5a2 2 0 0 1-2 2h-4l-2-2h-2l-2 2H5a2 2 0 0 1-2-2z",
};

function IntegrationIcon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path d={PATHS[name] ?? PATHS.code} />
    </svg>
  );
}

export const ShieldIcon = ({ className = "h-4 w-4 shrink-0 text-safety" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" />
    <path d="M9 12l2 2 4-4" />
  </svg>
);

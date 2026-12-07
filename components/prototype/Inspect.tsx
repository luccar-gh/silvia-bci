"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  ALGOS,
  ALGO_IDS,
  DEVICES,
  INTEGRATIONS,
  MIN_CLEAN,
  MIN_PER_HAND,
  READY,
  RECOMMENDED_TRIES,
  RESULTS,
  SPEED_MS,
  WINDOW_MS,
  runName,
  stepName,
  type Algo,
  type Cue,
  type Headset,
  type LastTest,
  type Model,
  type Output,
  type Run,
  type Session,
  type Signal,
} from "./model";
import {
  ARTIFACT_UV,
  POS,
  compareAlgos,
  contralateral,
  cspPatterns,
  epoch,
  erdCurves,
  evaluate,
  featureSpace,
  gateCurve,
  impedanceLevel,
  learningCurve,
  liveMetrics,
  pText,
  peakToPeak,
  runCmdAccuracy,
  runRate,
  sensorReport,
  spectrum,
  trace,
} from "./tech";
import { Bars, C, Legend, LineChart, Scatter, Spark, Topo, Traces } from "./charts";
import { ArrowIcon, Badge, Button, Card, CardHeader, CheckIcon, StepFooter, UseButton } from "./ui";
import { Hint, PLACE, SHORT, TechnicalWords, useWords } from "./words";
import { Strip } from "./Send";

/**
 * Iteration 5 · TECHNICAL DETAILS. Every step has a second stage, one click from its header, with
 * the data and the model behind it: sensor contact and impedance, the raw signal and its spectrum,
 * each try and the rhythm change, the noise check, the profile's scores and curves, what's inside
 * the model, a comparison of models, the safety minimum's trade-off, the message format and the
 * plugins, and the live test's metrics. The step itself stays as simple as before; this is where
 * a data scientist or an engineer can check how it works. All simulated, from the project's data.
 */

const pct = (v: number, d = 0) => `${(v * 100).toFixed(d)}%`;
/** iteration 5: status badges in a column share one width, their word centred */
const STATUS_W = "w-[112px] justify-center";

export type InspectProps = {
  step: number;
  headset: Headset | null;
  signal: Signal;
  session: Session | null;
  model: Model | null;
  profiles: Model[];
  output: Output;
  last: LastTest | null;
  runs: Run[];
  onBack: () => void;
  /** train a new version of the profile with another model, and use it */
  onUseAlgo: (a: Algo) => void;
  /** go to a step (from an empty state) */
  go: (i: number) => void;
};

/** what each step's Technical details holds: its tabs, Plain and Technical names */
const TABS: Record<number, [string, string][]> = {
  0: [["Template", "Template"]],
  1: [
    ["Sensors", "Sensors"],
    ["Raw signal", "Raw EEG"],
    ["Rhythms", "Spectrum"],
  ],
  2: [
    ["Each trial", "Epochs"],
    ["Rhythm change", "ERD"],
    ["Noise check", "Artifacts"],
  ],
  3: [
    ["Scores", "Metrics"],
    ["Curves", "Curves"],
    ["Inside the model", "Model"],
    ["Compare models", "Compare models"],
  ],
  4: [
    ["How a command travels", "Command path"],
    ["Safety minimum", "Threshold"],
    ["Message format", "Message format"],
    ["Plugins", "Output plugins"],
  ],
  5: [
    ["Command log", "Command log"],
    ["Delays", "Latency"],
    ["Metrics", "Metrics"],
  ],
  [RESULTS]: [["Across tests", "Across runs"]],
};

/** steps with a Technical details view */
export const hasInspect = (step: number) => step in TABS;
/**
 * Iteration 5: whether a step's Technical details have anything to show yet. Without data the button isn't shown
 * (it used to open an empty "do this first" page).
 */
export const inspectReady = (step: number, d: { headset: unknown; session: Session | null; model: unknown; last: unknown; runs: unknown[] }) =>
  step === 1 ? !!d.headset : step === 2 ? !!d.session?.trials.length : step === 3 || step === 4 ? !!d.model : step === 5 ? !!d.last : step === RESULTS ? d.runs.length > 0 : true;

/** iteration 5: Technical details are for data scientists, so they keep the technical words */
export function Inspect(p: InspectProps) {
  return (
    <TechnicalWords>
      <InspectBody {...p} />
    </TechnicalWords>
  );
}

function InspectBody(p: InspectProps) {
  const W = useWords();
  const tabs = TABS[p.step] ?? [];
  const [tab, setTab] = useState(0);
  // the step's name as in the side menu, so "Back to …" matches it
  const name = stepName(p.step);
  const leads: Record<number, [string, string]> = {
    0: ["What the ready-made setup does, in numbers.", "The template's protocol, pipeline and defaults."],
    1: ["How good each sensor's contact is, and what it picks up.", "Per-channel contact, impedance and noise; raw EEG and its spectrum."],
    2: ["Each trial's signal, the rhythm change Silvia learns, and why some trials were set aside.", "Epochs, event-related desynchronization and the artifact check."],
    3: ["How good the model is, how it decides, and how other models would do on the same trials.", "Validation metrics, ROC and learning curves, model internals and a model comparison."],
    4: ["How a command travels, what the safety minimum does, what an app receives, and how outputs plug in.", "Command path, threshold trade-off, message schema, transport and output plugins."],
    5: ["Every command of the last test, its delay, and the test's numbers.", "Per-command confidence and outcome, latency distribution and online metrics."],
    [RESULTS]: ["Your saved tests side by side, as charts.", "Runs compared: hit rate, command accuracy and offline accuracy per model version."],
  };
  const lead = leads[p.step] ?? ["", ""];

  return (
    <>
      <div className="flex flex-1 flex-col gap-5 short:gap-4">
        <header className="flex flex-col gap-2">
          <button type="button" onClick={p.onBack} className="inline-flex w-fit items-center gap-1.5 rounded-md text-[15px] text-pulse hover:underline">
            <span aria-hidden="true">←</span> Back to {name}
          </button>
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            <h1 className="text-[30px] font-semibold leading-[1.15] tracking-[-0.02em] text-bone">
              {name} <span className="text-muted">· Technical details</span>
            </h1>
            <Badge>Simulated data</Badge>
          </div>
          <p className="step-lead text-[17px] leading-[1.5] text-soft">{W.w(lead[0], lead[1])}</p>
        </header>

        {tabs.length > 1 && (
          <div role="tablist" aria-label={`${name}: technical details`} className="flex gap-1 self-start rounded-lg border border-raised p-0.5">
            {tabs.map(([plain, tech], i) => (
              <button
                key={plain}
                type="button"
                role="tab"
                aria-selected={tab === i}
                onClick={() => setTab(i)}
                className={`rounded-md px-3.5 py-1.5 text-[15px] transition-colors ${tab === i ? "bg-raised text-bone" : "text-muted hover:text-soft"}`}
              >
                {W.w(plain, tech)}
              </button>
            ))}
          </div>
        )}

        <div role="tabpanel" className="flex flex-1 flex-col">
          <Body {...p} tab={tab} />
        </div>
      </div>

      <StepFooter status={<span className="text-muted">{W.w("Simulated, from this project's own data.", "Simulated from this project's data; the real system computes the same views.")}</span>}>
        <Button onClick={p.onBack}>
          Back to {name} <ArrowIcon />
        </Button>
      </StepFooter>
    </>
  );
}

function Body(p: InspectProps & { tab: number }) {
  switch (p.step) {
    case 0:
      return <TemplateView />;
    case 1:
      return p.headset ? <ConnectView headset={p.headset} signal={p.signal} tab={p.tab} /> : <Empty text="Connect a headset first: its sensors and signal show here." action="Go to Connect headset" onClick={() => p.go(1)} />;
    case 2:
      return p.session?.trials.length ? (
        <RecordView session={p.session} headset={p.headset ?? DEVICES[0]} tab={p.tab} />
      ) : (
        <Empty text="Record some trials first: their signals show here." action="Go to Record data" onClick={() => p.go(2)} />
      );
    case 3:
      return p.model ? (
        <TrainView model={p.model} session={p.session} headset={p.headset ?? DEVICES[0]} tab={p.tab} onUseAlgo={p.onUseAlgo} />
      ) : (
        <Empty text="Train a model first: its scores, curves and a comparison of models show here." action="Go to Train model" onClick={() => p.go(3)} />
      );
    case 4:
      return <SendView model={p.model} output={p.output} tab={p.tab} />;
    case 5:
      return p.last ? (
        <TestView last={p.last} model={p.model} tab={p.tab} />
      ) : (
        <Empty text="Run a live test first. Its commands, delays and numbers show here." action="Back to Test and improve" onClick={p.onBack} />
      );
    case RESULTS:
      return p.runs.length ? <ResultsView runs={p.runs} profiles={p.profiles} /> : <Empty text="Save a live test first: your tests show here side by side." action="Go to Test and improve" onClick={() => p.go(5)} />;
    default:
      return null;
  }
}

/* ── shared pieces ─────────────────────────────────────────── */

function Panel({ title, sub, right, children, className = "" }: { title: ReactNode; sub?: ReactNode; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <Card className={`flex min-w-0 flex-col ${className}`}>
      <CardHeader title={title} sub={sub} right={right} />
      <div className="flex flex-1 flex-col gap-3 px-5 py-4 short:py-3">{children}</div>
    </Card>
  );
}

/** what a chart shows: in plain words (Plain), or briefly in the usual terms (Technical) */
function Caption({ plain, tech }: { plain: ReactNode; tech: ReactNode }) {
  const W = useWords();
  return <p className="text-[14px] leading-[1.45] text-muted">{W.w(plain, tech)}</p>;
}

function Empty({ text, action, onClick }: { text: string; action: string; onClick: () => void }) {
  return (
    <Card className="flex max-w-[560px] flex-col items-start gap-4 p-6">
      <p className="text-[16px] leading-[1.45] text-soft">{text}</p>
      <Button variant="secondary" onClick={onClick}>
        {action} <ArrowIcon />
      </Button>
    </Card>
  );
}

/** a small two-way switch inside a card header (Raw / Filtered) */
function Toggle({ value, options, onChange, label }: { value: string; options: [string, string][]; onChange: (v: string) => void; label: string }) {
  return (
    <span role="group" aria-label={label} className="flex shrink-0 gap-0.5 rounded-md border border-raised p-0.5">
      {options.map(([v, text]) => (
        <button
          key={v}
          type="button"
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className={`rounded px-2.5 py-0.5 text-[13px] transition-colors ${value === v ? "bg-raised text-bone" : "text-muted hover:text-soft"}`}
        >
          {text}
        </button>
      ))}
    </span>
  );
}

/** label · value rows */
function Rows({ rows, wide = false }: { rows: [ReactNode, ReactNode][]; wide?: boolean }) {
  return (
    <dl className="flex flex-col">
      {rows.map(([k, v], i) => (
        <div key={i} className={`grid items-baseline gap-3 border-b border-raised py-1.5 last:border-b-0 ${wide ? "grid-cols-[180px_1fr]" : "grid-cols-[1fr_auto]"}`}>
          <dt className="text-[14px] text-muted">{k}</dt>
          <dd className={`text-[14px] text-bone ${wide ? "" : "text-right font-mono"}`}>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ── 1 · Set up: the template ──────────────────────────────── */

function TemplateView() {
  const W = useWords();
  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
      <Panel title={W.w("Left or right hand, in numbers", "Template: two-class motor imagery")}>
        <Rows
          wide
          rows={[
            [W.w("What the person does", "Paradigm"), W.w("Imagines squeezing the left or the right hand, without moving it", "Cued motor imagery, left vs right (2 classes)")],
            [W.w("One trial", "Trial timing"), "Get ready 1.2 s · imagine 4 s · rest 2.5 s"],
            [W.w("How many trials", "Trials"), `${RECOMMENDED_TRIES} recommended; at least ${MIN_CLEAN} clean (${MIN_PER_HAND} per hand) to train`],
            [W.w("Sensors needed", "Channels"), "At least C3, Cz and C4 (over the hand areas of the brain)"],
            [W.w("Default model", "Default pipeline"), ALGOS.csp.how],
            [W.w("How it's checked", "Validation"), "Stratified 5-fold cross-validation; ready from 70% with its range above 50%"],
            [W.w("Commands", "Outputs"), W.w("LEFT and RIGHT, with how sure Silvia is (0–1)", "LEFT | RIGHT, with confidence 0–1")],
            // iteration 5: moved here from the saved test's "What next" (iteration 3, point 13)
            [
              W.w("Another day, same person", "Next session"),
              W.w(
                `A 1-minute check: 20 ${W.tries}, scored without training. Reuse the model if it's right at least 7 of 10 times; if not, update it.`,
                "20-trial calibration check scored with the saved model; reuse it at ≥ 70% accuracy, otherwise update it with the new trials.",
              ),
            ],
          ]}
        />
      </Panel>
      <Panel title={W.w("What's real and what's simulated here", "Prototype scope")}>
        <ul className="flex flex-col gap-2.5 text-[15px] leading-[1.5] text-soft">
          {[
            ["Simulated", "The headset, the person wearing it, every signal and every score."],
            ["Simulated", "The models: their scores follow from your number of clean trials, as on real data."],
            ["Working", "The steps, the checks before each step, the safety minimum, pause and override, and Export (test results as CSV, the project as JSON)."],
            ["Planned", "Real hardware through BrainFlow and LSL, exporting recordings (XDF, BIDS-EEG), and your own model as a plugin."],
          ].map(([tag, text]) => (
            <li key={text} className="flex items-start gap-3">
              <Badge tone={tag === "Planned" ? "muted" : tag === "Simulated" ? "warn" : "blue"} className="mt-0.5 w-[150px] justify-center">
                {tag}
              </Badge>
              <span>{text}</span>
            </li>
          ))}
        </ul>
        <Hint className="mt-auto text-[14px] text-muted">“How Silvia works”, at the bottom of the menu, shows the whole system.</Hint>
      </Panel>
    </div>
  );
}

/* ── 2 · Connect headset ───────────────────────────────────── */

const LEVEL_TONE = { good: "text-pulse", fair: "text-warn", poor: "text-bad" } as const;

function ConnectView({ headset, signal, tab }: { headset: Headset; signal: Signal; tab: number }) {
  const W = useWords();
  const [filtered, setFiltered] = useState("raw");
  const report = useMemo(() => sensorReport(headset, signal), [headset, signal]);
  const poorAt = signal === "issue" ? headset.sensors.length - 1 : -1;
  const plugin = headset.id === "sim" ? "silvia.sim" : headset.id === "muse" ? "brainflow · MUSE_S_BOARD" : "brainflow · CYTON_BOARD";
  const spec: [string, string][] = [
    [W.w("Plugin", "Input plugin"), plugin],
    [W.w("Connection", "Link"), headset.link],
    [W.w("Samples per second", "Sample rate"), headset.rate],
    [W.w("Sensors", "Channels"), `${headset.count} · ${headset.sensors.join(", ")}`],
    [W.w("Precision", "Resolution"), headset.id === "openbci" ? "24-bit" : headset.id === "muse" ? "12-bit" : "32-bit float"],
    [W.w("Reference", "Reference"), headset.id === "openbci" ? "SRB2, ear clip" : headset.id === "muse" ? "FPz" : "Linked mastoids"],
  ];

  if (tab === 0)
    return (
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Panel
          title={W.w("Each sensor, now and over the last minute", "Per-channel contact")}
          sub={W.w("Impedance: how well the sensor touches the skin. Lower is better, good under 10 kΩ.", "Impedance (good < 10 kΩ), 8–30 Hz RMS, 50 Hz line noise; contact over 60 s.")}
        >
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-raised text-[13px] text-muted">
                <th className="py-1.5 pr-3 font-normal">Sensor</th>
                <th className="py-1.5 pr-3 font-normal">Contact</th>
                <th className="py-1.5 pr-3 text-right font-normal">{W.w("Impedance", "Impedance")}</th>
                <th className="py-1.5 pr-3 text-right font-normal">{W.w("Signal size", "RMS")}</th>
                <th className="py-1.5 pr-3 text-right font-normal">{W.w("Electrical hum", "50 Hz")}</th>
                <th className="py-1.5 font-normal">{W.w("Last 60 s", "Contact, 60 s")}</th>
              </tr>
            </thead>
            <tbody>
              {report.map((r, i) => {
                const lv = impedanceLevel(r.impedance);
                return (
                  <tr key={r.code} className="border-b border-raised last:border-b-0">
                    <td className="py-2 pr-3 text-[14px] text-bone">
                      {W.tech ? <span className="font-mono">{r.code}</span> : <>{PLACE[r.code] ?? r.code} <span className="font-mono text-[12px] text-dim">{r.code}</span></>}
                    </td>
                    <td className={`py-2 pr-3 font-mono text-[14px] ${i === poorAt ? "text-bad" : "text-pulse"}`}>{pct(r.quality)}</td>
                    <td className={`py-2 pr-3 text-right font-mono text-[14px] ${LEVEL_TONE[lv]}`}>{r.impedance.toFixed(1)} kΩ</td>
                    <td className="py-2 pr-3 text-right font-mono text-[14px] text-soft">{r.rms.toFixed(1)} µV</td>
                    <td className={`py-2 pr-3 text-right font-mono text-[14px] ${r.line > 5 ? "text-warn" : "text-soft"}`}>{r.line.toFixed(1)} µV</td>
                    <td className="py-2">
                      <Spark values={r.history} color={i === poorAt ? C.bad : C.blue} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <Caption
            plain={signal === "issue" ? "The loose sensor shows high impedance and a lot of electrical hum. Fixing its contact brings both down." : "Every sensor has low impedance and little hum, so the signal is clean enough to record."}
            tech={signal === "issue" ? "The flagged channel: high impedance, high RMS and strong 50 Hz pickup." : "All channels within limits."}
          />
        </Panel>
        <Panel title={W.w("The headset", "Device")}>
          <Rows wide rows={spec} />
        </Panel>
      </div>
    );

  const names = W.tech ? undefined : headset.sensors.map((s) => SHORT[s] ?? s);
  const toggle = <Toggle label="Signal" value={filtered} onChange={setFiltered} options={[["raw", "Raw"], ["filtered", W.w("Filtered", "Filtered 8–30 Hz")]]} />;

  if (tab === 1)
    return (
      <Panel title={W.w("What each sensor picks up, last 4 seconds", "Raw EEG, last 4 s")} right={toggle}>
        <Traces
          label="Raw signal of each sensor over 4 seconds"
          seconds={4}
          height={headset.count > 4 ? 330 : 280}
          uv={filtered === "raw" ? 80 : 35}
          rows={headset.sensors.map((s, i) => ({
            code: s,
            name: names?.[i],
            color: i === poorAt ? C.bad : undefined,
            // a blink reaches the sensors on top of the head weaker than the forehead
            data: trace(11 + i * 17, 4, { filtered: filtered === "filtered", poor: i === poorAt, blink: i === 0 && filtered === "raw" ? 2.6 : undefined, blinkSize: 60 }),
          }))}
        />
        <Caption
          plain={
            filtered === "raw"
              ? "Straight from the sensors: slow drifts, a blink and electrical hum on top of the brain's rhythms. Switch to Filtered to see what Silvia keeps."
              : "After filtering, only the rhythms between 8 and 30 per second are left. These are the ones that change when someone imagines a movement."
          }
          tech={filtered === "raw" ? "±80 µV per row. Unfiltered: DC drift, a blink artifact and 50 Hz line noise." : "±35 µV per row. 50 Hz notch + 8–30 Hz 4th-order Butterworth band-pass, common average reference."}
        />
      </Panel>
    );

  return (
    <Panel title={W.w("How strong each rhythm is", "Power spectral density")} right={toggle}>
      <LineChart
        label="Power spectrum of each sensor from 1 to 60 Hz"
        height={270}
        x={{ min: 1, max: 60, ticks: [1, 10, 20, 30, 40, 50, 60], label: "Hz" }}
        y={{ min: -15, max: 15, ticks: [-10, 0, 10], label: "dB" }}
        spans={[{ from: 8, to: 30, label: W.w("What Silvia uses", "8–30 Hz band") }]}
        vlines={[{ x: 50, label: W.w("Hum", "50 Hz"), color: C.warn }]}
        series={headset.sensors.map((s, i) => ({
          label: s,
          color: i === poorAt ? C.bad : [C.blue, C.violet, C.muted, C.dim][i % 4],
          points: spectrum(5 + i * 9, { poor: i === poorAt, filtered: filtered === "filtered" }),
          width: i === poorAt ? 2 : 1.5,
        }))}
      />
      <Legend items={headset.sensors.map((s, i) => ({ label: W.tech ? s : (SHORT[s] ?? s), color: i === poorAt ? C.bad : [C.blue, C.violet, C.muted, C.dim][i % 4] }))} />
      <Caption
        plain="The bump near 10 per second is the rhythm that weakens when someone imagines a movement. A tall spike at 50 is electrical hum, usually from a loose sensor."
        tech="Welch PSD, 2 s Hann windows, 50% overlap. Mu peak ≈ 10 Hz, beta ≈ 20 Hz; a 50 Hz peak marks poor contact."
      />
    </Panel>
  );
}

/* ── 3 · Record data ───────────────────────────────────────── */

function RecordView({ session, headset, tab }: { session: Session; headset: Headset; tab: number }) {
  const W = useWords();
  const trials = session.trials;
  const [pick, setPick] = useState(trials[0].n);
  const [filtered, setFiltered] = useState("filtered");
  const t = trials.find((x) => x.n === pick) ?? trials[0];
  const sensors = headset.sensors;
  const names = W.tech ? undefined : sensors.map((s) => SHORT[s] ?? s);

  if (tab === 0) {
    const target = contralateral(t.cue, sensors);
    return (
      // iteration 5: both boxes reach down to the bottom bar, so the list shows more tries and scrolls less, and
      // the signal grows with it
      <div className="grid flex-1 grid-cols-1 gap-5 xl:grid-cols-[230px_minmax(0,1fr)]">
        <Card className="flex flex-col overflow-hidden">
          <CardHeader title={W.Tries} sub={`${trials.length} recorded`} />
          {/* the list scrolls inside the room it's given; it never makes the screen taller */}
          <div className="relative min-h-[240px] flex-1">
          <ul className="absolute inset-0 overflow-y-auto py-1" data-lenis-prevent>
            {trials.map((x) => (
              <li key={x.n}>
                <button
                  type="button"
                  aria-pressed={x.n === pick}
                  onClick={() => setPick(x.n)}
                  className={`flex w-full items-center gap-2 px-4 py-1.5 text-left text-[14px] transition-colors ${x.n === pick ? "bg-neural/10 text-bone" : "text-soft hover:bg-raised/50"}`}
                >
                  <span className="w-12 font-mono text-muted">#{x.n}</span>
                  <span className="font-mono" style={{ color: x.cue === "LEFT" ? C.left : C.right }}>
                    {x.cue}
                  </span>
                  {x.noisy && <span className="ml-auto text-[13px] text-warn">{x.noisy}</span>}
                </button>
              </li>
            ))}
          </ul>
          </div>
        </Card>
        <Panel
          title={`${W.Try} ${t.n} · ${W.w(`${t.cue === "LEFT" ? "left" : "right"} hand`, t.cue)}${t.noisy ? ` · ${t.noisy}` : ""}`}
          right={<Toggle label="Signal" value={filtered} onChange={setFiltered} options={[["raw", "Raw"], ["filtered", W.w("Filtered", "8–30 Hz")]]} />}
        >
          <Traces
            label={`The signal of trial ${t.n}, from 1 second before the cue to 4 seconds after`}
            grow
            seconds={5}
            start={-1}
            height={sensors.length > 4 ? 330 : 280}
            uv={filtered === "raw" ? 160 : 45}
            marks={[{ t: 0, label: "Cue" }]}
            spans={[{ from: 0, to: 4, label: W.w("Imagine", "Imagery") }]}
            highlight={target}
            rows={epoch(t, sensors, filtered === "filtered").map((r, i) => ({ ...r, name: names?.[i] }))}
          />
          <Caption
            plain={
              <>
                The highlighted sensor ({W.tech ? target : (SHORT[target] ?? target)}) sits over the side of the brain that should react to the {t.cue === "LEFT" ? "left" : "right"} hand: its rhythm gets
                smaller during “Imagine”.{t.noisy && " This trial was set aside: the big wave is a " + (t.noisy === "Blink" ? "blink." : "movement.")}
              </>
            }
            tech={
              <>
                Epoch −1…4 s around the cue. Highlighted: the contralateral channel ({target}), where mu/beta amplitude drops after the cue.
                {t.noisy && ` Flagged: ${t.noisy.toLowerCase()} artifact.`}
              </>
            }
          />
        </Panel>
      </div>
    );
  }

  if (tab === 1) {
    const e = erdCurves(trials, sensors);
    const L = e.pair.left;
    const R = e.pair.right;
    const chart = (cue: Cue) => {
      const c = e[cue];
      return (
        <Panel
          title={W.w(`Imagining the ${cue === "LEFT" ? "left" : "right"} hand`, `${cue} trials`)}
          sub={`${W.w("Average of", "Mean of")} ${c[L].n} ${W.w("clean trials", "clean trials")}`}
        >
          <LineChart
            label={`Change in rhythm strength after the cue, for ${cue} trials`}
            height={220}
            x={{ min: -1, max: 4, ticks: [-1, 0, 1, 2, 3, 4], fmt: (v) => `${v} s` }}
            y={{ min: -55, max: 20, ticks: [-40, -20, 0, 20], fmt: (v) => `${v}%` }}
            hlines={[{ y: 0, color: C.axis, dash: "2 3" }]}
            vlines={[{ x: 0, label: "Cue", color: C.safety }]}
            series={[
              { label: L, color: C.left, points: c[L].pts },
              { label: R, color: C.right, points: c[R].pts },
            ]}
          />
        </Panel>
      );
    };
    return (
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          {chart("LEFT")}
          {chart("RIGHT")}
        </div>
        <Legend
          items={[
            { label: W.w(`${SHORT[L] ?? L} (left side of the head) · ${L}`, `${L} (left hemisphere)`), color: C.left },
            { label: W.w(`${SHORT[R] ?? R} (right side) · ${R}`, `${R} (right hemisphere)`), color: C.right },
          ]}
        />
        <Caption
          plain="After the cue, the movement rhythm drops most on the side of the head opposite the imagined hand. That difference between the two sides is exactly what Silvia learns. More trials make these lines smoother."
          tech="Mu-band (8–13 Hz) power relative to the −1…0 s baseline. Contralateral ERD of about −35% from ~0.5 s; the ipsilateral channel stays near −10%."
        />
      </div>
    );
  }

  // noise check
  const items = trials.map((x) => ({ x, ptp: peakToPeak(x) }));
  const clean = trials.filter((x) => !x.noisy);
  const used = trials.filter((x) => x.use);
  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
      <Panel title={W.w("The biggest swing in each trial", "Peak-to-peak amplitude per trial")} sub={W.w(`Over ${ARTIFACT_UV} µV, Silvia sets the trial aside: a blink or a movement, not the brain.`, `Rejection threshold ${ARTIFACT_UV} µV on any channel, plus a frontal blink template.`)}>
        <Bars
          label="Peak-to-peak amplitude of each trial, with the 100 microvolt limit"
          height={240}
          y={{ min: 0, max: 300, ticks: [0, 100, 200, 300], fmt: (v) => `${v}` }}
          hlines={[{ y: ARTIFACT_UV, label: `${ARTIFACT_UV} µV`, color: C.warn }]}
          items={items.map(({ x, ptp }) => ({ label: items.length > 24 ? (x.n % 5 === 0 ? String(x.n) : "") : String(x.n), value: ptp, color: x.noisy ? C.warn : x.cue === "LEFT" ? C.left : C.right }))}
        />
        <Legend
          items={[
            { label: "LEFT", color: C.left, box: true },
            { label: "RIGHT", color: C.right, box: true },
            { label: W.w("Set aside (blink or movement)", "Flagged artifact"), color: C.warn, box: true },
          ]}
        />
      </Panel>
      <Panel title={W.w("The recording", "Session")}>
        <Rows
          rows={[
            [W.w("Wearer", "Subject"), session.wearer],
            [W.w("Trials recorded", "Trials"), String(trials.length)],
            [W.w("Clean, left / right", "Clean L / R"), `${clean.filter((x) => x.cue === "LEFT").length} / ${clean.filter((x) => x.cue === "RIGHT").length}`],
            [W.w("Set aside", "Flagged"), String(trials.length - clean.length)],
            [W.w("Used for training", "Used"), String(used.length)],
            [W.w("Samples per trial", "Samples / trial"), `${Math.round(7.7 * 256)} (7.7 s × 256 Hz)`],
            [W.w("Saved as", "Format"), W.w("XDF (coming later)", "XDF (planned)")],
          ]}
        />
      </Panel>
    </div>
  );
}

/* ── 4 · Train profile ─────────────────────────────────────── */

function TrainView({ model, session, headset, tab, onUseAlgo }: { model: Model; session: Session | null; headset: Headset; tab: number; onUseAlgo: (a: Algo) => void }) {
  const W = useWords();
  const ev = useMemo(() => evaluate(model, session), [model, session]);
  const algo = model.algo ?? "csp";

  if (tab === 0) {
    const cell = (v: number, ok: boolean, of: number) => (
      <div className={`flex flex-col items-center justify-center rounded-md border py-3 ${ok ? "border-neural/40 bg-neural/10" : "border-bad/40 bg-bad/[0.07]"}`}>
        <span className={`text-[26px] font-semibold ${ok ? "text-bone" : "text-bad"}`}>{v}</span>
        <span className="font-mono text-[12px] text-muted">{pct(v / Math.max(1, of))}</span>
      </div>
    );
    return (
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[300px_minmax(0,1fr)_minmax(0,1fr)]">
        <Panel title={W.w("Right and wrong, per hand", "Confusion matrix")} sub={`${ev.n} ${W.w("trials, each kept aside once", "trials, cross-validated")}`}>
          <div className="grid grid-cols-[64px_1fr_1fr] gap-1.5 text-center">
            <span />
            <span className="text-[12px] text-muted">{W.w("guessed L", "pred. LEFT")}</span>
            <span className="text-[12px] text-muted">{W.w("guessed R", "pred. RIGHT")}</span>
            <span className="self-center text-[12px] text-muted">{W.w("asked L", "true LEFT")}</span>
            {cell(ev.cm.LL, true, model.per.LEFT.total)}
            {cell(ev.cm.LR, false, model.per.LEFT.total)}
            <span className="self-center text-[12px] text-muted">{W.w("asked R", "true RIGHT")}</span>
            {cell(ev.cm.RL, false, model.per.RIGHT.total)}
            {cell(ev.cm.RR, true, model.per.RIGHT.total)}
          </div>
          {/* iteration 5: no caption: the axes already say true and predicted */}
        </Panel>
        <Panel title={W.w("The numbers", "Metrics")}>
          <Rows
            rows={[
              [W.w("Right overall", "Accuracy"), `${pct(ev.accuracy)} (${pct(ev.low)}–${pct(ev.high)})`],
              [W.w("Right, both hands weighted equally", "Balanced accuracy"), pct(ev.balanced)],
              [W.w("Better than guessing, corrected", "Cohen's κ"), ev.kappa.toFixed(2)],
              [W.w("Left trials recognised", "Sensitivity LEFT"), pct(ev.sens.LEFT)],
              [W.w("Right trials recognised", "Sensitivity RIGHT"), pct(ev.sens.RIGHT)],
              [W.w("When it says left, it's left", "Precision LEFT"), pct(ev.prec.LEFT)],
              [W.w("When it says right, it's right", "Precision RIGHT"), pct(ev.prec.RIGHT)],
              [W.w("Overall, left / right", "F1 LEFT / RIGHT"), `${ev.f1.LEFT.toFixed(2)} / ${ev.f1.RIGHT.toFixed(2)}`],
            ]}
          />
        </Panel>
        <Panel title={W.w("Is it more than luck?", "Significance")}>
          <Rows
            rows={[
              [W.w("Guessing would get", "Chance (2 classes)"), "50%"],
              [W.w(`Luck can reach, with ${ev.n} trials`, `Chance level, n = ${ev.n}, α = 0.05`), pct(ev.chance)],
              [W.w("Chance of this score by luck", "p (binomial, vs 50%)"), pText(ev.p)],
              [W.w("Ready line", "Ready threshold"), `${pct(READY)}, range above 50%`],
            ]}
          />
          <p className={`flex items-start gap-2 text-[15px] leading-[1.45] ${ev.accuracy > ev.chance ? "text-pulse" : "text-warn"}`}>
            {ev.accuracy > ev.chance && <CheckIcon className="mt-0.5 h-4 w-4 shrink-0" />}
            {ev.accuracy > ev.chance
              ? W.w(`${pct(ev.accuracy)} is above what luck can reach with this few trials (${pct(ev.chance)}).`, `Above the n-adjusted chance level (${pct(ev.chance)}).`)
              : W.w(`With ${ev.n} trials, luck alone can reach ${pct(ev.chance)}. Record more to be sure.`, `Not above the n-adjusted chance level (${pct(ev.chance)}).`)}
          </p>
          <Caption plain="With few trials, even guessing can look good, so the bar is higher than 50%." tech="Chance level per Combrisson & Jerbi (2015)." />
        </Panel>
      </div>
    );
  }

  if (tab === 1) {
    return (
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Panel title={W.w("Telling the hands apart", "ROC curve")} sub={W.w(`${ev.auc.toFixed(2)} out of 1 (1 is perfect)`, `AUC ${ev.auc.toFixed(2)}`)}>
          <LineChart
            label="ROC curve: true positive rate against false positive rate"
            height={230}
            pad={{ l: 40, r: 10, t: 10, b: 30 }}
            x={{ min: 0, max: 1, ticks: [0, 0.5, 1], fmt: (v) => `${v * 100}%`, label: W.w("wrongly RIGHT", "FPR") }}
            y={{ min: 0, max: 1, ticks: [0, 0.5, 1], fmt: (v) => `${v * 100}%` }}
            series={[
              { label: "chance", color: C.dim, points: [[0, 0], [1, 1]], dash: "4 4", width: 1 },
              { label: "ROC", color: C.blue, points: ev.roc, width: 2 },
            ]}
          />
          <Caption plain="The more the line bends to the top left, the better it separates the hands. The dashed line is guessing." tech="RIGHT as the positive class; AUC from the Mann–Whitney statistic." />
        </Panel>
        <ModelCurves model={model} session={session} />
        <Panel title={W.w("How sure it was", "Confidence histogram")}>
          <Bars
            label="How sure the model was on each trial, right and wrong"
            height={230}
            y={{ min: 0, max: Math.max(4, ...ev.bins.map((b) => b.right + b.wrong)), ticks: [0, 2, 4, 6].filter((t) => t <= Math.max(4, ...ev.bins.map((b) => b.right + b.wrong))) }}
            items={ev.bins.map((b) => ({ label: b.from * 100 % 10 === 0 ? `${Math.round(b.from * 100)}` : "", value: b.right, color: C.blue, stack: { value: b.wrong, color: C.bad } }))}
          />
          <Legend items={[{ label: W.w("Right", "Correct"), color: C.blue, box: true }, { label: W.w("Wrong", "Error"), color: C.bad, box: true }]} />
          <Caption plain="Its mistakes happen when it isn't sure. That's what the safety minimum in the next step uses." tech="Errors overlap the correct trials but stay below 0.75, so the default threshold drops them, along with some correct ones." />
        </Panel>
      </div>
    );
  }

  if (tab === 2) {
    const pats = cspPatterns(headset.sensors);
    const fs = featureSpace(ev.rows);
    const A = ALGOS[algo];
    return (
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <Panel title={W.w(`${W.Profile} v${model.version}, step by step`, `Model v${model.version} · ${A.name}`)}>
          <Rows
            wide
            rows={[
              [W.w("Model", "Algorithm"), A.name],
              [W.w("Steps", "Pipeline"), A.how],
              [W.w("Learns from", "Training set"), `${model.used} ${W.tries} (${model.per.LEFT.total} L · ${model.per.RIGHT.total} R)`],
              [W.w("Window per decision", "Input"), `${WINDOW_MS / 1000} s × ${headset.count} ${W.w("sensors", "ch")} × 256 Hz`],
              [W.w("Numbers it learned", "Parameters"), A.params],
              [W.w("Time per decision", "Inference"), `${model.latency} ms`],
              [W.w("Checked with", "Validation"), "Stratified 5-fold CV"],
            ]}
          />
        </Panel>
        <Panel title={W.w("Where it looks", "CSP spatial patterns")}>
          <div className="flex items-start justify-around gap-2">
            {pats.map((pt) => (
              <div key={pt.name} className="flex flex-col items-center gap-1">
                <Topo label={`${pt.name}, for the ${pt.hand} hand`} sensors={headset.sensors} pos={POS} weights={pt.weights} color={pt.hand === "LEFT" ? C.left : C.right} size={132} />
                <span className="text-[13px] text-muted">
                  {W.w(`${pt.hand === "LEFT" ? "Left" : "Right"} hand`, `${pt.name} · ${pt.hand}`)}
                </span>
              </div>
            ))}
          </div>
          <Caption
            plain="Brighter spots count more. For the left hand it listens mostly to the right side of the head, and the other way round."
            tech={headset.id === "muse" ? "Muse sensors sit far from C3/C4: weak, diffuse patterns, so expect lower accuracy." : "Patterns peak over the contralateral motor cortex, as expected for hand motor imagery."}
          />
        </Panel>
        <Panel title={W.w("How it decides", "Feature space")}>
          <Scatter
            label="Each trial in the space of the two main features, with the decision line"
            height={200}
            x={{ min: -1.6, max: 1.6, ticks: [-1, 0, 1], label: W.w("feature 1", "log-var CSP1") }}
            y={{ min: -1.6, max: 1.6, ticks: [-1, 0, 1] }}
            line={[
              [-1.6, -1.6],
              [1.6, 1.6],
            ]}
            points={fs.map((f) => ({ x: f.x, y: f.y, color: f.cue === "LEFT" ? C.left : C.right, ring: f.wrong, title: `${W.Try} ${f.n} · ${f.cue}${f.wrong ? " · wrong" : ""}` }))}
          />
          <Legend items={[{ label: "LEFT", color: C.left, box: true }, { label: "RIGHT", color: C.right, box: true }, { label: W.w("Got wrong", "Misclassified"), color: C.bad, ring: true }]} />
          <Caption plain="Each dot is one trial. The dashed line is where it switches from left to right." tech="LDA boundary in CSP feature space." />
        </Panel>
      </div>
    );
  }

  return <CompareView model={model} session={session} onUseAlgo={onUseAlgo} />;
}

/** short model names for chart legends */
const SHORT_ALGO: Record<Algo, string> = { csp: "CSP + LDA", fbcsp: "FB-CSP", riemann: "Riemannian", eegnet: "EEGNet" };

/** each model's colour, the same on Curves and Compare models */
const ALGO_COLORS: Record<Algo, string> = { csp: C.blue, fbcsp: C.violet, riemann: C.muted, eegnet: C.warn };

/**
 * Iteration 5: how each model's score would grow with more tries, on the same tries (it was on Compare models, which
 * then didn't fit the window). The model in use is drawn thicker, with its likely range.
 */
function ModelCurves({ model, session }: { model: Model; session: Session | null }) {
  const W = useWords();
  const trials = useMemo(() => session?.trials ?? [], [session]);
  const rows = useMemo(() => compareAlgos(trials), [trials]);
  const used = trials.filter((t) => t.use).length || model.used;
  const inUse = model.algo ?? "csp";
  const max = Math.max(used, 100);
  const curves = ALGO_IDS.map((id) => ({ id, pts: learningCurve(id === inUse ? model.accuracy : (rows.find((x) => x.id === id)?.model.accuracy ?? 0.5), used, id, max) }));
  const mine = curves.find((c) => c.id === inUse)!;
  return (
    <Panel title={W.w("More trials, better score", "Learning curves")} sub={W.w("Each model, on your trials", "Per model; in use with 95% interval")}>
      <LineChart
        label="Expected accuracy of each model against the number of trials"
        height={230}
        x={{ min: 6, max, ticks: [10, 20, 40, 60, 80, 100].filter((t) => t <= max), label: W.tries }}
        y={{ min: 0.4, max: 1, ticks: [0.5, 0.7, 0.9], fmt: (v) => `${Math.round(v * 100)}%` }}
        hlines={[
          { y: 0.5, color: C.dim, label: W.w("guessing", "chance") },
          { y: READY, color: C.safety, label: W.w("ready", "ready") },
        ]}
        vlines={[{ x: used, label: W.w("you", `n = ${used}`), color: C.muted }]}
        series={[
          ...curves.filter((c) => c.id !== inUse).map((c) => ({ label: ALGOS[c.id].name, color: ALGO_COLORS[c.id], points: c.pts.map((q) => [q.m, q.acc] as [number, number]), width: 1.3 })),
          { label: ALGOS[inUse].name, color: ALGO_COLORS[inUse], points: mine.pts.map((q) => [q.m, q.acc] as [number, number]), band: mine.pts.map((q) => [q.m, q.lo, q.hi] as [number, number, number]), width: 2.4 },
        ]}
      />
      {/* short names, so the legend stays on one or two lines in a third of the width */}
      <Legend items={ALGO_IDS.map((id) => ({ label: SHORT_ALGO[id], color: ALGO_COLORS[id] }))} />
      <Caption
        plain={`The thick line is yours, with its likely range. It narrows as you record more; EEGNet needs many more ${W.tries}.`}
        tech="Thick: in use, with 95% interval. Cross-validated per m trials; extrapolated beyond n."
      />
    </Panel>
  );
}

function CompareView({ model, session, onUseAlgo }: { model: Model; session: Session | null; onUseAlgo: (a: Algo) => void }) {
  const W = useWords();
  const trials = useMemo(() => session?.trials ?? [], [session]);
  const rows = useMemo(() => compareAlgos(trials), [trials]);
  const used = trials.filter((t) => t.use).length;
  const inUse = model.algo ?? "csp";
  const [chosen, setChosen] = useState<Algo | null>(null);
  return (
    <div className="flex flex-col gap-4">
      <Card className="overflow-hidden">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-raised text-[13px] text-muted">
              <th className="px-5 py-2 font-normal">{W.w("Model", "Model")}</th>
              <th className="whitespace-nowrap py-1.5 pr-4 font-normal">{W.w("Score on your tries", "Accuracy (95% CI)")}</th>
              <th className="whitespace-nowrap py-1.5 pr-4 text-right font-normal" title={W.w("Better than guessing, corrected (Cohen's κ)", "Cohen's κ")}>{W.w("Above guessing", "κ")}</th>
              <th className="whitespace-nowrap py-1.5 pr-4 text-right font-normal">{W.w("Time per decision", "Inference")}</th>
              <th className="whitespace-nowrap py-1.5 pr-4 text-right font-normal">{W.w("Training", "Train time")}</th>
              <th className="whitespace-nowrap py-1.5 pr-4 font-normal">{W.w("Needs", "Min. trials")}</th>
              <th className="py-2 pr-5" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const A = ALGOS[r.id];
              const on = r.id === inUse;
              return (
                <tr key={r.id} className={`border-b border-raised last:border-b-0 ${on ? "bg-neural/[0.06]" : ""}`}>
                  <td className="px-5 py-1.5">
                    <span className="flex flex-col">
                      <span className="text-[15px] font-medium text-bone">{A.name}</span>
                      <span className="text-[13px] text-muted">{W.w(A.plain, A.how)}</span>
                    </span>
                  </td>
                  <td className="whitespace-nowrap py-1.5 pr-4">
                    <span className="flex items-center gap-3">
                      <span className="relative h-2 w-28 rounded-full bg-raised" aria-hidden="true">
                        <span className="absolute inset-y-0 rounded-full bg-neural/35" style={{ left: `${r.model.low * 100}%`, width: `${(r.model.high - r.model.low) * 100}%` }} />
                        <span className="absolute top-1/2 h-3 w-0.5 -translate-y-1/2 rounded-full" style={{ left: `${r.model.accuracy * 100}%`, background: ALGO_COLORS[r.id] }} />
                        <span className="absolute top-1/2 h-3 w-px -translate-y-1/2 bg-dim" style={{ left: "50%" }} />
                      </span>
                      <span className="font-mono text-[14px] text-bone">{pct(r.model.accuracy)}</span>
                      <span className="font-mono text-[13px] text-muted">
                        {pct(r.model.low)}–{pct(r.model.high)}
                      </span>
                    </span>
                  </td>
                  <td className="whitespace-nowrap py-1.5 pr-4 text-right font-mono text-[14px] text-soft">{r.kappa.toFixed(2)}</td>
                  <td className="whitespace-nowrap py-1.5 pr-4 text-right font-mono text-[14px] text-soft">{A.latency} ms</td>
                  <td className="whitespace-nowrap py-1.5 pr-4 text-right font-mono text-[14px] text-soft">{A.trainS < 1 ? `${A.trainS * 1000} ms` : `${A.trainS} s`}</td>
                  <td className={`whitespace-nowrap py-1.5 pr-4 text-[14px] ${r.enough ? "text-soft" : "text-warn"}`}>
                    {r.enough ? `${A.minTrials}+ ✓` : W.w(`${A.minTrials}+ (you have ${used})`, `≥ ${A.minTrials} (n = ${used})`)}
                  </td>
                  <td className="whitespace-nowrap py-1.5 pr-5 text-right">
                    <UseButton
                      inUse={on}
                      label="Use this"
                      onClick={() => {
                        setChosen(r.id);
                        onUseAlgo(r.id);
                      }}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
      {/* iteration 5: the advice under the table; each model's learning curve is on the Curves tab (with it here, this tab
          was taller than the window and the screen-fit shrank everything) */}
      <div className="grid grid-cols-1 gap-x-10 gap-y-2 px-1 xl:grid-cols-2">
        <p className="text-[15px] leading-[1.5] text-soft">
          {W.w(
            `All scored on the same ${used} ${W.tries}. When two ranges overlap, the difference may be luck: pick the simpler, faster model.`,
            `Same ${used} trials, same folds. Overlapping intervals are not a meaningful difference; prefer the simpler model.`,
          )}
        </p>
        <p className="text-[15px] leading-[1.5] text-muted">
          {W.w(`“Use this” trains a new version of the ${W.profile} with that method. The old version stays saved. How each method improves with more ${W.tries} is on Curves.`, `“Use this” fits a new model version with that pipeline; earlier versions stay saved. Learning curves per model are on Curves.`)}
        </p>
        {chosen && chosen === inUse && (
          <p role="status" className="flex items-center gap-2 text-[15px] text-pulse">
            <CheckIcon /> {W.Profile} v{model.version} {W.w("now uses", "now runs")} {ALGOS[chosen].name}.
          </p>
        )}
      </div>
    </div>
  );
}

/* ── 5 · Send to an app ────────────────────────────────────── */

function SendView({ model, output, tab: t }: { model: Model | null; output: Output; tab: number }) {
  const W = useWords();
  const th = output.threshold;
  // iteration 5: "How a command travels" (it was a fold on the Send screen) comes first
  if (t === 0)
    return (
      <Panel title={W.w("How a command travels", "Command path")} sub={W.w("Two examples, with your safety minimum", "Two decisions against your threshold")}>
        <Strip output={output} />
        <Caption
          plain={`The first is sure enough, so Silvia sends it and ${output.target === "game" ? "the dot" : "your app"} moves. The second isn't, so nothing moves. Move the minimum on Send to change the examples.`}
          tech="Decisions above θ are emitted as commands; below θ they're dropped. The examples follow the threshold set on the Send screen."
        />
      </Panel>
    );
  const tab = t - 1;

  if (tab === 0) {
    if (!model) return <p className="text-[16px] text-muted">Train a {W.profile} first.</p>;
    const curve = gateCurve(model);
    const at = (t: number) => curve.reduce((b, q) => (Math.abs(q.t - t) < Math.abs(b.t - t) ? q : b), curve[0]);
    const marks = [0.5, 0.6, 0.7, 0.75, 0.8, 0.85, 0.9, 1];
    if (!marks.some((m) => Math.abs(m - th) < 0.001)) marks.push(th);
    marks.sort((a, b) => a - b);
    return (
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Panel title={W.w("What the minimum does, on your recorded trials", "Coverage and error vs threshold")}>
          <LineChart
            label="Share of commands sent and share wrong, for each safety minimum"
            height={270}
            x={{ min: 0.5, max: 1, ticks: [0.5, 0.6, 0.7, 0.8, 0.9, 1], fmt: (v) => `${Math.round(v * 100)}%`, label: W.w("minimum", "threshold") }}
            y={{ min: 0, max: 1, ticks: [0, 0.25, 0.5, 0.75, 1], fmt: (v) => `${Math.round(v * 100)}%` }}
            vlines={[{ x: th, label: W.w(`your ${Math.round(th * 100)}%`, `θ = ${th.toFixed(2)}`), color: C.safety, dash: "0" }]}
            series={[
              { label: "sent", color: C.blue, points: curve.map((q) => [q.t, q.sent]), width: 2 },
              { label: "wrong", color: C.bad, points: curve.map((q) => [q.t, q.wrong]), width: 2 },
            ]}
          />
          <Legend items={[{ label: W.w("Commands sent", "Coverage"), color: C.blue }, { label: W.w("Wrong commands sent", "Errors (of all decisions)"), color: C.bad }]} />
          <Caption
            plain="Moving the minimum right sends fewer commands, and the wrong ones disappear first. Past a point you only lose right ones."
            tech="From the training trials' posteriors; LDA isn't calibrated, so live rates differ."
          />
        </Panel>
        <Panel title={W.w("At each minimum", "Operating points")}>
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-raised text-[13px] text-muted">
                <th className="py-1.5 font-normal">{W.w("Minimum", "θ")}</th>
                <th className="py-1.5 text-right font-normal">{W.w("Sent", "Coverage")}</th>
                <th className="py-1.5 text-right font-normal">{W.w("Wrong", "Errors")}</th>
                <th className="py-1.5 text-right font-normal">{W.w("Wrong of sent", "FDR")}</th>
              </tr>
            </thead>
            <tbody>
              {marks.map((m) => {
                const q = at(m);
                const mine = Math.abs(m - th) < 0.001;
                return (
                  <tr key={m} className={`border-b border-raised font-mono text-[14px] last:border-b-0 ${mine ? "text-safety" : "text-soft"}`}>
                    <td className="py-1.5">{Math.round(m * 100)}%{mine && " ←"}</td>
                    <td className="py-1.5 text-right">{pct(q.sent)}</td>
                    <td className="py-1.5 text-right">{pct(q.wrong)}</td>
                    <td className="py-1.5 text-right">{pct(q.wrongOfSent)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Panel>
      </div>
    );
  }

  if (tab === 1) {
    const sample = JSON.stringify(
      { type: "command", name: "LEFT", confidence: 0.86, model: `v${model?.version ?? 1}`, algo: ALGOS[model?.algo ?? "csp"].name, seq: 42, at: "2026-12-01T14:02:11.512Z" },
      null,
      2,
    );
    const latency = model?.latency ?? 15;
    const budget = [
      { label: W.w("Signal window", "Window"), ms: WINDOW_MS, color: C.dim },
      { label: W.w("Processing", "Inference"), ms: latency, color: C.blue },
      { label: W.w("Delivery", "WebSocket"), ms: 3, color: C.violet },
    ];
    const total = budget.reduce((a, b) => a + b.ms, 0);
    return (
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Panel title={W.w("What your app receives", "Message schema")}>
          <pre className="rounded-lg border border-raised bg-void/50 px-4 py-3 font-mono text-[13px] leading-[1.5] text-glow">{sample}</pre>
          <Rows
            wide
            rows={[
              ["name", W.w("The command: LEFT or RIGHT", '"LEFT" | "RIGHT"')],
              ["confidence", W.w("How sure, 0 to 1. Only commands at or above your minimum are sent", `number 0–1, ≥ ${th.toFixed(2)}`)],
              ["model · algo", W.w("Which model version, and which method", "model version and pipeline")],
              ["seq · at", W.w("A running number and the time", "monotonic sequence, ISO 8601 UTC")],
            ]}
          />
        </Panel>
        <div className="flex flex-col gap-5">
          <Panel title={W.w("How it travels", "Transport")}>
            <Rows
              wide
              rows={[
                [W.w("Address", "Endpoint"), "wss://localhost:7820/commands"],
                [W.w("Access", "Auth"), W.w("A key per project; test keys use simulated data", "Project API key, query or header")],
                [W.w("Format", "Frames"), W.w("One JSON message per command", "JSON text frames, one per decision over θ")],
                [W.w("Still there?", "Keep-alive"), W.w("A “heartbeat” message every 5 s", '{"type":"heartbeat"} every 5 s')],
                [W.w("Brain data", "Raw EEG"), W.w("Never sent, unless you allow it", "Not sent; opt-in LSL outlet per app")],
              ]}
            />
          </Panel>
          <Panel title={W.w("Where the delay comes from", "Latency budget")} sub={`≈ ${total} ms ${W.w("per command", "per decision")}`}>
            <div className="flex h-6 w-full overflow-hidden rounded-md" role="img" aria-label={`Delay: ${budget.map((b) => `${b.label} ${b.ms} ms`).join(", ")}`}>
              {budget.map((b) => (
                <span key={b.label} style={{ width: `${Math.max(1.5, (b.ms / total) * 100)}%`, background: b.color, opacity: 0.8 }} />
              ))}
            </div>
            <Legend items={budget.map((b) => ({ label: `${b.label} ${b.ms} ms`, color: b.color, box: true }))} />
            <Caption plain="Most of the delay is the second of signal read before each decision." tech="Mostly the 1 s window; a shorter one trades accuracy for speed." />
          </Panel>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
      <Panel title={W.w("Every output is a plugin", "Output plugins")}>
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-raised text-[13px] text-muted">
              <th className="py-1.5 pr-3 font-normal">{W.w("Output", "Plugin")}</th>
              <th className="py-1.5 pr-3 font-normal">{W.w("How", "Transport")}</th>
              <th className="py-1.5 font-normal">{W.w("Status", "Status")}</th>
            </tr>
          </thead>
          <tbody>
            {INTEGRATIONS.map((i) => (
              <tr key={i.id} className="border-b border-raised last:border-b-0">
                <td className="py-2 pr-3 text-[14px] text-bone">
                  {i.name} <span className="font-mono text-[12px] text-dim">{PLUGIN_ID[i.id]}</span>
                </td>
                <td className="py-2 pr-3 text-[14px] text-soft">{TRANSPORT[i.id]}</td>
                {/* iteration 5: every status badge the same width */}
                <td className="py-2">
                  {i.group === "ready" ? (
                    <Badge tone="blue" className={STATUS_W}>
                      {i.id === "game" ? "Built in" : "Ready"}
                    </Badge>
                  ) : (
                    <Badge className={STATUS_W}>{W.w("Coming later", "Planned")}</Badge>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
      <Panel title={W.w("Is Silvia plugin-based?", "Plugin interface")}>
        <p className="text-[15px] leading-[1.5] text-soft">
          {W.w(
            "Yes. Headsets come in through input plugins and commands leave through output plugins. The part in the middle, which learns and decides, stays the same whatever you connect.",
            "Inputs and outputs are adapters behind two small interfaces; the core (sync, preprocessing, decoder, gate, router) is shared.",
          )}
        </p>
        <pre className="rounded-lg border border-raised bg-void/50 px-4 py-3 font-mono text-[13px] leading-[1.5] text-soft">{`interface OutputPlugin {
  id: string;           // "ws.json"
  send(cmd: Command): void;
  stop?(): void;        // on Pause
}`}</pre>
        <Caption plain="Pause reaches every output at once." tech="Pause and override run in the core and reach every plugin." />
      </Panel>
    </div>
  );
}

const PLUGIN_ID: Record<string, string> = {
  game: "silvia.demo",
  app: "ws.json",
  ros: "ros2.cmd",
  engines: "unity · unreal",
  vr: "webxr",
  boards: "serial · mqtt",
  keys: "hid",
};
const TRANSPORT: Record<string, string> = {
  game: "In the app",
  app: "WebSocket, JSON",
  ros: "ROS 2 topic /silvia/command",
  engines: "Engine package over WebSocket",
  vr: "WebXR / OpenXR input",
  boards: "USB serial or MQTT",
  keys: "Simulated key presses",
};

/* ── 6 · Test and improve ──────────────────────────────────── */

function TestView({ last, model, tab }: { last: LastTest; model: Model | null; tab: number }) {
  const W = useWords();
  const m = useMemo(() => liveMetrics(last, last.settings.speed), [last]);
  const th = last.settings.threshold;
  const tone = (o: string) => (o === "moved" ? C.blue : o === "wrong" ? C.bad : o === "ignored" ? C.warn : C.dim);

  if (tab === 0)
    return (
      <Panel title={W.w("Every command of the last test", "Per-command confidence")} sub={`${m.cmds.length} ${W.w("commands", "decisions")} · ${m.targets} ${W.w("targets", "targets")}`}>
        <Scatter
          label={W.w("How sure Silvia was of each command, in order, with the safety minimum", "Per-command confidence, in order, with the threshold")}
          height={270}
          x={{ min: 0, max: Math.max(10, m.cmds.length + 1), ticks: Array.from({ length: 6 }, (_, i) => Math.round((i * Math.max(10, m.cmds.length + 1)) / 5)), label: W.w("command", "#") }}
          y={{ min: 0.45, max: 1, ticks: [0.5, 0.75, 1], fmt: (v) => `${Math.round(v * 100)}%` }}
          line={[
            [0, th],
            [Math.max(10, m.cmds.length + 1), th],
          ]}
          points={m.cmds.map((c, i) => ({ x: i + 1, y: c.outcome === "manual" ? 0.47 : c.conf, color: tone(c.outcome), title: `#${i + 1} · ${c.cue ?? "by hand"} · ${Math.floor(c.conf * 100)}% · ${c.outcome}` }))}
        />
        <Legend
          items={[
            { label: `${W.w("Toward the target", "Correct")} ${m.toward}`, color: C.blue, box: true },
            { label: `${W.w("Wrong way", "Error")} ${m.wrong}`, color: C.bad, box: true },
            { label: `${W.w("Ignored, under the minimum", "Below θ")} ${m.ignored}`, color: C.warn, box: true },
            { label: `${W.w("By hand", "Manual")} ${m.manual}`, color: C.dim, box: true },
            { label: W.w(`Minimum ${Math.round(th * 100)}%`, `θ = ${th.toFixed(2)}`), color: C.muted, dash: true },
          ]}
        />
        <Caption plain="Each dot is one command. Below the dashed line Silvia ignored it, so nothing moved." tech="Decisions in order; points below θ were gated. Manual overrides are drawn at the bottom." />
      </Panel>
    );

  if (tab === 1) {
    // bins that cover the delays seen, about 8 of them, in whole 5 ms steps
    const lo = Math.floor(Math.min(WINDOW_MS, ...m.delays) / 5) * 5;
    const hi = Math.ceil((Math.max(WINDOW_MS + 5, ...m.delays) + 1) / 5) * 5;
    const width = Math.max(5, Math.ceil((hi - lo) / 8 / 5) * 5);
    const bins = Array.from({ length: Math.ceil((hi - lo) / width) }, (_, i) => ({ from: lo + i * width, n: 0 }));
    for (const d of m.delays) bins[Math.min(bins.length - 1, Math.max(0, Math.floor((d - lo) / width)))].n++;
    return (
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Panel title={W.w("Delay of each command", "Latency distribution")}>
          <Bars label="How many commands had each delay" height={250} y={{ min: 0, max: Math.max(4, ...bins.map((b) => b.n)), ticks: [0, 5, 10, 15, 20].filter((t) => t <= Math.max(4, ...bins.map((b) => b.n))) }} items={bins.map((b) => ({ label: `${b.from}`, value: b.n, color: C.blue }))} />
          <Caption plain="In milliseconds, from the end of the signal Silvia read to the command leaving. Almost all of it is the one-second window." tech="Window end → command emitted, ms. Spread from processing jitter." />
        </Panel>
        <Panel title={W.w("In short", "Summary")}>
          <Rows
            rows={[
              [W.w("Average delay", "Mean latency"), `${Math.round(m.meanDelay)} ms`],
              [W.w("Slowest", "Max"), `${Math.max(0, ...m.delays)} ms`],
              [W.w("Signal read per decision", "Window"), `${WINDOW_MS} ms`],
              [W.w("Processing", "Inference"), `${model?.latency ?? 15} ms`],
              [W.w("A decision every", "Decision interval"), `${SPEED_MS[last.settings.speed]} ms`],
            ]}
          />
        </Panel>
      </div>
    );
  }

  // a fair comparison: of the commands that pass the same minimum, the share that's right, on recorded tries and live
  const gate = model ? gateCurve(model).find((q) => Math.abs(q.t - th) < 0.005) : undefined;
  const offline = gate && gate.sent > 0 ? 1 - gate.wrongOfSent : (model?.accuracy ?? 0);
  const gap = offline - m.P;
  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Panel title={W.w("The test's numbers", "Online metrics")}>
        <Rows
          rows={[
            [W.w("Targets reached", "Hit rate"), `${m.hits} / ${m.targets} (${pct(m.hits / Math.max(1, m.targets))})`],
            [W.w("Random commands would reach", "Chance"), m.chance === null ? W.w("too few targets", "n < 5") : `≈ ${m.chance} / ${m.targets}`],
            [W.w("Chance of this by luck", "p (binomial, vs 0.4)"), pText(m.p)],
            [W.w("Commands that went the right way", "Command accuracy"), pct(m.P)],
            [W.w("Ignored, under the minimum", "Gated"), `${m.ignored} of ${m.cmds.length - m.manual}`],
            [W.w("Commands per target", "Decisions / target"), m.perTarget.toFixed(1)],
            [W.w("Information per command", "Bits / decision"), m.bits.toFixed(2)],
            [W.w("Information per minute", "ITR (Wolpaw)"), `${m.itr.toFixed(1)} bits/min`],
          ]}
        />
      </Panel>
      <Panel title={W.w("Recorded trials vs live, at your minimum", "Offline vs online, same θ")}>
        <Bars
          label="Share of commands over the minimum that were right, on recorded trials and live"
          height={210}
          y={{ min: 0, max: 1, ticks: [0, 0.5, 1], fmt: (v) => `${v * 100}%` }}
          hlines={[{ y: 0.5, label: W.w("guessing", "chance"), color: C.dim }]}
          items={[
            { label: W.w("Recorded", "Offline"), value: offline, color: C.blue },
            { label: W.w("Live", "Online"), value: m.P, color: C.violet },
          ]}
        />
        <Caption
          plain={
            gap > 0.05
              ? "Live is lower than on the recorded trials. That's common (the person gets tired, and there's no second chance), but a big gap means it's worth recording more."
              : "Live is about as good as on the recorded trials, so the model holds up in use."
          }
          tech={gap > 0.05 ? `Online precision ${pct(gap)} below offline at the same θ: non-stationarity or feedback effects; consider recalibrating.` : "Online precision matches offline at the same θ."}
        />
      </Panel>
    </div>
  );
}

/* ── Test results ──────────────────────────────────────────── */

function ResultsView({ runs, profiles }: { runs: Run[]; profiles: Model[] }) {
  const W = useWords();
  const sorted = [...runs].sort((a, b) => a.n - b.n);
  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
      <Panel title={W.w("Targets reached", "Hit rate per run")}>
        <Bars
          label="Share of targets reached in each test"
          height={220}
          y={{ min: 0, max: 1, ticks: [0, 0.5, 1], fmt: (v) => `${v * 100}%` }}
          hlines={[{ y: 0.4, label: W.w("random", "chance"), color: C.dim }]}
          items={sorted.map((r) => ({ label: runName(r, W.tech), value: runRate(r), color: C.blue }))}
        />
      </Panel>
      <Panel title={W.w("Commands the right way", "Command accuracy per run")}>
        <Bars
          label="Share of sent commands that went the right way, per test"
          height={220}
          y={{ min: 0, max: 1, ticks: [0, 0.5, 1], fmt: (v) => `${v * 100}%` }}
          hlines={[{ y: 0.5, label: W.w("guessing", "chance"), color: C.dim }]}
          items={sorted.map((r) => ({ label: runName(r, W.tech), value: runCmdAccuracy(r), color: C.violet }))}
        />
      </Panel>
      <Panel title={W.w(`Each ${W.profile} version`, "Offline accuracy per model version")}>
        <Bars
          label={W.w(`The score of each ${W.profile} version, with its likely range`, "Cross-validated accuracy per model version, with 95% interval")}
          height={220}
          y={{ min: 0, max: 1, ticks: [0, 0.5, 1], fmt: (v) => `${v * 100}%` }}
          hlines={[{ y: READY, label: W.w("ready", "ready"), color: C.safety }]}
          items={profiles.map((m) => ({ label: `v${m.version}`, value: m.accuracy, lo: m.low, hi: m.high, color: C.blue }))}
        />
        <Caption plain="The lines show each version's likely range. Overlapping ranges mean the versions may be equally good." tech="Whiskers: 95% Wilson intervals." />
      </Panel>
    </div>
  );
}

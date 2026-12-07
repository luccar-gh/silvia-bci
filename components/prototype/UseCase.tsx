"use client";

import { useEffect, useRef, useState } from "react";
import { trainModel, batch, type Cue, type Model, type Output } from "./model";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  MoreDetails,
  SIDE_WORK,
  StepFooter,
  StepHeader,
} from "./ui";
import { Marker } from "./notes";
import { Product3D, gloveModel } from "./Device3D";
import { PauseIcon } from "./Test";
import { Minimum, Score, useWords } from "./words";

/**
 * Point 6 of the second round · ONE REAL-WORLD EXAMPLE: hand therapy after a stroke.
 * The same left/right hand training drives a robotic glove: when the wearer imagines
 * squeezing their weak hand and Silvia is sure enough, the glove closes that hand.
 * The therapist is the operator; the patient is the wearer. Simulated, and an example:
 * the glove and its software would be a medical product of their own.
 */

/** one cycle: rest → imagine (the cue) → the glove acts, or not */
const CYCLE = { rest: 1600, imagine: 2200, act: 1800 } as const;
type Stage = keyof typeof CYCLE;

export function UseCase({
  model,
  output,
  onTest,
  hasResult = false,
}: {
  model: Model | null;
  output: Output;
  /** missing while Test and improve is still locked */
  onTest?: () => void;
  /** NAV-05: there's a test result to go back to */
  hasResult?: boolean;
}) {
  const W = useWords();
  // without a trained profile yet, a sample one shows the idea
  const [sample] = useState(() => trainModel(batch(0, 20), 1));
  const profile = model ?? sample;
  const [side, setSide] = useState<Cue>("LEFT");
  const [paused, setPaused] = useState(false);
  const [stage, setStage] = useState<Stage>("rest");
  const [last, setLast] = useState<{ conf: number; sent: boolean } | null>(
    null,
  );
  const [count, setCount] = useState({ tries: 0, helped: 0 });
  const k = useRef(0);

  // the loop: rest, the wearer imagines the squeeze, then the glove closes if Silvia is sure enough
  useEffect(() => {
    if (paused) return;
    const id = window.setTimeout(() => {
      if (stage === "rest") return setStage("imagine");
      if (stage === "imagine") {
        const i = k.current++ % profile.conf.length;
        const conf = profile.conf[i];
        const sent = conf >= output.threshold;
        setLast({ conf, sent });
        setCount((c) => ({
          tries: c.tries + 1,
          helped: c.helped + (sent ? 1 : 0),
        }));
        return setStage("act");
      }
      setStage("rest");
    }, CYCLE[stage]);
    return () => window.clearTimeout(id);
  }, [stage, paused, profile, output.threshold]);

  const hand = side === "LEFT" ? "left" : "right";
  const closing = !paused && stage === "act" && !!last?.sent;
  const pct = Math.round(output.threshold * 100);

  return (
    <>
      <div className="flex flex-1 flex-col gap-7 short:gap-5">
        <StepHeader
          n={8}
          title="Example: hand therapy after a stroke"
          // iteration 5: one line; the profile it uses is in the steps and the bottom bar
          lead="What a researcher could build with Silvia: a patient imagines squeezing a weak hand, and a robotic glove closes it."
          right={
            hasResult &&
            onTest && (
              <Button variant="secondary" onClick={onTest}>
                ← Back to results
              </Button>
            )
          }
        />

        <div
          // iteration 5: both cards reach down to the bottom bar
          className={`${SIDE_WORK.replace("xl:grid-cols-[360px_minmax(0,1fr)]", "xl:grid-cols-[minmax(0,1fr)_380px]")} flex-1`}
        >
          <Card className="relative flex flex-col overflow-hidden">
            <Marker n={1} />
            <div className="flex min-h-[52px] items-center gap-3 border-b border-raised px-5 py-2">
              <Badge tone={paused ? "muted" : "blue"}>
                {paused ? "Paused" : "Simulated"}
              </Badge>
              <span className="whitespace-nowrap text-[16px] text-bone">
                Glove on the {hand} hand
              </span>
              <span
                className="ml-auto flex items-center gap-1 rounded-lg border border-raised p-0.5 text-[13px]"
                role="group"
                aria-label="Weak hand"
              >
                {(["LEFT", "RIGHT"] as Cue[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={side === c}
                    onClick={() => setSide(c)}
                    className={`whitespace-nowrap rounded-md px-2.5 py-1 transition-colors ${side === c ? "bg-raised text-bone" : "text-muted hover:text-soft"}`}
                  >
                    {c === "LEFT" ? "Left hand" : "Right hand"}
                  </button>
                ))}
              </span>
              <Button size="sm" className="relative whitespace-nowrap" onClick={() => setPaused((p) => !p)}>
                <Marker n={3} className="-left-3 -top-2" />
                <PauseIcon className="h-3.5 w-3.5" /> {paused ? "Resume" : "Pause"}
              </Button>
            </div>

            <div className="grid flex-1 grid-cols-[minmax(0,1fr)_230px] items-center gap-4 px-5 py-3">
              <Product3D
                model={gloveModel}
                state={{ side, target: closing ? 1 : 0 }}
                className="h-[300px] w-full short:h-[250px]"
                label={`A robotic glove on the ${hand} hand, ${closing ? "closing" : "open"}`}
                view={{ rx: 0.3, ry: side === "LEFT" ? 0.85 : -0.85, dist: 4.2, y: 0, fit: true }}
                sizes={{ tube: 0.026, node: 0.034 }}
              />
              <div className="relative flex flex-col gap-3" aria-live="polite">
                <Marker n={2} className="-left-4 -top-2" />
                <span className="font-mono text-[13px] uppercase tracking-[0.12em] text-muted">Now</span>
                <p className="text-[18px] font-semibold leading-[1.45] text-bone">
                  {paused
                    ? "Paused: the glove won't move."
                    : stage === "rest"
                      ? "Rest."
                      : stage === "imagine"
                        ? `“Imagine squeezing your ${hand} hand.”`
                        : last?.sent
                          ? "The glove closes the hand."
                          : "Not sure enough: the glove waits."}
                </p>
                <p className="min-h-[42px] text-[15px] leading-[1.45] text-soft">
                  {stage === "act" && last && !paused ? (
                    <>
                      Silvia read <span className="font-mono text-bone">{side}</span>, <span className="font-mono text-muted">{Math.floor(last.conf * 100)}% sure</span>
                      {last.sent ? " → it sends the command to the glove." : <> → under <span className="text-safety">{pct}%</span>, nothing is sent.</>}
                    </>
                  ) : (
                    "The therapist watches; the patient follows the cue."
                  )}
                </p>
                <div className="rounded-lg border border-raised px-3 py-2 text-[14px] text-muted">
                  This session: <span className="text-bone">{count.helped}</span> of {count.tries} squeezes helped by the glove.
                </div>
              </div>
            </div>
          </Card>

          <Card className="relative flex flex-col">
            <Marker n={4} />
            <CardHeader title="How it connects" />
            <ol className="flex flex-col gap-3 px-5 py-4 text-[16px] leading-[1.45] text-soft">
              {[
                [
                  "The patient",
                  "wears the headset and imagines squeezing the weak hand.",
                ],
                [
                  "Silvia",
                  <>
                    reads it with their {W.profile} (
                    <Score accuracy={profile.accuracy} short />) and acts only
                    when <Minimum threshold={output.threshold} />.
                  </>,
                ],
                [
                  "One command",
                  <>
                    <span className="font-mono text-bone">{side}</span> goes to
                    the glove&apos;s software, over the same connection as “Your
                    app”.
                  </>,
                ],
                [
                  "The glove",
                  "closes the hand: the movement the brain asked for.",
                ],
              ].map(([who, what], i) => (
                <li key={i} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-divider font-mono text-[13px] text-muted">
                    {i + 1}
                  </span>
                  <span>
                    <span className="text-bone">{who}</span> {what}
                  </span>
                </li>
              ))}
            </ol>
            {/* iteration 5: one line always; who does what, folded */}
            <div className="mt-auto flex flex-col gap-2 border-t border-raised px-5 py-3 text-[14px] leading-[1.45] text-muted">
              <span>An example: the glove and its software would be a medical product of their own. Silvia isn&apos;t a medical device.</span>
              <MoreDetails label="Who does what">
                <span className="flex flex-col gap-2 text-[14px] leading-[1.45] text-muted">
                  <span>
                    The researcher builds this with Silvia. In the finished therapy product, a therapist would be the operator (sets the weak hand, watches, can pause the glove)
                    and the patient the wearer.
                  </span>
                  {/* iteration 5: the check moved from the test's summary to Set up → Technical details */}
                  <span>
                    {W.w(
                      `Each day would start with a 1-minute check: 20 ${W.tries}, to see whether the ${W.profile} still works for the patient.`,
                      "Each session would start with a 20-trial calibration check of the saved model.",
                    )}
                  </span>
                </span>
              </MoreDetails>
            </div>
          </Card>
        </div>
      </div>

      <StepFooter
        status={
          model
            ? `With ${W.profile} v${model.version} and your safety minimum.`
            : `With a sample ${W.profile}: train one to see yours here.`
        }
      >
        {onTest && (
          <Button variant="secondary" onClick={onTest}>
            {hasResult ? "← Back to results" : "Back to Test and improve"}
          </Button>
        )}
      </StepFooter>
    </>
  );
}

"use client";

import type { Headset } from "./model";
import { PLACE, useWords } from "./words";

/**
 * Point 8 · line drawings for fitting a headset: one per headset, on a head seen from
 * above (nose up), with its sensors named; and two small examples of a good and a
 * noisy signal, shown next to the live one.
 */

/** sensor positions on the head (top view, nose up), 10–20 system */
const POS: Record<string, [number, number]> = {
  AF7: [70, 60],
  AF8: [130, 60],
  AF3: [86, 52],
  AF4: [114, 52],
  F7: [46, 82],
  F8: [154, 82],
  F3: [76, 80],
  F4: [124, 80],
  FC5: [48, 104],
  FC6: [152, 104],
  FC3: [74, 98],
  FC4: [126, 98],
  T7: [30, 128],
  T8: [170, 128],
  C3: [66, 124],
  Cz: [100, 122],
  C4: [134, 124],
  CP3: [74, 150],
  CPz: [100, 152],
  CP4: [126, 150],
  TP9: [34, 150],
  TP10: [166, 150],
  P7: [46, 172],
  P8: [154, 172],
  O1: [84, 198],
  O2: [116, 198],
};

const line = { fill: "none", stroke: "currentColor", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

/** where the headset itself sits, drawn under the sensors */
function Frame({ id }: { id: string }) {
  if (id === "sim")
    return (
      <g {...line} strokeWidth={2} strokeOpacity={0.5} strokeDasharray="4 4">
        {/* a simple cap: round the head, and over the top from ear to ear */}
        <ellipse cx="100" cy="126" rx="66" ry="76" />
        <path d="M34 126 C40 70 160 70 166 126" />
      </g>
    );
  if (id === "muse")
    return (
      <g {...line} strokeWidth={2.5} strokeOpacity={0.55}>
        {/* a band across the forehead that goes round to the pods behind the ears */}
        <path d="M34 150 C30 110 46 66 70 60 C88 55 112 55 130 60 C154 66 170 110 166 150" />
      </g>
    );
  if (id === "openbci")
    return (
      <g {...line} strokeWidth={1.6} strokeOpacity={0.5}>
        {/* the frame: a ring round the head and arcs over the top */}
        <ellipse cx="100" cy="126" rx="70" ry="80" />
        <path d="M100 46 V206 M36 126 H164 M52 72 C80 110 120 110 148 72 M52 180 C80 142 120 142 148 180" />
      </g>
    );
  return (
    <g {...line} strokeWidth={1.6} strokeOpacity={0.5}>
      {/* two sets of arms, one on each side, reaching from behind the ears */}
      <path d="M40 150 C34 110 60 62 86 52 M40 150 C42 120 60 92 76 80 M40 150 C54 170 70 192 84 198 M40 150 C40 160 44 168 46 172" />
      <path d="M160 150 C166 110 140 62 114 52 M160 150 C158 120 140 92 124 80 M160 150 C146 170 130 192 116 198 M160 150 C160 160 156 168 154 172" />
    </g>
  );
}

/** a sensor's dot colour by its contact (the same colours as the contact list) */
const CONTACT_FILL: Record<string, string> = {
  good: "var(--color-neural)",
  fair: "var(--color-warn)",
  poor: "var(--color-bad)",
  checking: "var(--color-divider)",
};

export function HeadDrawing({
  device,
  className = "",
  legend = true,
  numbered,
  contact,
  focus = null,
}: {
  device: Headset;
  className?: string;
  /** the list of names under the drawing (off where the contact list next to it already names each number) */
  legend?: boolean;
  /** numbers in the dots whatever the count (iteration 5: on Connect headset, numbered up to 8 sensors) */
  numbered?: boolean;
  /** each sensor's contact, to colour its dot: good · fair · poor · checking */
  contact?: string[];
  /** the sensor that needs adjusting: a ring around it */
  focus?: number | null;
}) {
  const { tech } = useWords();
  // up to 4 sensors: numbered dots and a legend, so names never overlap (sensors can sit close together)
  const named = numbered ?? device.count <= 4;
  return (
    <figure className="flex w-full flex-col items-center gap-2">
      <svg viewBox="-12 6 224 236" className={`text-soft ${className}`} role="img" aria-label={`Where the ${device.name} sits: ${device.sensors.map((s) => PLACE[s] ?? s).join(", ")}`}>
        {/* the head from above: nose up, ears at the sides */}
        <g {...line} stroke="var(--color-divider)" strokeWidth={1.5}>
          <path d="M90 34 L100 19 L110 34" />
          <path d="M27 112 Q16 128 27 144 M173 112 Q184 128 173 144" />
          <ellipse cx="100" cy="126" rx="76" ry="88" fill="var(--color-void)" fillOpacity="0.35" />
        </g>
        <Frame id={device.id} />
        {device.sensors.map((s, i) => {
          const [x, y] = POS[s] ?? [100, 126];
          const level = contact?.[i];
          return (
            <g key={s}>
              {focus === i && <circle cx={x} cy={y} r={13} fill="none" stroke="var(--color-bad)" strokeWidth="1.5" strokeDasharray="3 2" />}
              <circle cx={x} cy={y} r={named ? 8 : 4.5} fill={CONTACT_FILL[level ?? "good"] ?? "var(--color-neural)"} stroke="var(--color-carbon)" strokeWidth="2" />
              {named ? (
                <text x={x} y={y + 3.5} textAnchor="middle" fontSize="10" fontWeight="600" fill={level === "fair" ? "#111827" : "#fff"} className="font-mono">
                  {i + 1}
                </text>
              ) : (
                <text x={x + 6} y={y - 5} fontSize="8" fill="var(--color-muted)" className="font-mono">
                  {s}
                </text>
              )}
            </g>
          );
        })}
        {/* iteration 5: well clear of the head's outline (it ends at y 214) */}
        <text x="100" y="236" textAnchor="middle" fontSize="9.5" fill="var(--color-dim)" className="font-mono">
          SEEN FROM ABOVE · NOSE UP
        </text>
      </svg>
      {named && legend && (
        <ol className="grid w-full grid-cols-2 gap-x-4 gap-y-1 text-[13px] leading-[1.45]">
          {device.sensors.map((s, i) => (
            <li key={s} className="flex items-center gap-2 text-soft">
              <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-neural font-mono text-[13px] font-semibold text-white">{i + 1}</span>
              {tech ? <span className="font-mono">{s}</span> : <span>{PLACE[s] ?? s}</span>}
              {!tech && <span className="font-mono text-[13px] text-dim">{s}</span>}
            </li>
          ))}
        </ol>
      )}
    </figure>
  );
}

/** a few seconds of signal, drawn the same way for both examples */
function trace(noisy: boolean) {
  let d = "";
  for (let x = 0; x <= 120; x += 1.5) {
    const calm = Math.sin(x * 0.42) * 3.2 + Math.sin(x * 1.3) * 1.2;
    const y = noisy ? (x > 34 && x < 58 ? 6 : x > 82 && x < 92 ? 25 : 15 + calm * 2.4 + Math.sin(x * 3.1) * 3) : 15 + calm;
    d += `${x ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d;
}

/** point 8: what a good and a noisy signal look like, side by side */
/** iteration 5: a good or a noisy signal as a tiny inline picture, next to its word (the two example cards became one line) */
export function MiniWave({ noisy = false }: { noisy?: boolean }) {
  return (
    <svg viewBox="0 0 120 30" className="inline-block h-4 w-12 shrink-0 align-middle" aria-hidden="true">
      <path d={trace(noisy)} fill="none" stroke={noisy ? "var(--color-warn)" : "var(--color-pulse)"} strokeWidth="2" />
    </svg>
  );
}

export function SignalExamples({ className = "" }: { className?: string }) {
  return (
    <div className={`flex flex-col gap-2 ${className}`} aria-label="Examples of a good and a noisy signal">
      {[
        { noisy: false, title: "Good", text: "Small, even waves" },
        { noisy: true, title: "Noisy", text: "Big jumps or flat lines" },
      ].map((e) => (
        <figure key={e.title} className="flex flex-col gap-1 rounded-lg border border-raised bg-void/50 px-2.5 py-2">
          <svg viewBox="0 0 120 30" className="h-7 w-full" aria-hidden="true">
            <path d={trace(e.noisy)} fill="none" stroke={e.noisy ? "var(--color-warn)" : "var(--color-pulse)"} strokeWidth="1.3" />
          </svg>
          <figcaption className="text-[13px] leading-[1.45]">
            <span className={e.noisy ? "text-warn" : "text-pulse"}>{e.title}:</span> <span className="text-muted">{e.text}</span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

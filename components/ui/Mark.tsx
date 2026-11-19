import { siArduino, siMeta, siPython, siRaspberrypi, siRos, siUnity, siUnrealengine, type SimpleIcon } from "simple-icons";

/**
 * The icons for what Silvia connects to, shared by the prototype, the landing and the poster.
 * A brand's own mark when the thing is a brand (Simple Icons, CC0; never redrawn), and a
 * plain line icon otherwise. Iteration 3 tried abstract 3D models here; the user preferred these.
 */
const OFFICIAL: Record<string, SimpleIcon> = {
  ros: siRos,
  unity: siUnity,
  unreal: siUnrealengine,
  meta: siMeta,
  arduino: siArduino,
  raspberrypi: siRaspberrypi,
  python: siPython,
};

/** line icons, 24 × 24, drawn with a 1.6 stroke */
const LINE: Record<string, string> = {
  game: "M6 9h12a3 3 0 0 1 3 3v1a3 3 0 0 1-5 2.2L14.5 14h-5L8 15.2A3 3 0 0 1 3 13v-1a3 3 0 0 1 3-3z M8 11v2 M7 12h2 M16 12h.01",
  code: "M9 8l-4 4 4 4 M15 8l4 4-4 4",
  cube: "M12 3l8 4.5v9L12 21l-8-4.5v-9z M12 12l8-4.5 M12 12v9 M12 12L4 7.5",
  globe: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z M3 12h18 M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9 M12 3c-2.5 2.5-3.5 5.5-3.5 9s1 6.5 3.5 9",
  keys: "M3 7h18v10H3z M7 11h.01 M11 11h.01 M15 11h.01 M8 14h8",
  arm: "M5 20h8 M9 20v-5l5-5 M14 10l3-3 M17 7l2 2 M14 10l2 2",
  chip: "M7 7h10v10H7z M10 4v3 M14 4v3 M10 17v3 M14 17v3 M4 10h3 M4 14h3 M17 10h3 M17 14h3",
  goggles: "M3 9h18v5a2 2 0 0 1-2 2h-4l-2-2h-2l-2 2H5a2 2 0 0 1-2-2z",
  // a hand in a glove: four fingers, the thumb, and the glove's cuff
  hand: "M8 13V6a1.5 1.5 0 0 1 3 0v5 M11 10V4.5a1.5 1.5 0 0 1 3 0V11 M14 10.5V6a1.5 1.5 0 0 1 3 0v6 M17 10a1.5 1.5 0 0 1 3 0v4a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-2.7L4.6 15a1.5 1.5 0 0 1 2.4-1.8L8 14.5 M8 19h9",
  // EEG: a few lines of signal
  eeg: "M3 7h3l1.5-2 2 4 1.5-2H21 M3 12h4l1-1.5 2 3 1.5-2.5 1.5 1H21 M3 17h3l2 2 1.5-3 2 2H21",
};

/** which marks stand for each output in the prototype's "Where to send" */
export const OUTPUT_MARKS: Record<string, string[]> = {
  game: ["game"],
  app: ["code"],
  ros: ["ros"],
  engines: ["unity", "unreal"],
  vr: ["meta"],
  boards: ["arduino", "raspberrypi"],
  keys: ["keys"],
};

export const MARK_NAMES: Record<string, string> = {
  ros: "ROS",
  unity: "Unity",
  unreal: "Unreal Engine",
  meta: "Meta Quest",
  arduino: "Arduino",
  raspberrypi: "Raspberry Pi",
  python: "Python",
};

/** one icon: the brand's mark, or a line icon (decorative: the name is always written next to it) */
export function Mark({ k, className = "h-4 w-4" }: { k: string; className?: string }) {
  const brand = OFFICIAL[k];
  if (brand)
    return (
      <svg viewBox="0 0 24 24" className={`shrink-0 fill-current ${className}`} aria-hidden="true">
        <path d={brand.path} />
      </svg>
    );
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <path d={LINE[k] ?? LINE.code} />
    </svg>
  );
}

/** several marks side by side */
export function Marks({ keys, className = "h-4 w-4", gap = "gap-1.5" }: { keys: string[]; className?: string; gap?: string }) {
  return (
    <span className={`inline-flex items-center ${gap}`}>
      {keys.map((k) => (
        <Mark key={k} k={k} className={className} />
      ))}
    </span>
  );
}

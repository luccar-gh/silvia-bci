"use client";

import { createContext, useContext } from "react";
import { stepName } from "./model";
import { useWords } from "./words";

/**
 * The annotation layer: with notes on, numbered markers sit on the screen and a panel
 * explains each one. Screenshots with notes on are the annotated wireframes.
 * Each note comes from story map v2: a micro-interaction (blue card), a backend step,
 * or a safety control (pink card).
 */

export type NoteType = "micro" | "backend" | "safety";
export type Note = { n: number; type: NoteType; title: string; text: string; story?: string };

export const NOTE_STYLE: Record<NoteType, { label: string; dot: string; marker: string }> = {
  micro: { label: "Micro-interaction", dot: "bg-pulse", marker: "bg-pulse text-void" },
  backend: { label: "Backend", dot: "bg-glow", marker: "bg-glow text-void" },
  safety: { label: "Safety", dot: "bg-safety", marker: "bg-safety text-void" },
};

export const NOTES: Note[][] = [
  // 1 · Set up
  [
    {
      n: 1,
      type: "backend",
      title: "The project is saved",
      text: "Creating a project saves it with its own ID. Devices, recordings, profiles and test results are kept under it.",
      story: "Create a project so my devices, data and runs stay together.",
    },
    {
      n: 2,
      type: "backend",
      title: "A ready-made setup",
      text: "Sensors, signal cleaning and the kind of profile come from the setup, so there's no pipeline to build. The headset is chosen in the next step, not here.",
      story: "Start from a ready-made template so I don't have to build a pipeline.",
    },
    {
      n: 3,
      type: "micro",
      title: "Errors say what to do",
      text: "An empty name shows a plain message under the field and in the bottom bar. The button never fails silently.",
    },
    {
      n: 4,
      type: "micro",
      title: "One menu for where you are",
      text: "The side menu is the only progress display: it ticks finished steps, marks the current one, locks those that need an earlier step, and names what each step produced, like “v1 · right 8 of 10”. A warning line means it needs you.",
    },
  ],
  // 2 · Connect headset
  [
    {
      n: 1,
      type: "micro",
      title: "One place to choose",
      text: "Only here. The simulated headset comes first, recommended for this demo. Headsets coming later are greyed out and can't be chosen.",
      story: "Pick my headset from a list and connect it.",
    },
    {
      n: 2,
      type: "micro",
      title: "Get it ready",
      text: "Each headset's own steps, from its maker's guide.",
    },
    {
      n: 3,
      type: "backend",
      title: "Searching, for 10 seconds",
      text: "Scans Bluetooth and the USB receivers. Nothing after 10 s: what to check, and Search again.",
      story: "See if it's connected, and what to do if it isn't.",
    },
    {
      n: 4,
      type: "backend",
      title: "Contact checked every second",
      text: "Each sensor is named by its place first and glows on the 3D head by its contact.",
      story: "See the live signal and each sensor's quality so I can fix a bad one.",
    },
    {
      n: 5,
      type: "micro",
      title: "A warning with one fix",
      text: "What you'd do in real life, and what to click here to simulate it: “I adjusted it”. The head turns to the loose sensor. A low battery shows here too.",
      story: "Get a warning when the signal drops or gets noisy.",
    },
    {
      n: 6,
      type: "micro",
      title: "Good or noisy, side by side",
      text: "Two examples next to the live signal. “BLINK” marks a blink, not a bad sensor.",
    },
    {
      n: 7,
      type: "micro",
      title: "Next waits for a good signal",
      text: "“Continue anyway” is a fallback, and Record keeps warning about the loose sensor.",
    },
    {
      n: 8,
      type: "micro",
      title: "Fit it",
      text: "Once connected: a drawing from above, the sensors' places, and how to prepare.",
    },
    {
      n: 9,
      type: "backend",
      title: "Ask for a headset",
      text: "For one that isn't listed: how it connects, and whether it streams over LSL. Counted with no personal data.",
    },
  ],
  // 3 · Record data
  [
    {
      n: 1,
      type: "backend",
      title: "Code, consent and access",
      text: "Recordings are stored with the wearer's code only, never a name, and with the access you chose. A reminder asks you to get and document consent under your study's protocol; an optional reference is saved with the recording.",
      story: "Set the participant code, task and permissions before I start.",
    },
    {
      n: 2,
      type: "micro",
      title: "Optional practice, then a steady rhythm",
      text: "Two practice tries that aren't saved, if you want them, then “Ready? Recording starts”. Every try: get ready → imagine, with a countdown → rest, with a countdown. Space pauses.",
      story: "Follow cues like “imagine moving left” so each trial gets the right label.",
    },
    {
      n: 3,
      type: "micro",
      title: "Show to the wearer",
      text: "The same cue, full screen, for the person wearing the headset. Esc goes back to the operator's view.",
    },
    {
      n: 4,
      type: "backend",
      title: "Labels on the signal",
      text: "Each cue is saved as a marker on the signal, so every try knows whether it was LEFT or RIGHT.",
    },
    {
      n: 5,
      type: "backend",
      title: "Noise detection",
      text: "Blinks and movement are detected per try. Noisy tries are flagged and set aside by default. Training needs at least 6 clean tries of each hand; with fewer, Silvia asks for more.",
      story: "See which trials are noisy so I can leave them out.",
    },
    { n: 6, type: "micro", title: "Add a try back", text: "Each try has a switch for training; the counts update at once." },
  ],
  // 4 · Train profile
  [
    {
      n: 1,
      type: "backend",
      title: "A training job",
      text: "Training runs as a job on the server: queued → running → done. Some tries are kept aside to score it.",
      story: "See the training progress until the model is ready.",
    },
    { n: 2, type: "micro", title: "Progress in plain words", text: "Three named stages and the time left, instead of a spinner with no end." },
    {
      n: 3,
      type: "backend",
      title: "Tested on unseen tries",
      text: "“About 8 of 10”, next to what guessing gets: scored on tries it didn't learn from, with its likely range.",
      story: "See how accurate and fast the model is so I know if it's ready.",
    },
    {
      n: 4,
      type: "micro",
      title: "A clear ready line",
      text: "Ready only when right at least 7 of 10 times and clearly above guessing; “Ready to use” from 20 tries.",
    },
    {
      n: 5,
      type: "micro",
      title: "Where it's unsure",
      text: "Each hand's score, and (folded) the wrong and barely-right tries with how sure it was, so you know which hand to record more of.",
      story: "See where the model is unsure so I can retrain before going live.",
    },
    { n: 6, type: "backend", title: "Profile versions", text: "Each training makes a new version or updates one. The newest is used; an older one can be used again from Test results." },
    { n: 7, type: "micro", title: "Train, update or reuse", text: "When to start a new profile, update one, or check and reuse it on another day." },
    { n: 8, type: "backend", title: "New tries since this version", text: "They're tries it has never seen: check it on them first, then keep it or update it." },
  ],
  // 5 · Send to an app
  [
    {
      n: 1,
      type: "backend",
      title: "Commands stream out live",
      text: "To the demo game or your app. The demo game replays your own tries with these settings: not live, not a score.",
    },
    {
      n: 2,
      type: "micro",
      title: "The code follows your choices",
      text: "The preview, the strip and the code change at once.",
      story: "Link each brain command to an app action, like “left” moves the cursor left.",
    },
    {
      n: 3,
      type: "safety",
      title: "Only act when sure",
      text: "A confidence threshold, with the shield. Commands below it are dropped; the preview counts how many of your tries get through.",
      story: "Choose how sure the model must be before the app reacts.",
    },
    {
      n: 4,
      type: "micro",
      title: "Is it connected?",
      text: "“Send a test command” shows the exact message your app receives.",
      story: "Get a short code snippet to receive the commands in my own app.",
    },
    { n: 5, type: "backend", title: "A test key", text: "The snippet uses a test key that only works with simulated data." },
    {
      n: 6,
      type: "backend",
      title: "“I want this” is counted",
      text: "No personal data. ROS 2 opens a robot arm preview, “coming later”.",
      story: "Connect a VR or robot adapter to control other things.",
    },
    {
      n: 7,
      type: "micro",
      title: "Commands, not brain data",
      text: "The strip on top follows the mapping and the safety minimum below.",
    },
  ],
  // 6 · Test and improve
  [
    {
      n: 1,
      type: "safety",
      title: "Pause, from anywhere",
      text: "Space, Pause or the top bar. While paused, nothing is sent and the arrows are off.",
      story: "Pause or override the output at any moment so I stay in control.",
    },
    { n: 2, type: "safety", title: "Take over by hand", text: "The arrow keys move the dot; logged apart from brain commands." },
    {
      n: 3,
      type: "micro",
      title: "What the profile guessed",
      text: "This target's commands only: toward or away from the target, or ignored.",
      story: "Run a supervised test and watch my brain commands move the app.",
    },
    {
      n: 4,
      type: "micro",
      title: "A verdict next to chance",
      text: "8 or more of 10 works well, 5–7 sometimes, under 5 not yet, each with a next step, and what guessing would score at the same size. None if stopped early.",
    },
    {
      n: 5,
      type: "backend",
      title: "Every command logged",
      text: "Time, sureness and delay. The results come from this log.",
      story: "After the run, check each command against what I expected.",
    },
    {
      n: 6,
      type: "backend",
      title: "Saved together",
      text: "Data, profile version and settings as one test result. Reruns vary a little.",
      story: "Save the data, model and settings so I can repeat the run.",
    },
    {
      n: 7,
      type: "micro",
      title: "Who is thinking",
      text: "A simulated wearer and their live signal.",
    },
    { n: 8, type: "micro", title: "Always reachable", text: "Test results, the 7th item in the menu." },
    { n: 9, type: "micro", title: "After saving", text: "A summary of what was saved and with which settings, optional notes, and the next actions: test again, record more, compare." },
  ],
  // 7 · Test results (not a step)
  [
    { n: 1, type: "micro", title: "Every saved test", text: "A table you can sort by any column, newest first. Tick any tests to compare them." },
    { n: 2, type: "backend", title: "Profile versions stay", text: "Every version is kept. Once there are two or more, “Use this” makes an older one the one in use." },
    {
      n: 3,
      type: "micro",
      title: "Side by side",
      text: "Targets, commands toward the target, delays, the profile, the safety minimum and more. ✓ marks a clearly better value.",
      story: "Save the data, model and settings so I can repeat the run.",
    },
    { n: 4, type: "backend", title: "Export, coming later", text: "The button is disabled until it works. Planned: recordings, profile files, command logs, the raw signal over LSL, and AI assistants over MCP (data only, never live commands)." },
  ],
  // 8 · Example: hand rehab (not a step)
  [
    { n: 1, type: "micro", title: "The product reacts", text: "An abstract 3D robotic glove: when Silvia is sure enough, it closes the weak hand." },
    { n: 2, type: "micro", title: "What's happening now", text: "Rest, the cue, then what Silvia read and whether it sent the command." },
    { n: 3, type: "safety", title: "The therapist can stop it", text: "Pausing the glove stops every command, like Pause in the test." },
    { n: 4, type: "backend", title: "The same chain", text: "Headset → Silvia (profile and safety minimum) → one command → the glove's software, over the same connection as your app." },
  ],
];

const NotesContext = createContext<{ on: boolean; step: number }>({ on: false, step: 0 });
export const NotesProvider = NotesContext.Provider;
export const useNotes = () => useContext(NotesContext);

/** A numbered marker on the element it explains (the element must be `relative`). Only drawn with notes on. */
export function Marker({ n, step, className = "-left-3 -top-3" }: { n: number; step?: number; className?: string }) {
  const ctx = useContext(NotesContext);
  if (!ctx.on || (step !== undefined && step !== ctx.step)) return null;
  const note = NOTES[ctx.step]?.find((x) => x.n === n);
  if (!note) return null;
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute z-30 flex h-6 w-6 items-center justify-center rounded-full font-mono text-[13px] font-bold shadow-[0_0_0_3px_var(--color-carbon)] ${NOTE_STYLE[note.type].marker} ${className}`}
    >
      {n}
    </span>
  );
}

/** The panel beside the screen: every note for this step, in marker order. */
export function NotesPanel({ step, onClose }: { step: number; onClose?: () => void }) {
  const { tech } = useWords();
  const notes = NOTES[step] ?? [];
  return (
    <aside aria-label="Notes" className="flex w-[300px] shrink-0 flex-col border-l border-raised bg-void/40 2xl:w-[390px]" data-lenis-prevent>
      <div className="flex flex-col gap-1.5 border-b border-raised px-5 py-3">
        <span className="flex items-center justify-between gap-3">
          <span className="font-mono text-[14px] uppercase tracking-[0.12em] text-muted">Design notes</span>
          {onClose && (
            <button type="button" onClick={onClose} className="rounded-md px-1.5 text-[15px] text-muted hover:bg-raised hover:text-bone" aria-label="Close the design notes">
              Close ✕
            </button>
          )}
        </span>
        <span className="text-[16px] leading-[1.45] text-soft">What each numbered part of this screen does, for reviewers of the design.</span>
        <span className="text-[16px] font-semibold text-bone">{stepName(step, tech)}</span>
        <span className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-[13px] text-muted">
          {(Object.keys(NOTE_STYLE) as NoteType[]).map((t) => (
            <span key={t} className="flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full ${NOTE_STYLE[t].dot}`} /> {NOTE_STYLE[t].label}
            </span>
          ))}
        </span>
      </div>
      <ol className="notes-list flex flex-1 flex-col gap-2.5 overflow-y-auto px-5 py-3">
        {notes.map((note) => (
          <li key={note.n} className="flex gap-3">
            <span
              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[13px] font-bold ${NOTE_STYLE[note.type].marker}`}
            >
              {note.n}
            </span>
            <span className="flex flex-col gap-0.5">
              <span className="text-[16px] font-medium leading-[1.45] text-bone">
                {note.title} <span className="ml-1 font-mono text-[13px] font-normal uppercase tracking-[0.1em] text-dim">{NOTE_STYLE[note.type].label}</span>
              </span>
              <span className="text-[14px] leading-[1.45] text-soft">{note.text}</span>
              {note.story && <span className="text-[13px] italic leading-[1.45] text-muted">Story: “{note.story}”</span>}
            </span>
          </li>
        ))}
      </ol>
      <p className="border-t border-raised px-5 py-3 text-[13px] text-dim">
        Numbers match the markers on the screen. Shortcut: <kbd className="font-mono text-muted">N</kbd>.
      </p>
    </aside>
  );
}

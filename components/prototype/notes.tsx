"use client";

import { createContext, useContext } from "react";
import { STEPS } from "./model";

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
      text: "Creating a project saves it with its own ID. Devices, recordings, models and runs are kept under it.",
      story: "Create a project so my devices, data and runs stay together.",
    },
    {
      n: 2,
      type: "backend",
      title: "The template loads ready-made settings",
      text: "Sensors, signal cleaning and model type come from the template, so there's no pipeline to build.",
      story: "Start from a ready-made template so I don't have to build a pipeline.",
    },
    {
      n: 3,
      type: "micro",
      title: "Simulated by default",
      text: "The simulated headset is pre-selected and labelled “simulated” everywhere, so test data is never mistaken for real data.",
      story: "Try everything with a simulated headset before I have a real one.",
    },
    {
      n: 4,
      type: "micro",
      title: "Errors say what to do",
      text: "An empty name shows a plain message under the field and in the bottom bar. The button never fails silently.",
    },
    {
      n: 5,
      type: "micro",
      title: "Steps unlock in order",
      text: "The menu shows where you are, ticks finished steps and locks the ones that need an earlier step. The status bar always shows headset, signal, model and output.",
    },
  ],
  // 2 · Connect headset
  [
    {
      n: 1,
      type: "backend",
      title: "Finding headsets",
      text: "Silvia scans Bluetooth and USB and turns each brand's data into one common format: sensor names, sample rate and units.",
      story: "Pick my headset from a list and connect it.",
    },
    {
      n: 2,
      type: "micro",
      title: "Connection status",
      text: "Each headset shows Pairing → Checking sensors → Connected. If it fails, the row says what to do and offers the simulated headset.",
      story: "See if it's connected, and what to do if it isn't.",
    },
    {
      n: 3,
      type: "backend",
      title: "Contact checked every second",
      text: "Silvia measures each sensor's contact every second. Each sensor glows on the 3D head by its contact, and the bars give the number.",
      story: "See the live signal and each sensor's quality so I can fix a bad one.",
    },
    {
      n: 4,
      type: "micro",
      title: "A warning with one fix",
      text: "A loose sensor raises a warning with a single action, “I adjusted it”. The head turns to show where it is, and its line on the live signal turns noisy.",
      story: "Get a warning when the signal drops or gets noisy.",
    },
    {
      n: 5,
      type: "micro",
      title: "Next waits for a good signal",
      text: "The main button unlocks when every sensor is good. “Continue anyway” is there as a fallback.",
    },
  ],
  // 3 · Record data
  [
    {
      n: 1,
      type: "backend",
      title: "Code, consent and access",
      text: "Recordings are stored with the participant code only, never a name, and with the access you chose. Recording can't start without consent.",
      story: "Set the participant code, task and permissions before I start.",
    },
    {
      n: 2,
      type: "micro",
      title: "The same rhythm every trial",
      text: "Get ready → cue with a countdown → Rest. Silvia times every trial so they're all the same length.",
      story: "Follow cues like “imagine moving left” so each trial gets the right label.",
    },
    {
      n: 3,
      type: "backend",
      title: "Labels on the signal",
      text: "Each cue is saved as a marker on the signal, so every trial knows whether it was LEFT or RIGHT.",
    },
    {
      n: 4,
      type: "backend",
      title: "Noise detection",
      text: "Blinks and movement are detected per trial. Noisy trials are flagged and left out by default.",
      story: "See which trials are noisy so I can leave them out.",
    },
    { n: 5, type: "micro", title: "Add a trial back", text: "Each trial has a switch for training; the counts update at once." },
  ],
  // 4 · Train model
  [
    {
      n: 1,
      type: "backend",
      title: "A training job",
      text: "Training runs as a job on the server: queued → running → done. Part of the trials is kept aside to score it.",
      story: "See the training progress until the model is ready.",
    },
    { n: 2, type: "micro", title: "Progress in plain words", text: "Three named stages and the time left, instead of a spinner with no end." },
    {
      n: 3,
      type: "backend",
      title: "Tested on unseen trials",
      text: "Accuracy comes from 5-fold cross-validation: the model is scored on trials it didn't learn from.",
      story: "See how accurate and fast the model is so I know if it's ready.",
    },
    { n: 4, type: "micro", title: "A clear ready line", text: "Above 70% it says “Ready to use”; below, it suggests recording more trials." },
    {
      n: 5,
      type: "micro",
      title: "Where it's unsure",
      text: "Wrong and low-confidence trials are listed, so you know which command to record more of.",
      story: "See where the model is unsure so I can retrain before going live.",
    },
    { n: 6, type: "backend", title: "Model versions", text: "Each training makes a new version. New or changed trials mark the old one out of date." },
  ],
  // 5 · Send to an app
  [
    {
      n: 1,
      type: "backend",
      title: "Commands stream out live",
      text: "Commands go out over a live connection to the demo game, or to your own app through the SDK. The line shows where they go.",
    },
    {
      n: 2,
      type: "micro",
      title: "The code follows your choices",
      text: "Changing what a command does updates the preview and the code at once; the comment shows the safety gate in use.",
      story: "Link each brain command to an app action, like “left” moves the cursor left.",
    },
    {
      n: 3,
      type: "safety",
      title: "The confidence gate",
      text: "Silvia drops any command below the threshold before it's sent. The preview counts how many of your own recorded commands would get through.",
      story: "Choose how sure the model must be before the app reacts.",
    },
    {
      n: 4,
      type: "micro",
      title: "Is it connected?",
      text: "Your app's connection shows live, and “Send a test command” shows the exact message it receives, before any brain command is sent.",
      story: "Get a short code snippet to receive the commands in my own app.",
    },
    { n: 5, type: "backend", title: "A test key", text: "The snippet uses a test key that only works with simulated data." },
    {
      n: 6,
      type: "backend",
      title: "“I want this” is counted",
      text: "Integrations that aren't ready yet count requests, with no personal data. That shows which ones to build next.",
      story: "Connect a VR or robot adapter to control other things.",
    },
  ],
  // 6 · Test and improve
  [
    {
      n: 1,
      type: "safety",
      title: "Pause, from anywhere",
      text: "Space, the Pause button and the top bar all stop the output at once. While paused, the app gets nothing.",
      story: "Pause or override the output at any moment so I stay in control.",
    },
    { n: 2, type: "safety", title: "Take over by hand", text: "The arrow keys move the dot directly. These moves are logged apart from brain commands." },
    {
      n: 3,
      type: "micro",
      title: "What the model sent",
      text: "Each command appears with how sure it was and what happened: moved, ignored or the wrong way.",
      story: "Run a supervised test and watch my brain commands move the app.",
    },
    {
      n: 4,
      type: "backend",
      title: "Every command logged",
      text: "Each command is logged with its time, confidence and delay. The results and the delay come from this log.",
      story: "After the run, check each command against what I expected.",
    },
    {
      n: 5,
      type: "backend",
      title: "Saved together",
      text: "Saving stores the data, the model version and the settings as one run, so it can be repeated exactly.",
      story: "Save the data, model and settings so I can repeat the run.",
    },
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
      className={`pointer-events-none absolute z-30 flex h-6 w-6 items-center justify-center rounded-full font-mono text-[12px] font-bold shadow-[0_0_0_3px_var(--color-carbon)] ${NOTE_STYLE[note.type].marker} ${className}`}
    >
      {n}
    </span>
  );
}

/** The panel beside the screen: every note for this step, in marker order. */
export function NotesPanel({ step }: { step: number }) {
  const notes = NOTES[step] ?? [];
  return (
    <aside aria-label="Notes" className="flex w-[300px] shrink-0 flex-col border-l border-raised bg-void/40 2xl:w-[340px]" data-lenis-prevent>
      <div className="flex flex-col gap-1.5 border-b border-raised px-5 py-3">
        <span className="font-mono text-[11.5px] uppercase tracking-[0.12em] text-muted">
          Notes · step {step + 1}
        </span>
        <span className="text-[16px] font-semibold text-bone">{STEPS[step].name}</span>
        <span className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-[11px] text-muted">
          {(Object.keys(NOTE_STYLE) as NoteType[]).map((t) => (
            <span key={t} className="flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full ${NOTE_STYLE[t].dot}`} /> {NOTE_STYLE[t].label}
            </span>
          ))}
        </span>
      </div>
      <ol className="notes-list flex flex-1 flex-col gap-3 overflow-y-auto px-5 py-3.5">
        {notes.map((note) => (
          <li key={note.n} className="flex gap-3">
            <span
              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[12px] font-bold ${NOTE_STYLE[note.type].marker}`}
            >
              {note.n}
            </span>
            <span className="flex flex-col gap-0.5">
              <span className="text-[14px] font-medium leading-[19px] text-bone">
                {note.title} <span className="ml-1 font-mono text-[10px] font-normal uppercase tracking-[0.1em] text-dim">{NOTE_STYLE[note.type].label}</span>
              </span>
              <span className="text-[13px] leading-[18.5px] text-soft">{note.text}</span>
              {note.story && <span className="text-[12px] italic leading-[17px] text-muted">Story: “{note.story}”</span>}
            </span>
          </li>
        ))}
      </ol>
      <p className="border-t border-raised px-5 py-3 text-[12px] text-dim">
        Numbers match the markers on the screen. Press <kbd className="font-mono text-muted">N</kbd> to hide.
      </p>
    </aside>
  );
}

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
  micro: { label: "Interaction", dot: "bg-pulse", marker: "bg-pulse text-void" },
  backend: { label: "Behind the scenes", dot: "bg-glow", marker: "bg-glow text-void" },
  safety: { label: "Safety", dot: "bg-safety", marker: "bg-safety text-void" },
};

export const NOTES: Note[][] = [
  // 1 · Set up
  [
    {
      n: 1,
      type: "backend",
      title: "The project is saved",
      text: "Creating a project saves it. Everything you do next (headset, recordings, models, test results) is kept inside it.",
      story: "Create a project so my devices, data and runs stay together.",
    },
    {
      n: 2,
      type: "backend",
      title: "A ready-made setup",
      text: "The setup decides the sensors, how the signal is cleaned and what kind of model to train, so you don't have to build anything. You choose the headset in the next step.",
      story: "Start from a ready-made template so I don't have to build a pipeline.",
    },
    {
      n: 3,
      type: "micro",
      title: "Errors say what to do",
      text: "If the name is empty, a short message under the field and in the bottom bar says so. The button never fails without telling you why.",
    },
    {
      n: 4,
      type: "micro",
      title: "The side menu shows where you are",
      text: "Finished steps are ticked, the current one is highlighted, and steps you can't open yet are locked. Under each step you see what it produced, like “v1 · 88% accuracy”. A warning line means it needs your attention.",
    },
  ],
  // 2 · Connect headset
  [
    {
      n: 1,
      type: "micro",
      title: "One place to choose",
      text: "You choose the headset here and nowhere else. The simulated headset comes first and is recommended for this demo. Headsets coming later are greyed out.",
      story: "Pick my headset from a list and connect it.",
    },
    {
      n: 2,
      type: "micro",
      title: "Get it ready",
      text: "Short steps for the chosen headset, taken from its maker's guide.",
    },
    {
      n: 3,
      type: "backend",
      title: "Searching for up to 10 seconds",
      text: "Silvia looks for the headset over Bluetooth and USB. If it finds nothing, it says what to check and lets you search again.",
      story: "See if it's connected, and what to do if it isn't.",
    },
    {
      n: 4,
      type: "backend",
      title: "Contact checked every second",
      text: "Each sensor is listed by where it sits on the head, with a number that matches its dot on the drawing. The dot's colour shows how good the contact is.",
      story: "See the live signal and each sensor's quality so I can fix a bad one.",
    },
    {
      n: 5,
      type: "micro",
      title: "A warning with one fix",
      text: "When a sensor is loose, you see what you'd do in real life and what to click here to simulate the fix (“I adjusted it”). A low-battery warning appears here too.",
      story: "Get a warning when the signal drops or gets noisy.",
    },
    {
      n: 6,
      type: "micro",
      title: "Good or noisy at a glance",
      text: "Two small examples above the live signal show what good and noisy look like. “BLINK” marks a blink, not a bad sensor.",
    },
    {
      n: 7,
      type: "micro",
      title: "Next waits for a good signal",
      text: "You continue once the signal is good. “Continue anyway” is there as a fallback, and Record data keeps reminding you about the loose sensor.",
    },
    {
      n: 8,
      type: "micro",
      title: "How to fit it",
      text: "After connecting, fitting tips are folded under the headset: where it sits, the sensors and how to prepare. The numbered drawing shows where each sensor goes.",
    },
    {
      n: 9,
      type: "backend",
      title: "Ask for a headset",
      text: "If your headset isn't listed, ask for it: say how it connects and whether it streams over LSL. Requests are counted without personal data.",
    },
  ],
  // 3 · Record data
  [
    {
      n: 1,
      type: "backend",
      title: "Code, consent and access",
      text: "Recordings are saved under the wearer's code, never their name. A reminder asks you to get consent and document it as your study requires. Who can see the recording, and an optional consent reference, are under “More options”.",
      story: "Set the participant code, task and permissions before I start.",
    },
    {
      n: 2,
      type: "micro",
      title: "Practice first, then a steady rhythm",
      text: "If you want, the wearer does two practice trials that aren't saved, then “Ready? Recording starts”. Every trial follows the same rhythm: get ready, imagine, rest, each with a countdown. Space pauses.",
      story: "Follow cues like “imagine moving left” so each trial gets the right label.",
    },
    {
      n: 3,
      type: "micro",
      title: "Show to the wearer",
      text: "Shows the same cue full screen for the person wearing the headset. Esc brings you back to your view.",
    },
    {
      n: 4,
      type: "backend",
      title: "Labels on the signal",
      text: "Every cue is saved as a marker on the signal, so each trial knows whether it was LEFT or RIGHT.",
    },
    {
      n: 5,
      type: "backend",
      title: "Noise detection",
      text: "Silvia spots blinks and movements in each trial and sets those trials aside. Training needs at least 6 clean trials of each hand; if there are fewer, Silvia asks for more.",
      story: "See which trials are noisy so I can leave them out.",
    },
    { n: 6, type: "micro", title: "Add a trial back", text: "Each trial has a switch to use it for training or not. The counts update straight away." },
  ],
  // 4 · Train profile
  [
    {
      n: 1,
      type: "backend",
      title: "Training runs on the server",
      text: "Training is a job on the server: queued, running, then done. Some trials are held back to score the model.",
      story: "See the training progress until the model is ready.",
    },
    { n: 2, type: "micro", title: "Progress you can read", text: "Three named stages and the time left, instead of an endless spinner." },
    {
      n: 3,
      type: "backend",
      title: "Tested on unseen trials",
      text: "The accuracy comes from trials the model didn't learn from. It's shown with its likely range, next to what guessing would get.",
      story: "See how accurate and fast the model is so I know if it's ready.",
    },
    {
      n: 4,
      type: "micro",
      title: "A clear ready line",
      text: "The model is ready when it's right at least 7 times out of 10 and clearly better than guessing. From 20 trials, it's ready for everyday use.",
    },
    {
      n: 5,
      type: "micro",
      title: "Where it's unsure",
      text: "Each hand has its own score, so you know which hand to record more of. Technical details shows the trials it got wrong and how sure it was.",
      story: "See where the model is unsure so I can retrain before going live.",
    },
    { n: 6, type: "backend", title: "Model versions", text: "Each training creates a new version or updates one. The newest is used; you can switch back to an older one in Test results." },
    { n: 7, type: "micro", title: "Train, update or reuse", text: "Folded away: when to train a new model, update one, or check it and reuse it on another day." },
    { n: 8, type: "backend", title: "New trials since this version", text: "Trials recorded after this version are new to it. Check the model on them first, then keep it or update it." },
  ],
  // 5 · Send to an app
  [
    {
      n: 1,
      type: "backend",
      title: "Commands go out live",
      text: "Commands go to the demo game or to your app. The demo game replays your own trials with these settings; it isn't live and isn't a score.",
    },
    {
      n: 2,
      type: "micro",
      title: "The code follows your choices",
      text: "Change a setting and the replay and the code snippet update straight away.",
      story: "Link each brain command to an app action, like “left” moves the cursor left.",
    },
    {
      n: 3,
      type: "safety",
      title: "Only act when sure",
      text: "Silvia sends a command only when it's at least this sure (the shield). Anything below is dropped. The preview shows how many of your trials would get through.",
      story: "Choose how sure the model must be before the app reacts.",
    },
    {
      n: 4,
      type: "micro",
      title: "Is it connected?",
      text: "“Send a test command” shows the exact message your app receives.",
      story: "Get a short code snippet to receive the commands in my own app.",
    },
    { n: 5, type: "backend", title: "A test key", text: "The code snippet uses a test key that only works with simulated data." },
    {
      n: 6,
      type: "backend",
      title: "Coming later",
      text: "Outputs that aren't ready yet are dimmed and can't be chosen, like the headsets on Connect.",
      story: "Connect a VR or robot adapter to control other things.",
    },
    {
      n: 7,
      type: "micro",
      title: "Commands, not brain data",
      text: "The line under the title says it: apps get commands, never brain data. Technical details shows how a command travels, with two examples that follow your safety minimum.",
    },
  ],
  // 6 · Test and improve
  [
    {
      n: 1,
      type: "safety",
      title: "Pause from anywhere",
      text: "Press Space, the Pause button or Pause in the top bar; this is explained before the test starts. While paused, nothing is sent and the arrow keys are off.",
      story: "Pause or override the output at any moment so I stay in control.",
    },
    { n: 2, type: "safety", title: "Take over by hand", text: "The arrow keys move the dot yourself. Those moves are logged separately from brain commands." },
    {
      n: 3,
      type: "micro",
      title: "What the model guessed",
      text: "The commands for the current target only: toward it, away from it, or ignored.",
      story: "Run a supervised test and watch my brain commands move the app.",
    },
    {
      n: 4,
      type: "micro",
      title: "A verdict next to chance",
      text: "8 or more out of 10 works well, 5 to 7 works sometimes, under 5 not yet, each with a next step and shown next to what guessing would get. There's no verdict if you stop early.",
    },
    {
      n: 5,
      type: "backend",
      title: "Every command logged",
      text: "Each command is logged with its time, how sure Silvia was and the delay. The results are worked out from this log.",
      story: "After the run, check each command against what I expected.",
    },
    {
      n: 6,
      type: "backend",
      title: "Saved together",
      text: "The data, the model version and the settings are saved together as one test result. Running it again gives slightly different numbers.",
      story: "Save the data, model and settings so I can repeat the run.",
    },
    {
      n: 7,
      type: "micro",
      title: "Who is thinking",
      text: "A simulated wearer, with their live signal.",
    },
    { n: 8, type: "micro", title: "Always reachable", text: "Test results is always in the side menu." },
    { n: 9, type: "micro", title: "After saving", text: "A summary of what was saved and with which settings, optional notes, and what to do next: test again or compare at the bottom, record more or export beside." },
  ],
  // 7 · Test results (not a step)
  [
    { n: 1, type: "micro", title: "Every saved test", text: "Your saved tests, newest first (or sorted by targets reached or commands in the right direction), each with its result as a bar. Tick tests to compare them." },
    { n: 2, type: "backend", title: "Each test's model", text: "Each test names the model version it used; click it to open that version. Every version is listed under Models." },
    {
      n: 3,
      type: "micro",
      title: "Side by side",
      text: "The ticked tests compared: results and setup in two tabs of the same height. ✓ marks a clearly better value; “differs” marks a setting that changed.",
      story: "Save the data, model and settings so I can repeat the run.",
    },
    { n: 4, type: "backend", title: "Export", text: "Download the test results as a spreadsheet (CSV) or the whole project as one file (JSON). Both say they're simulated, in the file name and inside. Raw recordings come later, with real signals." },
  ],
  // 8 · Example: hand rehab (not a step)
  [
    { n: 1, type: "micro", title: "The product reacts", text: "A 3D robotic glove: when Silvia is sure enough, it closes the weak hand." },
    { n: 2, type: "micro", title: "What's happening now", text: "Rest, the cue, then what Silvia read and whether it sent the command." },
    { n: 3, type: "safety", title: "The therapist can stop it", text: "Pausing the glove stops every command, just like Pause in the test." },
    { n: 4, type: "backend", title: "The same chain", text: "Headset → Silvia (the model and the safety minimum) → one command → the glove's software, over the same connection as your app." },
  ],
  // 9 · How Silvia works (no numbered parts)
  [],
  // 10 · A model version (iteration 5)
  [
    { n: 1, type: "micro", title: "Results on their own", text: "How this version did on trials it didn't learn from, each hand, and what guessing would get. No comparison needed." },
    { n: 2, type: "backend", title: "Settings are kept", text: "Every version keeps the method and settings it was trained with, so you always know what changed between versions." },
    { n: 3, type: "micro", title: "Its live tests", text: "The saved tests that used this version. With none yet, test it live from here." },
    {
      n: 4,
      type: "backend",
      title: "Improve it",
      text: "Add data and retrain (record more, then train a new version from this one), or change the method, frequency band, spatial filters, regularisation or window, check the result, and save it as a new version. This version stays saved.",
    },
  ],
  // 11 · Models (iteration 5)
  [
    { n: 1, type: "backend", title: "Every version, in one list", text: "Each model version with the wearer it was trained on (a code, never a name), how it was trained, its accuracy and its best live test, like a model registry. Click a version to open it; “Use this” chooses the one Send and Test use." },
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
        <span className="text-[16px] leading-[1.45] text-soft">What each numbered part of this screen does, and why.</span>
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
              {/* iteration 5: the kind on its own line, under the title, so it never breaks across lines */}
              <span className="text-[16px] font-medium leading-[1.45] text-bone">{note.title}</span>
              <span className="font-mono text-[13px] uppercase tracking-[0.1em] text-dim">{NOTE_STYLE[note.type].label}</span>
              <span className="text-[14px] leading-[1.45] text-soft">{note.text}</span>
              {note.story && <span className="text-[13px] italic leading-[1.45] text-muted">User story: “{note.story}”</span>}
            </span>
          </li>
        ))}
      </ol>
      <p className="border-t border-raised px-5 py-3 text-[13px] text-dim">
        The numbers match the markers on the screen. Press <kbd className="font-mono text-muted">N</kbd> to show or hide these notes.
      </p>
    </aside>
  );
}

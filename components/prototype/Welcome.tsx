"use client";

import type { ReactNode } from "react";
import { ArrowIcon, Button, HeadsetIcon } from "./ui";

/**
 * Point 6 · HOW SILVIA WORKS (ITERATION_3_DECISIONS.md)
 * Opens every time, before Set up: the chain from a person to an app, the two roles
 * (operator and wearer), what is simulated, and how long it takes.
 */

const CHAIN: { icon: ReactNode; title: string; text: string }[] = [
  { icon: <HeadsetIcon className="h-7 w-7" />, title: "A person wears a headset", text: "It reads the brain's electrical signals through sensors on the head." },
  { icon: <BrainIcon />, title: "Silvia learns their signals", text: "Imagining a hand squeeze changes these signals a little. Silvia records a few tries and learns this person's pattern: their profile." },
  { icon: <AppIcon />, title: "An app, game or robot reacts", text: "Silvia sends it a command, like LEFT. Never the brain data itself." },
];

export function Welcome({ onStart }: { onStart: () => void }) {
  return (
    <div className="proto-in mx-auto flex min-h-full max-w-[1040px] flex-col justify-center gap-9 px-10 py-10 short:gap-7 short:py-7">
      <header className="flex flex-col gap-2">
        <span className="font-mono text-[12px] uppercase tracking-[0.12em] text-pulse">Before you start</span>
        <h1 className="text-[34px] font-semibold leading-[1.1] tracking-[-0.02em] text-bone">How Silvia works</h1>
      </header>

      <ol className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-stretch gap-3" aria-label="From a person to an app">
        {CHAIN.map((c, i) => (
          <li key={c.title} className="contents">
            <div className="flex flex-col gap-3 rounded-xl border border-raised bg-surface/50 p-5">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-neural/40 bg-neural/10 text-pulse">{c.icon}</span>
              <span className="text-[17px] font-semibold leading-[23px] text-bone">{c.title}</span>
              <span className="text-[14px] leading-[21px] text-muted">{c.text}</span>
            </div>
            {i < CHAIN.length - 1 && (
              <span className="flex items-center text-dim" aria-hidden="true">
                <ArrowIcon className="h-5 w-5" />
              </span>
            )}
          </li>
        ))}
      </ol>

      <section aria-labelledby="roles" className="flex flex-col gap-3">
        <h2 id="roles" className="text-[15px] font-medium text-bone">
          Two people take part
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <Role name="Operator" who="You, at this screen." text="You run Silvia: connect the headset, record, train, and test." />
          <Role name="Wearer" who="The person wearing the headset." text="They follow cues on the screen and imagine moving a hand." />
        </div>
      </section>

      <div className="flex items-center gap-6 rounded-xl border border-neural/40 bg-neural/[0.07] px-5 py-4">
        <p className="flex-1 text-[15px] leading-[23px] text-bone">
          No hardware needed: a simulated headset and a pretend wearer.
          <span className="block text-[14px] text-muted">
            You play the operator. It takes about 5 minutes. The bar at the top of every screen follows the same chain: Headset → Signal → Profile → Output.
          </span>
        </p>
        <Button onClick={onStart} autoFocus>
          Start <ArrowIcon />
        </Button>
      </div>
    </div>
  );
}

function Role({ name, who, text }: { name: string; who: string; text: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-raised p-5">
      <span className="font-mono text-[12px] uppercase tracking-[0.12em] text-pulse">{name}</span>
      <span className="text-[15.5px] font-medium text-bone">{who}</span>
      <span className="text-[14px] leading-[21px] text-muted">{text}</span>
    </div>
  );
}

function BrainIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7" aria-hidden="true">
      <path d="M9 4.5a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 4.8A3 3 0 0 0 9 20a2.5 2.5 0 0 0 3-1V6a2.5 2.5 0 0 0-3-1.5z" />
      <path d="M15 4.5a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 4.8A3 3 0 0 1 15 20a2.5 2.5 0 0 1-3-1" />
      <path d="M12 9h2.5M12 14h3" />
    </svg>
  );
}

function AppIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7" aria-hidden="true">
      <rect x="3" y="4.5" width="18" height="13" rx="2" />
      <path d="M8 21h8M12 17.5V21" />
      <circle cx="12" cy="11" r="2" />
      <path d="M6.5 11h2.5M15 11h2.5" />
    </svg>
  );
}

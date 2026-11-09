"use client";

import { useLenis } from "lenis/react";
import { Fragment, useLayoutEffect, type ReactNode } from "react";
import { anchorScrollTarget, useMode } from "@/lib/mode";
import { store } from "@/lib/store";
import { QrProvider, type Qr } from "@/lib/qr";
import { Hero } from "@/components/sections/Hero";
import { Manifesto } from "@/components/sections/Manifesto";
import { Signal } from "@/components/sections/Signal";
import { Problem } from "@/components/sections/Problem";
import { Protocol } from "@/components/sections/Protocol";
import { Amplifiers } from "@/components/sections/Amplifiers";
import { Compatibility } from "@/components/sections/Compatibility";
import { Developers } from "@/components/sections/Developers";
import { UseCases } from "@/components/sections/UseCases";
import { Marquee } from "@/components/sections/Marquee";
import { Principles } from "@/components/sections/Principles";
import { Questions } from "@/components/sections/Questions";
import { OpenChannel } from "@/components/sections/OpenChannel";
import { Footer } from "@/components/sections/Footer";
import { Rule } from "@/components/ui/primitives";

const BLOCKS: Record<string, ReactNode> = {
  hero: <Hero />,
  manifesto: <Manifesto />,
  signal: <Signal />,
  problem: <Problem />,
  protocol: <Protocol />,
  amplifiers: <Amplifiers />,
  compatibility: <Compatibility />,
  developers: <Developers />,
  usecases: <UseCases />,
  marquee: <Marquee />,
  principles: <Principles />,
  questions: <Questions />,
  openchannel: <OpenChannel />,
  footer: <Footer />,
};

/** Page order; `|` is a hairline rule between two blocks. */
const ORDER = {
  /** PLAIN and TECHNICAL: the full landing page (SILVIA_LANDING.md §5). */
  base: "hero | manifesto | signal | problem | protocol | amplifiers compatibility | developers | usecases marquee principles | questions | openchannel footer",
  /** PITCH, 3 minutes, the same story as the A3 poster: what it is → the problem → the solution → what it looks like → who it's for. */
  pitch: "hero | problem | manifesto | protocol | usecases footer",
};

function render(order: string, variant: string) {
  const out: ReactNode[] = [];
  let prev = "";
  for (const token of order.split(" ")) {
    if (token === "|") out.push(<Rule key={`${variant}-rule-after-${prev}`} />);
    else {
      out.push(<Fragment key={`${variant}-${token}`}>{BLOCKS[token]}</Fragment>);
      prev = token;
    }
  }
  return out;
}

/**
 * The page in the order the current mode tells it. Entering or leaving PITCH
 * mounts every block fresh, so PITCH starts fully revealed (it is made to be
 * printed: no scroll reveals, nothing waiting for a hover). The section that
 * was on screen stays on screen.
 */
export function Story({ qr }: { qr: Qr }) {
  const pitch = useMode().mode === "pitch";
  const lenis = useLenis();

  // PITCH is the calm version: the particle layer keeps shapes to their own stages
  useLayoutEffect(() => {
    store.set({ quiet: pitch });
  }, [pitch]);

  useLayoutEffect(() => {
    const y = anchorScrollTarget();
    if (y === null) return;
    if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
    else window.scrollTo(0, y);
  }, [pitch, lenis]);

  return <QrProvider value={qr}>{pitch ? render(ORDER.pitch, "pitch") : render(ORDER.base, "base")}</QrProvider>;
}

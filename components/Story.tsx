"use client";

import { Fragment, type ReactNode } from "react";
import { QrProvider, type Qr } from "@/lib/qr";
import { Hero } from "@/components/sections/Hero";
import { Signal } from "@/components/sections/Signal";
import { Problem } from "@/components/sections/Problem";
import { Protocol } from "@/components/sections/Protocol";
import { Built } from "@/components/sections/Built";
import { UseCases } from "@/components/sections/UseCases";
import { Principles } from "@/components/sections/Principles";
import { Questions } from "@/components/sections/Questions";
import { OpenChannel } from "@/components/sections/OpenChannel";
import { Footer } from "@/components/sections/Footer";
import { Rule } from "@/components/ui/primitives";

const BLOCKS: Record<string, ReactNode> = {
  hero: <Hero />,
  signal: <Signal />,
  problem: <Problem />,
  protocol: <Protocol />,
  built: <Built />,
  usecases: <UseCases />,
  principles: <Principles />,
  questions: <Questions />,
  openchannel: <OpenChannel />,
  footer: <Footer />,
};

/**
 * Page order; `|` is a hairline rule between two blocks (SILVIA_LANDING.md §5).
 * Iteration 3 made it shorter: what it is, how a headset works, the problem, the product
 * (one example, step by step), who it's for, developers, principles, questions, early access.
 */
// iteration 5: section 05 is "How it's built" (short in Plain; architecture, signal, models and API in Technical)
const ORDER = "hero | signal | problem | protocol | usecases | built | principles | questions | openchannel footer";

function render(order: string) {
  const out: ReactNode[] = [];
  let prev = "";
  for (const token of order.split(" ")) {
    if (token === "|") out.push(<Rule key={`rule-after-${prev}`} />);
    else {
      out.push(<Fragment key={token}>{BLOCKS[token]}</Fragment>);
      prev = token;
    }
  }
  return out;
}

/** The landing page, in order. Plain and Technical share it; only the words change. */
export function Story({ qr }: { qr: Qr }) {
  return <QrProvider value={qr}>{render(ORDER)}</QrProvider>;
}

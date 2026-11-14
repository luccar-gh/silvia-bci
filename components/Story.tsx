"use client";

import { Fragment, type ReactNode } from "react";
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

/** Page order; `|` is a hairline rule between two blocks (SILVIA_LANDING.md §5). */
const ORDER =
  "hero | manifesto | signal | problem | protocol | amplifiers compatibility | developers | usecases marquee principles | questions | openchannel footer";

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

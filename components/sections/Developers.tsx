"use client";

import { useReduced } from "@/lib/motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { developers } from "@/content/copy";
import { Frame, Section } from "@/components/ui/Section";
import { LineReveal } from "@/components/ui/LineReveal";
import { SectionCode } from "@/components/ui/primitives";
import { Swap } from "@/components/ui/Swap";

/** the snippets connect an app (they receive commands); training happens in Silvia's app */
type Tab = "javascript" | "python" | "message";
const TABS: { key: Tab; label: string }[] = [
  { key: "javascript", label: "JavaScript" },
  { key: "python", label: "Python" },
  { key: "message", label: "What Silvia sends" },
];

/** Tiny highlighter using only palette colors (§9.8). Works on partial text while typing. */
function highlight(code: string, lang: Tab): ReactNode[] {
  const out: ReactNode[] = [];
  const kw = lang === "python" ? /^(import|from|as|for|in|if|elif|def|return)\b/ : /^(import|from|const|new|if|await|async|export)\b/;
  let i = 0;
  let k = 0;
  while (i < code.length) {
    const rest = code.slice(i);
    let m: RegExpMatchArray | null;
    if ((m = rest.match(lang === "javascript" ? /^\/\/[^\n]*/ : /^#[^\n]*/))) {
      out.push(<span key={k++} className="italic text-muted">{m[0]}</span>);
    } else if ((m = rest.match(/^"[^"\n]*"?/))) {
      out.push(<span key={k++} className="text-glow">{m[0]}</span>);
    } else if (lang !== "message" && (m = rest.match(kw))) {
      out.push(<span key={k++} className="text-pulse">{m[0]}</span>);
    } else if ((m = rest.match(/^[A-Za-z_][\w]*(?=\()/))) {
      out.push(<span key={k++} className="text-bone">{m[0]}</span>);
    } else if ((m = rest.match(/^\d+(\.\d+)?/))) {
      out.push(<span key={k++} className="text-glow">{m[0]}</span>);
    } else {
      m = rest.match(/^[\s\S]/)!;
      out.push(m[0]);
    }
    i += m[0].length;
  }
  return out;
}

function CodeWindow() {
  const [tab, setTab] = useState<Tab>("javascript");
  // LP-09 / audit: the sample is there from the first paint (also without JavaScript and in print)
  const [typed, setTyped] = useState(() => developers.code_samples.javascript.length);
  const [started, setStarted] = useState(true);
  const [copied, setCopied] = useState(false);
  const [lines, setLines] = useState(0);
  const [inView, setInView] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const code = developers.code_samples[tab];
  const done = typed >= code.length;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        setInView(e.isIntersecting);
        if (e.isIntersecting) setStarted(true);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // LP-09 (iteration 4): the code is readable at once, never typed out letter by letter
  useEffect(() => {
    if (!started || done) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- show the whole sample as soon as it's in view
    setTyped(code.length);
  }, [started, done, code]);

  // the sample output keeps arriving, except with reduced motion (G-08)
  const reduced = useReduced();
  useEffect(() => {
    if (!done || !inView || reduced) return;
    const id = window.setInterval(() => setLines((l) => l + 1), 1300);
    return () => window.clearInterval(id);
  }, [done, inView, reduced]);

  const select = (key: Tab) => {
    setTab(key);
    setTyped(developers.code_samples[key].length);
  };
  const onTabKey = (e: React.KeyboardEvent) => {
    const i = TABS.findIndex((t) => t.key === tab);
    const next = e.key === "ArrowRight" ? (i + 1) % TABS.length : e.key === "ArrowLeft" ? (i + TABS.length - 1) % TABS.length : -1;
    if (next < 0) return;
    e.preventDefault();
    select(TABS[next].key);
    document.getElementById(`code-tab-${TABS[next].key}`)?.focus();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {}
  };

  const out = developers.output;
  // with reduced motion the output doesn't keep arriving: show a full panel, still
  const rows = reduced ? 6 : lines;
  const visible = Array.from({ length: Math.min(rows, 6) }, (_, i) => out[(rows - Math.min(rows, 6) + i) % out.length]);

  return (
    <div ref={ref} className="overflow-hidden rounded-lg border border-raised bg-surface print:shadow-none">
      <div className="flex h-11 items-center justify-between border-b border-raised pl-2 pr-3">
        <div role="tablist" aria-label="Code samples" className="flex h-full" onKeyDown={onTabKey}>
          {TABS.map((t) => (
            <button
              key={t.key}
              role="tab"
              type="button"
              id={`code-tab-${t.key}`}
              aria-selected={tab === t.key}
              aria-controls="code-panel"
              tabIndex={tab === t.key ? 0 : -1}
              data-cursor="open"
              onClick={() => select(t.key)}
              className={`relative px-3 font-mono text-[13px] ${tab === t.key ? "text-bone" : "text-muted hover:text-soft"}`}
            >
              {t.label}
              {tab === t.key && <span className="absolute inset-x-3 bottom-0 h-px bg-pulse" />}
            </button>
          ))}
        </div>
        <button
          type="button"
          data-cursor="copy"
          onClick={copy}
          className="rounded-md border border-raised px-2.5 py-1 font-mono text-[13px] uppercase tracking-[0.1em] text-muted hover:text-bone"
        >
          {copied ? "Copied ✓" : "Copy"}
        </button>
      </div>
      <pre
        id="code-panel"
        role="tabpanel"
        aria-labelledby={`code-tab-${tab}`}
        tabIndex={0}
        data-cursor="copy"
        onClick={copy}
        className="min-h-[190px] overflow-x-auto p-5 font-mono text-[13.5px] leading-[22px] text-soft md:text-[14.5px]">
        <code>
          {highlight(code.slice(0, started ? typed : 0), tab)}
        </code>
      </pre>
      <div className="border-t border-raised bg-void/50 px-5 py-3.5">
        <div className="mb-2 flex items-center justify-between">
          <span className="font-mono text-[13px] uppercase tracking-[0.12em] text-muted">Silvia sends → your app does</span>
          <span className="font-mono text-[13px] uppercase tracking-[0.12em] text-muted">Simulated</span>
        </div>
        <div className="flex h-[132px] flex-col justify-end font-mono text-[13px] leading-[22px]" aria-hidden="true">
          {visible.map(([cls, conf, act], i) => {
            const s = 11 + i + lines;
            return (
              <span key={`${lines}-${i}`} className="whitespace-nowrap text-muted">
                14:02:{String(s % 60).padStart(2, "0")}.{String((s * 137) % 1000).padStart(3, "0")}{"  "}
                <span className={cls === "REST" ? "text-muted" : "text-bone"}>{cls.padEnd(5)}</span>
                {"  "}conf {conf}{"  "}
                <span className="text-pulse">→ {act}</span>
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** [ 07 ] DEVELOPERS */
export function Developers() {
  return (
    <Section id="developers" chapter="developers" className="py-16 md:py-28">
      <Frame className="gap-y-8 md:gap-y-12">
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <SectionCode code={developers.code} />
        </div>
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <LineReveal id="developers-title" lines={["Connect your", "app in a", "few lines."]} />
        </div>
        <div className="col-span-4 flex flex-col gap-10 md:col-span-8 lg:col-span-4">
          <Swap v={developers.lead} as="p" className="text-[17px] leading-[28px] text-soft md:text-[19px] md:leading-[30px]" />
          <dl className="border-t border-rule">
            {developers.features.map((f) => (
              <div key={f.key} className="grid grid-cols-[120px_1fr] gap-4 border-b border-rule py-3">
                <dt className="mono-label text-muted">{f.key}</dt>
                <dd className="text-[15px] text-bone">{f.value}</dd>
              </div>
            ))}
          </dl>
          <p className="mono-label text-muted">{developers.note}</p>
        </div>
        <div className="col-span-4 md:col-span-8 lg:col-span-8">
          <CodeWindow />
        </div>
      </Frame>
    </Section>
  );
}

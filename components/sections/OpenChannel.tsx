"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { openChannel } from "@/content/copy";
import { track } from "@/lib/analytics";
import { pulses } from "@/lib/store";
import { Frame, Section } from "@/components/ui/Section";
import { SectionCode } from "@/components/ui/primitives";
import { Swap } from "@/components/ui/Swap";
import { Title } from "@/components/ui/Title";

type Status = "idle" | "loading" | "success" | "invalid" | "error";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** [ 11 ] OPEN CHANNEL: early access as a terminal. Every keystroke fires a neural pulse. */
export function OpenChannel() {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("");
  const [idea, setIdea] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const lastKey = useRef(0);
  const ids = useId();

  const keystroke = () => {
    const now = performance.now();
    if (now - lastKey.current > 80) {
      pulses.fire(1);
      lastKey.current = now;
    }
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (!EMAIL.test(email.trim())) {
      setStatus("invalid");
      return;
    }
    setStatus("loading");
    try {
      const res = await fetch("/api/early-access", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: email.trim(), role, idea, company: form.get("company") ?? "" }),
      });
      if (res.status === 422) {
        setStatus("invalid");
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      setStatus("success");
      pulses.fire(3);
      track("early_access_submit", { role: role || "unspecified" });
    } catch {
      setStatus("error");
    }
  };

  const line =
    status === "loading"
      ? openChannel.states.loading
      : status === "success"
        ? openChannel.states.success
        : status === "invalid"
          ? openChannel.states.invalid
          : status === "error"
            ? openChannel.states.error
            : "";

  return (
    <Section id="open-channel" chapter="cta" className="py-20 md:py-48">
      <Frame className="gap-y-10 md:gap-y-14">
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <SectionCode code={openChannel.code} />
        </div>
        <div className="col-span-4 flex flex-col gap-8 md:col-span-8 lg:col-span-6">
          <Title id="open-channel-title" dimLast={false} lines={openChannel.title} />
          <Swap v={openChannel.lead} as="p" className="max-w-[44ch] text-[17px] leading-[28px] text-soft md:text-[19px] md:leading-[30px]" />
        </div>

        <form
          onSubmit={submit}
          noValidate
          data-anchor="terminal"
          className="col-span-4 self-end overflow-hidden rounded-lg border border-raised bg-surface/75 backdrop-blur-md md:col-span-8 lg:col-span-6"
        >
          <div className="flex h-10 items-center justify-between border-b border-raised px-4 font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
            <span>Silvia/shell · v0.1</span>
            <span>Session 0x5F1A</span>
          </div>
          <div className="flex flex-col gap-5 p-5 font-mono text-[13px] md:p-6">
            <p className="text-bone">
              <span className="text-dim">$</span> silvia request-access
            </p>

            <label htmlFor={`${ids}-email`} className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="text-pulse">&gt; email:</span>
              <input
                id={`${ids}-email`}
                type="email"
                name="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (status === "invalid" || status === "error") setStatus("idle");
                }}
                onKeyDown={keystroke}
                aria-invalid={status === "invalid"}
                aria-describedby={`${ids}-status`}
                placeholder="you@lab.org"
                className="min-w-0 flex-1 border-b border-raised bg-transparent py-1 text-bone caret-pulse outline-none placeholder:text-muted/70 focus:border-pulse"
              />
            </label>

            <fieldset className="flex flex-col gap-3">
              <legend className="mb-3 text-pulse">&gt; i am a:</legend>
              <div className="flex flex-wrap gap-2">
                {openChannel.roles.map((r) => (
                  <label
                    key={r}
                    data-cursor="open"
                    className={`cursor-pointer border px-2.5 py-1.5 text-[11px] uppercase tracking-[0.1em] transition-none has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-pulse ${
                      role === r ? "border-neural bg-neural text-white" : "border-raised text-muted hover:border-bone hover:text-bone"
                    }`}
                  >
                    <input
                      type="radio"
                      name="role"
                      value={r}
                      checked={role === r}
                      onChange={() => {
                        setRole(r);
                        pulses.fire(1);
                      }}
                      className="sr-only"
                    />
                    [ {r} ]
                  </label>
                ))}
              </div>
            </fieldset>

            <label htmlFor={`${ids}-idea`} className="flex flex-col gap-2">
              <span className="text-pulse">
                &gt; what would you build? <span className="text-muted">(optional)</span>
              </span>
              <textarea
                id={`${ids}-idea`}
                name="idea"
                rows={2}
                maxLength={500}
                value={idea}
                onChange={(e) => setIdea(e.target.value)}
                onKeyDown={keystroke}
                placeholder="a VR exercise that responds to imagined movement…"
                className="resize-none border-b border-raised bg-transparent py-1 text-bone caret-pulse outline-none placeholder:text-muted/70 focus:border-pulse"
              />
            </label>

            {/* honeypot */}
            <input type="text" name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <button
                type="submit"
                data-cursor="open"
                disabled={status === "loading" || status === "success"}
                className="group inline-flex h-12 items-center gap-3 bg-neural px-6 text-[12px] font-medium uppercase tracking-[0.12em] text-white hover:bg-bone hover:text-void disabled:opacity-60"
              >
                <span aria-hidden="true" className="text-white/70 group-hover:text-void/60">$</span> [ Enter ↵ ]
                <span className="sr-only">: request early access</span>
              </button>
              <span className="text-[12px] text-muted">{openChannel.small}</span>
            </div>

            <p
              id={`${ids}-status`}
              role="status"
              aria-live="polite"
              className={`min-h-5 ${status === "success" ? "text-pulse" : status === "loading" ? "text-muted" : "text-bone"}`}
            >
              {line}
            </p>
          </div>
        </form>
      </Frame>
    </Section>
  );
}

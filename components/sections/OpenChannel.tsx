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

/** 08 · EARLY ACCESS: a plain sign-up form (iteration 4, LP-07). */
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
        body: JSON.stringify({ email: email.trim(), role, idea, company: form.get("hp_extra") ?? "" }),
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

  const F = openChannel.fields;
  const field = "h-12 w-full rounded-lg border border-divider bg-surface px-3.5 text-[16px] text-bone outline-none transition-colors placeholder:text-dim focus:border-pulse";

  return (
    <Section id="open-channel" chapter="cta" className="py-16 md:py-28">
      <Frame className="gap-y-8 md:gap-y-12">
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <SectionCode code={openChannel.code} />
        </div>
        <div className="col-span-4 flex flex-col gap-8 md:col-span-8 lg:col-span-6">
          <Title id="open-channel-title" dimLast={false} lines={openChannel.title} />
          <Swap v={openChannel.lead} as="p" className="max-w-[44ch] text-[17px] leading-[28px] text-soft md:text-[19px] md:leading-[30px]" />
        </div>

        {/* LP-07 (iteration 4): an ordinary form with labelled fields and one clear button, not a terminal */}
        <form
          onSubmit={submit}
          noValidate
          aria-labelledby="open-channel-title"
          // iteration 4: the particle brain sits behind the form again (components/cortex/engine.ts, chapter "cta"),
          // seen through a see-through, blurred card as in iteration 3
          data-anchor="terminal"
          className="col-span-4 flex flex-col gap-6 self-end rounded-lg border border-raised bg-surface/75 p-5 backdrop-blur-md md:col-span-8 md:p-7 lg:col-span-6"
        >
          <div className="flex flex-col gap-2">
            <label htmlFor={`${ids}-email`} className="text-[16px] font-medium text-bone">
              {F.email}
            </label>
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
              aria-invalid={status === "invalid" || undefined}
              aria-describedby={`${ids}-email-hint ${ids}-status`}
              placeholder="you@lab.org"
              className={`${field} ${status === "invalid" ? "border-bad" : ""}`}
            />
            <span id={`${ids}-email-hint`} className="text-[15px] text-muted">
              {F.emailHint}
            </span>
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-[16px] font-medium text-bone">
              {F.role} <span className="font-normal text-muted">· {F.optional}</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {openChannel.roles.map((r) => (
                <label
                  key={r}
                  data-cursor="open"
                  className={`cursor-pointer rounded-lg border px-3 py-2 text-[15px] transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-pulse ${
                    role === r ? "border-neural bg-neural text-white" : "border-divider text-soft hover:border-bone hover:text-bone"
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
                  {r}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="flex flex-col gap-2">
            <label htmlFor={`${ids}-idea`} className="text-[16px] font-medium text-bone">
              {F.idea} <span className="font-normal text-muted">· {F.optional}</span>
            </label>
            <textarea
              id={`${ids}-idea`}
              name="idea"
              rows={3}
              maxLength={500}
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              onKeyDown={keystroke}
              placeholder={F.ideaPlaceholder}
              className={`${field} h-auto resize-none py-3 leading-[24px]`}
            />
          </div>

          {/* honeypot */}
          {/* a field no person fills: a name that browser autofill doesn't recognise */}
          <input type="text" name="hp_extra" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />

          <div className="flex flex-col items-start gap-3">
            <button
              type="submit"
              data-cursor="open"
              disabled={status === "loading" || status === "success"}
              className="inline-flex h-12 items-center rounded-lg bg-neural px-6 text-[16px] font-medium text-white transition-colors hover:bg-deep disabled:opacity-60"
            >
              {status === "loading" ? openChannel.states.loading : F.submit}
            </button>
            <p
              id={`${ids}-status`}
              role="status"
              aria-live="polite"
              className={`min-h-6 text-[15px] ${status === "success" ? "text-pulse" : status === "invalid" || status === "error" ? "text-bad" : "text-muted"}`}
            >
              {status === "loading" ? "" : line}
            </p>
          </div>
        </form>
      </Frame>
    </Section>
  );
}

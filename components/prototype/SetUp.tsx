"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { Project } from "./model";
import { ArrowIcon, Badge, Button, CheckIcon, HeadsetIcon, RequiredTag, RoleLine, StepFooter, StepHeader, requiredLook } from "./ui";
import { Marker } from "./notes";
import { Hint, useWords } from "./words";

/**
 * Step 1 · SET UP (story map v2)
 * - Create a project so my devices, data and runs stay together.
 * - Start from a ready-made setup so I don't have to build a pipeline.
 * Iteration 4: the "How Silvia works" screen is folded in here (SET-01), so the first screen
 * already has the first real action; the name field starts empty with a placeholder (NAV-09);
 * Create stays disabled until the project has a name, with the reason next to the field (NAV-08).
 */

const TEMPLATES = [
  {
    id: "hands",
    name: "Left or right hand",
    text: "The wearer imagines squeezing their left or right hand to move something left or right.",
    tech: "Motor imagery, left vs right hand. 2 classes.",
    meta: "2 commands · about 10 minutes",
    ready: true,
  },
  { id: "yesno", name: "Yes or no", text: "The wearer focuses or relaxes to answer yes or no.", tech: "Focus vs relax. 2 classes.", meta: "2 commands", ready: false },
  { id: "blank", name: "Start from scratch", text: "Choose every step and setting yourself.", tech: "Your own paradigm, preprocessing and classifier.", meta: "For advanced users", ready: false },
] as const;

/** A selectable card: a real radio input, so keyboard and screen readers work as usual. */
function Choice({
  name,
  checked,
  disabled = false,
  onChange,
  children,
}: {
  name: string;
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
  children: ReactNode;
}) {
  return (
    <label
      aria-disabled={disabled || undefined}
      className={`relative flex h-full flex-col gap-2 rounded-xl border p-5 transition-colors short:gap-1.5 short:p-4 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-pulse ${
        disabled
          ? "cursor-not-allowed border-dashed border-raised bg-transparent opacity-60"
          : checked
            ? "cursor-pointer border-neural bg-neural/[0.08]"
            : "cursor-pointer border-raised bg-surface/50 hover:border-divider"
      }`}
    >
      <input type="radio" name={name} checked={checked} disabled={disabled} onChange={onChange} className="sr-only" />
      {!disabled && (
        <span
          aria-hidden="true"
          className={`absolute right-4 top-4 flex h-5 w-5 items-center justify-center rounded-full border ${
            checked ? "border-neural bg-neural text-white" : "border-divider"
          }`}
        >
          {checked && <CheckIcon className="h-3 w-3" />}
        </span>
      )}
      {children}
    </label>
  );
}

export function SetUp({
  project,
  onCreate,
  onSystem,
}: {
  project: Project | null;
  onCreate: (p: Project) => void;
  /** iteration 5: How Silvia works, the system on one screen */
  onSystem?: () => void;
}) {
  const W = useWords();
  const [name, setName] = useState(project?.name ?? "");
  const [touched, setTouched] = useState(false);
  const [creating, setCreating] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const error = name.trim() ? "" : "Give your project a name to continue.";
  const showError = touched && !!error;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (error) return;
    setCreating(true);
    // the project is saved and the template loads its ready-made settings
    timer.current = window.setTimeout(() => onCreate({ name: name.trim(), template: "hands" }), 700);
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col gap-7 short:gap-5">
        <StepHeader
          n={1}
          title={project ? "Your project" : "Set up your project"}
          lead={W.w(
            "A project keeps one study's recordings, models and test results together.",
            "A project groups one study's sessions, models and runs.",
          )}
        />

        {/* SET-01 / G-09: who is who, and how it works, in one strip instead of a screen of its own */}
        <div className="flex flex-col gap-3 rounded-xl border border-neural/40 bg-neural/[0.06] px-5 py-4">
          <RoleLine />
          <Hint as="p" className="flex items-start gap-2 text-[16px] leading-[1.5] text-soft">
            <HeadsetIcon className="mt-0.5 h-4 w-4 shrink-0 text-pulse" />
            <span>
              How it works: a person wears a headset; Silvia learns how their brain signal changes when they imagine squeezing a hand; then it sends LEFT or
              RIGHT to an app. No hardware needed here.
            </span>
          </Hint>
          {onSystem && (
            <button type="button" onClick={onSystem} className="inline-flex w-fit items-center gap-1.5 text-[15px] text-pulse hover:underline">
              {W.w("See how Silvia works, part by part", "Architecture and plugins")} <span aria-hidden="true">→</span>
            </button>
          )}
        </div>

        <section className="relative flex flex-col gap-2" aria-labelledby="f-name">
          <Marker n={3} className="-left-8 top-0" />
          <label id="f-name" htmlFor="project-name" className="text-[16px] font-medium text-bone">
            Project name <RequiredTag empty={!!error && !touched} />
          </label>
          {/* iteration 5: the field is as wide as a setup card below it (the same three columns), so they line up */}
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-3">
            <input
              id="project-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => setTouched(true)}
              aria-invalid={showError || undefined}
              aria-required="true"
              aria-describedby="project-name-help"
              autoComplete="off"
              // iteration 5: amber while empty, like every field that has to be filled in to continue
              className={`h-12 w-full min-w-0 rounded-lg border px-3.5 text-[15px] text-bone outline-none transition-colors placeholder:text-dim focus:border-pulse ${requiredLook(!!error, touched)}`}
              placeholder="For example: Left or right hand study"
            />
          </div>
          <p id="project-name-help" className={`text-[15px] ${showError ? "text-bad" : "text-muted"}`}>
            {showError ? error : "You can rename it later."}
          </p>
        </section>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-[16px] font-medium text-bone">
            {W.w("What do you want to control?", "Template")}{" "}
            <Hint as="span" className="ml-1 font-normal text-muted">
              A ready-made setup picks the settings for you.
            </Hint>
          </legend>
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-3">
            {TEMPLATES.map((t) => (
              <Choice key={t.id} name="template" checked={t.id === "hands"} disabled={!t.ready} onChange={() => {}}>
                {t.id === "hands" && <Marker n={2} />}
                <span className="pr-8 text-[17px] font-semibold text-bone">{t.name}</span>
                <span className="text-[15px] leading-[1.5] text-muted">{W.w<string>(t.text, t.tech)}</span>
                <span className="mt-auto flex flex-wrap items-center gap-2 pt-2">
                  <span className="text-[14px] text-muted">{t.meta}</span>
                  {!t.ready && <Badge>Coming later</Badge>}
                </span>
              </Choice>
            ))}
          </div>
        </fieldset>
      </div>

      <StepFooter status={error ? <span className="text-muted">Name the project to continue.</span> : "Next, you'll choose a headset and connect it."}>
        <Button type="submit" loading={creating} disabled={!!error} className="relative">
          <Marker n={1} className="-right-3 -top-3" />
          {creating ? "Creating project…" : project ? "Save and continue" : "Create project"}
          {!creating && <ArrowIcon />}
        </Button>
      </StepFooter>
    </form>
  );
}

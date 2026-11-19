"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { Project } from "./model";
import { ArrowIcon, Badge, Button, CheckIcon, StepFooter, StepHeader } from "./ui";
import { Marker } from "./notes";
import { useWords } from "./words";

/**
 * Step 1 · SET UP (story map v2)
 * - Create a project so my devices, data and runs stay together.
 * - Start from a ready-made setup so I don't have to build a pipeline.
 * The headset is chosen in Connect only (ITERATION_3_DECISIONS.md, point 4).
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
      className={`relative flex h-full flex-col gap-2 rounded-xl border p-5 transition-colors short:gap-1.5 short:p-4 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-pulse ${
        disabled
          ? "cursor-not-allowed border-raised bg-transparent opacity-55"
          : checked
            ? "cursor-pointer border-neural bg-neural/[0.08]"
            : "cursor-pointer border-raised bg-surface/50 hover:border-divider"
      }`}
    >
      <input type="radio" name={name} checked={checked} disabled={disabled} onChange={onChange} className="sr-only" />
      <span
        aria-hidden="true"
        className={`absolute right-4 top-4 flex h-5 w-5 items-center justify-center rounded-full border ${
          checked ? "border-neural bg-neural text-white" : "border-divider"
        }`}
      >
        {checked && <CheckIcon className="h-3 w-3" />}
      </span>
      {children}
    </label>
  );
}

export function SetUp({ project, onCreate }: { project: Project | null; onCreate: (p: Project) => void }) {
  const W = useWords();
  const [name, setName] = useState(project?.name ?? "Left or right hand project");
  const [touched, setTouched] = useState(false);
  const [creating, setCreating] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const error = name.trim() ? "" : "Give your project a name.";
  const showError = touched && !!error;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (error) return;
    setCreating(true);
    // the project is saved and the template loads its ready-made settings
    timer.current = window.setTimeout(() => onCreate({ name: name.trim(), template: "hands" }), 900);
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col gap-8 short:gap-5">
        <StepHeader
          n={1}
          title={project ? "Your project" : "Set up your project"}
          lead={W.w(
            "Name your project and choose what the wearer will control. You can change these later.",
            "Name your project and choose a template: it sets the paradigm, channels, preprocessing and model.",
          )}
        />

        <section className="relative flex flex-col gap-3" aria-labelledby="f-name">
          <Marker n={3} className="-left-8 top-0" />
          <label id="f-name" htmlFor="project-name" className="text-[15px] font-medium text-bone">
            Project name
          </label>
          <input
            id="project-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => setTouched(true)}
            aria-invalid={showError || undefined}
            aria-describedby={showError ? "project-name-error" : undefined}
            className={`h-11 max-w-[480px] rounded-lg border bg-surface px-3.5 text-[15px] text-bone outline-none transition-colors placeholder:text-dim focus:border-pulse ${
              showError ? "border-bad" : "border-divider"
            }`}
            placeholder="For example: Left or right hand project"
          />
          {showError && (
            <p id="project-name-error" className="text-[13.5px] text-bad">
              {error}
            </p>
          )}
        </section>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-[15px] font-medium text-bone">
            {W.w("What do you want to control?", "Template")}{" "}
            <span className="ml-1 font-normal text-muted">
              {W.w("A ready-made setup picks the settings for you.", "Preprocessing and classifier are preset; an advanced mode is planned.")}
            </span>
          </legend>
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-3">
            {TEMPLATES.map((t) => (
              <Choice key={t.id} name="template" checked={t.id === "hands"} disabled={!t.ready} onChange={() => {}}>
                {t.id === "hands" && <Marker n={2} />}
                <span className="pr-8 text-[16px] font-semibold text-bone">{t.name}</span>
                <span className="text-[14px] leading-[22px] text-muted">{W.w<string>(t.text, t.tech)}</span>
                <span className="mt-auto flex flex-wrap items-center gap-2 pt-2">
                  <span className="font-mono text-[12px] text-dim">{t.meta}</span>
                  {!t.ready && <Badge>Coming later</Badge>}
                </span>
              </Choice>
            ))}
          </div>
          <p className="text-[13px] text-muted">In this prototype only &ldquo;Left or right hand&rdquo; works. The others are coming later and can&apos;t be chosen yet.</p>
        </fieldset>

      </div>

      <StepFooter status={showError ? <span className="text-bad">{error}</span> : "Next, you'll choose a headset and connect it."}>
        <Button type="submit" loading={creating} className="relative">
          <Marker n={1} className="-right-3 -top-3" />
          {creating ? "Creating project…" : project ? "Save and continue" : "Create project"}
          {!creating && <ArrowIcon />}
        </Button>
      </StepFooter>
    </form>
  );
}

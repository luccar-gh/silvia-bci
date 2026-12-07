"use client";

import { useSyncExternalStore } from "react";
import { STEPS, stepName, type ProjectData } from "./model";
import { ArrowIcon, Badge, Button, Card, CardHeader, StepFooter, StepHeader } from "./ui";
import { Score, useWords } from "./words";

/**
 * NAV-02 (iteration 4) · PROJECTS: every project kept in this browser, with its date and the last
 * step it reached, and "New project". Opening one never touches the others.
 */

/** dates in the browser only: the server's clock and locale may differ (no hydration mismatch) */
const useBrowser = () => useSyncExternalStore(() => () => {}, () => true, () => false);

export function Projects({
  projects,
  active,
  onOpen,
  onNew,
  saved = true,
}: {
  /** false on a ?demo= link: sample data, nothing is kept */
  saved?: boolean;
  projects: ProjectData[];
  active: string;
  onOpen: (id: string) => void;
  onNew: () => void;
}) {
  const W = useWords();
  const browser = useBrowser();
  const when = (ms: number) =>
    browser ? new Date(ms).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
  const list = projects.slice().sort((a, b) => b.updated - a.updated);

  return (
    <>
      <div className="flex flex-1 flex-col gap-7 short:gap-5">
        <StepHeader
          title="Projects"
          lead={W.w(
            "A project keeps one study's recordings, models and test results together. Open one to carry on, or start a new one.",
            "A project groups one study's sessions, models and runs. Open one, or start a new one.",
          )}
          right={
            <Button onClick={onNew}>
              New project <ArrowIcon />
            </Button>
          }
        />
        {/* a ?demo= link (like the landing's "Open this step") shows sample data and keeps nothing */}
        {!saved && (
          <div role="note" className="flex flex-wrap items-center gap-4 rounded-lg border border-warn/40 bg-warn/[0.07] px-4 py-3">
            <p className="min-w-0 flex-1 text-[15px] leading-[1.5] text-soft">
              <span className="font-medium text-bone">Sample data from a link.</span> Nothing you do here is kept, and your own projects aren&apos;t shown.
            </p>
            <a href="/prototype" className="text-[15px] font-medium text-pulse hover:underline">
              Open your own projects →
            </a>
          </div>
        )}
        <Card className="flex flex-col">
          <CardHeader title={`${list.length} ${list.length === 1 ? "project" : "projects"}`} sub={saved ? "Kept in this browser" : "Sample data, not kept"} />
          {/* a long list scrolls inside the card, not the page */}
          <ul className="flex max-h-[52vh] flex-col overflow-y-auto">
            {list.map((p) => {
              const reached = p.done.lastIndexOf(true);
              const last = !p.project ? "Not set up yet" : reached >= STEPS.length - 1 ? "All steps done" : `Next: ${stepName(reached + 1, W.tech)}`;
              const model = p.profiles.find((m) => m.version === p.inUse);
              return (
                <li key={p.id} className="border-b border-raised last:border-b-0">
                  <button
                    type="button"
                    onClick={() => onOpen(p.id)}
                    className="group flex w-full items-center gap-5 px-5 py-4 text-left outline-none transition-colors hover:bg-raised/50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-pulse"
                  >
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-[17px] font-medium text-bone">{p.project?.name ?? "New project"}</span>
                        {p.id === active && <Badge tone="blue">Open now</Badge>}
                      </span>
                      <span className="text-[15px] text-muted">
                        {when(p.updated)}
                        {when(p.updated) && " · "}
                        {last}
                      </span>
                    </span>
                    <span className="hidden w-[260px] flex-col gap-0.5 text-[16px] text-soft xl:flex">
                      <span>
                        {p.session ? W.count(p.session.trials.length) : `No ${W.tries}`} · {p.profiles.length} {p.profiles.length === 1 ? W.profile : `${W.profile}s`}
                      </span>
                      <span className="text-muted">
                        {model ? <Score accuracy={model.accuracy} short /> : "Not trained"} · {p.runs.length} {p.runs.length === 1 ? W.w("test", "run") : W.w("tests", "runs")} saved
                      </span>
                    </span>
                    <span className="flex items-center gap-1 text-[16px] text-pulse">
                      Open <ArrowIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
      <StepFooter status={saved ? "Projects stay in this browser until you clear its data." : "Sample data: nothing here is kept."}>
        <Button onClick={onNew}>
          New project <ArrowIcon />
        </Button>
      </StepFooter>
    </>
  );
}

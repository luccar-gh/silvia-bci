import { Suspense } from "react";
import type { Metadata } from "next";
import { Prototype } from "@/components/prototype/Prototype";

export const metadata: Metadata = {
  title: "Silvia: prototype",
  description: "A clickable prototype of the Silvia app, running on a simulated headset.",
  robots: { index: false, follow: false },
};

/**
 * The Silvia app as a clickable prototype (PROTOTYPE_PLAN.md). No landing chrome, like /poster.
 *   ?notes=1   the annotation layer on (the annotated wireframes)
 *   ?test=1    the facilitator panel for usability tests
 *   ?demo=4    open step 4 with sample data for the steps before it (?demo=7: the test results)
 *   ?mode=technical  the technical words (the top bar switches it too)
 *   ?story=rehab     the sample data follows one example: hand therapy after a stroke (the landing and poster screens)
 * Without ?demo, "How Silvia works" opens first.
 * Cache Components: the options are request data, so they're read behind a Suspense
 * boundary; the static shell is the app's dark background.
 */
export default function PrototypePage({ searchParams }: PageProps<"/prototype">) {
  return (
    <Suspense fallback={<div className="proto-root theme-app fixed inset-0 bg-carbon" />}>
      <WithOptions searchParams={searchParams} />
    </Suspense>
  );
}

async function WithOptions({ searchParams }: { searchParams: PageProps<"/prototype">["searchParams"] }) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const demo = one(sp.demo);
  return (
    <Prototype
      demo={Number(demo ?? 1)}
      welcome={demo === undefined}
      notes={one(sp.notes) === "1"}
      facilitator={one(sp.test) === "1"}
      mode={one(sp.mode) === "technical" ? "technical" : "plain"}
      story={one(sp.story) === "rehab" ? "rehab" : undefined}
    />
  );
}

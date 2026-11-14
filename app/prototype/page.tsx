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
 *   ?demo=4    open step 4 with sample data for the steps before it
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
  return <Prototype demo={Number(one(sp.demo) ?? 1)} notes={one(sp.notes) === "1"} facilitator={one(sp.test) === "1"} />;
}

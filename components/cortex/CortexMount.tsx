"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useReduced } from "@/lib/motion";

const Cortex = dynamic(() => import("./Cortex"), { ssr: false });

/**
 * Fixed, full-viewport particle layer (z-index 1) between the page background
 * and the content. Loads after first paint; draws nothing without WebGL2. Iteration 4: the brain in the hero only.
 */
export function CortexMount() {
  const [state, setState] = useState<{ ok: boolean } | null>(null);
  // G-08: a still brain with reduced motion (the system setting or the page's switch)
  const reduced = useReduced();

  useEffect(() => {
    let ok = false;
    try {
      const probe = document.createElement("canvas").getContext("webgl2");
      ok = !!probe;
      probe?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {}
    // eslint-disable-next-line react-hooks/set-state-in-effect -- capability check needs the browser
    setState({ ok });
  }, []);

  return (
    // WebGL does not print: paper gets the page without the particle layer
    <div aria-hidden="true" className="cortex-layer pointer-events-none fixed inset-0 z-[1] print:hidden">
      {/* iteration 4: the soft blue glow behind the particles is back (iteration 4 had removed it) */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_55%_50%_at_62%_48%,rgb(11_42_128/0.16),transparent_70%)]" />
      {state?.ok && (
        <div className="absolute inset-0">
          <Cortex reduced={reduced} />
        </div>
      )}
    </div>
  );
}

"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const Cortex = dynamic(() => import("./Cortex"), { ssr: false });

/**
 * Fixed, full-viewport particle layer (z-index 1) between the page background
 * and the content. Loads after first paint; falls back to a soft haze without WebGL2.
 */
export function CortexMount() {
  const [state, setState] = useState<{ ok: boolean; reduced: boolean } | null>(null);

  useEffect(() => {
    let ok = false;
    try {
      const probe = document.createElement("canvas").getContext("webgl2");
      ok = !!probe;
      probe?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {}
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- capability check needs the browser
    setState({ ok, reduced });
  }, []);

  return (
    // WebGL does not print: paper gets the page without the particle layer
    <div aria-hidden="true" className="cortex-layer pointer-events-none fixed inset-0 z-[1] print:hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_55%_50%_at_62%_48%,rgb(11_42_128/0.16),transparent_70%)]" />
      {state?.ok && (
        <div className="absolute inset-0">
          <Cortex reduced={state.reduced} />
        </div>
      )}
    </div>
  );
}

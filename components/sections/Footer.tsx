"use client";

import { useEffect, useRef } from "react";
import { footer, nav, questions } from "@/content/copy";
import { useMode } from "@/lib/mode";
import { store } from "@/lib/store";
import { Wordmark } from "@/components/chrome/Nav";

export function Footer() {
  const ref = useRef<HTMLElement>(null);
  const links = useMode().mode === "pitch" ? nav.pitchLinks : nav.links;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && store.set({ chapter: "footer" }), {
      rootMargin: "-50% 0px -50% 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <footer ref={ref} className="relative z-[2] overflow-hidden border-t border-rule pt-16">
      <div className="mx-auto grid max-w-[1600px] grid-cols-2 gap-x-6 gap-y-10 px-4 md:grid-cols-4 md:px-8">
        <div className="flex flex-col gap-3">
          <span className="mono-label text-muted">[ Navigate ]</span>
          {links.map((l) => (
            <a key={l.href} href={l.href} data-cursor="open" className="mono-label text-muted hover:text-bone">
              {l.label}
            </a>
          ))}
        </div>
        <div className="flex flex-col gap-3">
          <span className="mono-label text-muted">[ Channels ]</span>
          <span className="mono-label text-muted">{questions.email}</span>
          <span className="mono-label text-muted">LinkedIn · soon</span>
        </div>
        <div className="flex flex-col gap-3">
          <span className="mono-label text-muted">[ Status ]</span>
          <span className="mono-label flex items-center gap-2 text-bone">
            <span className="animate-soft-pulse h-1.5 w-1.5 bg-pulse" /> {footer.status}
          </span>
        </div>
        <div className="flex flex-col gap-3">
          <span className="mono-label text-muted">[ Colophon ]</span>
          <span className="mono-label text-muted">{footer.colophon}</span>
          <span className="mono-label text-muted">Switzer · Geist · Geist Mono</span>
          <span className="mono-label text-muted">Particles generated in code</span>
        </div>
      </div>

      <div className="mx-auto mt-16 flex max-w-[1600px] flex-wrap items-center justify-between gap-4 border-t border-rule px-4 py-5 md:px-8">
        <span className="mono-label text-muted">© 2026 Silvia</span>
        <a href="#top" data-cursor="open" className="mono-label text-muted hover:text-bone print:hidden">
          Return to top ↗
        </a>
      </div>

      <div aria-hidden="true" className="-mb-[4.2vw] select-none px-2 leading-none">
        <Wordmark className="block text-[23.5vw] leading-[0.8]" />
      </div>
    </footer>
  );
}

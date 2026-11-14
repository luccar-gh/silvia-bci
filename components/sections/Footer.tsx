"use client";

import { useEffect, useRef } from "react";
import { POSTER_PDF, footer, nav, poster, questions } from "@/content/copy";
import { track } from "@/lib/analytics";
import { resolve, useMode } from "@/lib/mode";
import { store } from "@/lib/store";
import { Wordmark } from "@/components/chrome/Nav";

export function Footer() {
  const ref = useRef<HTMLElement>(null);
  const { mode } = useMode();
  // the menu's links, then the prototype (its main button lives in the top bar)
  const links = [...nav.links, nav.prototype];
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
          {links.map((l) =>
            l.small ? (
              // the prototype needs a laptop: below 1024 px this goes to the tour's "Try the prototype" block
              <span key={l.href} className="contents">
                <a
                  href={l.href}
                  data-cursor="open"
                  onClick={() => track("proto_open", { place: "footer" })}
                  className="mono-label hidden text-muted hover:text-bone lg:inline"
                >
                  {resolve(l.label, mode)}
                </a>
                <a href={l.small} className="mono-label text-muted hover:text-bone lg:hidden">
                  {resolve(l.label, mode)}
                </a>
              </span>
            ) : (
              <a key={l.href} href={l.href} data-cursor="open" className="mono-label text-muted hover:text-bone">
                {resolve(l.label, mode)}
              </a>
            ),
          )}
          <a
            href={POSTER_PDF}
            download
            data-cursor="open"
            onClick={() => track("poster_download", { place: "footer" })}
            className="mono-label text-muted hover:text-bone"
          >
            {poster.download} ↓
          </a>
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

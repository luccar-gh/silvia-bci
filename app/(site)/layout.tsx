import { Nav } from "@/components/chrome/Nav";
import { CornerControls } from "@/components/chrome/Hud";
import { Preloader } from "@/components/chrome/Preloader";
import { CortexMount } from "@/components/cortex/CortexMount";

/** The landing page's chrome: particle layer, nav, back to top, preloader. Iteration 3 removed the grid, the HUD and the custom cursor. */
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <noscript>
        {/* without JS: no preloader, and reveal-animated content is shown as-is */}
        <style>{`.preloader{display:none!important}main [style*="opacity:0"],main [style*="translateY("]{opacity:1!important;transform:none!important}`}</style>
      </noscript>
      <a
        href="#content"
        className="mono-label fixed left-4 top-4 z-[110] -translate-y-24 bg-neural px-4 py-3 text-white focus:translate-y-0 print:hidden"
      >
        Skip to content
      </a>
      <CortexMount />
      <Nav />
      <main id="content">{children}</main>
      <CornerControls />
      <Preloader />
    </>
  );
}

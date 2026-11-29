import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Silvia: software that connects brain headsets to any interface. For BCI researchers and developers.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const switzer = await readFile(join(process.cwd(), "app/fonts/og/Switzer-900.ttf")).catch(() => null);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          // dark, like the site's default, with the same literal headline (no tagline)
          background: "#000000",
          color: "#f1f5f9",
          padding: 64,
          fontFamily: switzer ? "Switzer" : "sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, letterSpacing: 2, color: "#a7b4c6" }}>
          <span>EARLY DEVELOPMENT · 2026</span>
          <span style={{ color: "#60a5fa" }}>EARLY ACCESS OPEN</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 88, lineHeight: 0.9, letterSpacing: -4, fontWeight: 900 }}>
          <span>SOFTWARE THAT</span>
          <span>CONNECTS BRAIN</span>
          <span>HEADSETS TO ANY</span>
          <span style={{ color: "#7a889d" }}>INTERFACE.</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <span style={{ fontSize: 56, fontWeight: 900, letterSpacing: -2 }}>
            SILVIA<span style={{ color: "#2563eb", marginLeft: -4 }}>.</span>
          </span>
          <span style={{ fontSize: 24, color: "#d3dbe6" }}>For BCI researchers and developers.</span>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: switzer ? [{ name: "Switzer", data: switzer, weight: 900, style: "normal" }] : [],
    },
  );
}

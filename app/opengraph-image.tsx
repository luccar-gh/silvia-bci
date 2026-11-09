import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Silvia: Brain in. World out.";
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
          background: "radial-gradient(ellipse 60% 70% at 72% 50%, #0b2a80 0%, #000 65%)",
          color: "#f1f5f9",
          padding: 64,
          fontFamily: switzer ? "Switzer" : "sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 20, letterSpacing: 3, color: "#94a3b8" }}>
          <span>[ SILVIA // CORTEX_001 ]</span>
          <span style={{ color: "#60a5fa" }}>[ EARLY ACCESS ]</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 150, lineHeight: 0.85, letterSpacing: -7, fontWeight: 900 }}>
          <span>BRAIN IN.</span>
          <span style={{ color: "#64748b" }}>WORLD OUT.</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <span style={{ fontSize: 56, fontWeight: 900, letterSpacing: -2 }}>
            SILVIA<span style={{ color: "#2563eb", marginLeft: -4 }}>.</span>
          </span>
          <span style={{ fontSize: 22, color: "#cbd5e1" }}>The platform between minds and machines.</span>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: switzer ? [{ name: "Switzer", data: switzer, weight: 900, style: "normal" }] : [],
    },
  );
}

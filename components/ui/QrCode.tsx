import QRCode from "qrcode";
import type { Qr } from "@/lib/qr";

/**
 * A QR code as inline SVG, built on the server (no client JS). Dark modules on
 * a light tile with a quiet zone, so phone cameras read it on screen and on paper.
 */
export function QrCode({ value, label, className = "" }: { value: string; label: string; className?: string }) {
  const { modules } = QRCode.create(value, { errorCorrectionLevel: "M" });
  const n = modules.size;
  const quiet = 2;
  let d = "";
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (modules.get(y, x)) d += `M${x + quiet} ${y + quiet}h1v1h-1z`;
    }
  }
  const size = n + quiet * 2;
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      className={className}
    >
      <rect width={size} height={size} fill="#f1f5f9" />
      <path d={d} fill="#000" />
    </svg>
  );
}

/** Where the printed PITCH and the poster point people: production, always in PLAIN (the mode made for browsing). */
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "silvia-snowy.vercel.app";
const live = `https://${host}/?mode=plain`;

/** `site` opens the live page, `join` its early-access form. */
export function liveQr(): Qr {
  return {
    host,
    site: <QrCode value={live} label={`QR code: ${host}`} className="h-full w-full" />,
    join: <QrCode value={`${live}#open-channel`} label={`QR code: early access at ${host}`} className="h-full w-full" />,
  };
}

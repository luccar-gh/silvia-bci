import type { Metadata } from "next";
import { Poster } from "@/components/poster/Poster";
import { liveQr } from "@/components/ui/QrCode";

export const metadata: Metadata = {
  title: "Silvia: A3 poster",
  robots: { index: false, follow: false },
};

/** The PITCH story as an A3 poster on two sheets. Print it with `npm run poster:pdf`. */
export default function PosterPage() {
  return <Poster qr={liveQr()} />;
}

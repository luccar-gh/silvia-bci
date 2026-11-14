import { Story } from "@/components/Story";
import { liveQr } from "@/components/ui/QrCode";

/** The landing page, see components/Story.tsx. */
export default function Home() {
  return <Story qr={liveQr()} />;
}

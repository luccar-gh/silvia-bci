import { Story } from "@/components/Story";
import { liveQr } from "@/components/ui/QrCode";

/** The landing page. Its order depends on the copy mode (PITCH tells a shorter story), see components/Story.tsx. */
export default function Home() {
  return <Story qr={liveQr()} />;
}

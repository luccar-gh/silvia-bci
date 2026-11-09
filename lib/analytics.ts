import { track as vercelTrack } from "@vercel/analytics";

type Event = "cta_click" | "mode_toggle" | "early_access_submit";

export function track(event: Event, data?: Record<string, string | number | boolean>) {
  try {
    vercelTrack(event, data);
  } catch {}
}

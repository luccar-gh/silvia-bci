import { track as vercelTrack } from "@vercel/analytics";

/**
 * proto_open: a click from the landing to the prototype, with where it came from.
 * cta_click: a main button below 1024 px, which scrolls to the "Try the prototype" block (to: "try").
 * poster_download: the A3 poster PDF, with where it was downloaded from.
 * proto_*: step durations from the prototype (/prototype). No personal data.
 */
type Event =
  | "cta_click"
  | "mode_toggle"
  | "theme_toggle"
  | "motion_toggle"
  | "early_access_submit"
  | "proto_open"
  | "proto_step"
  | "proto_finish"
  | "proto_vote"
  | "proto_headset_request"
  | "proto_new_project"
  | "proto_algo"
  | "proto_export"
  | "proto_tune"
  | "poster_download";

export function track(event: Event, data?: Record<string, string | number | boolean>) {
  try {
    vercelTrack(event, data);
  } catch {}
}

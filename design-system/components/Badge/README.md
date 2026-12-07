# Badge

A short status in mono (13px), beside the thing it describes: a sensor's contact, a plugin's status, “Coming later”.

- **Tones.** `muted` (default): `raised` border, `muted` text: neutral or not yet available. `blue`: `pulse` text on a 10% `neural` fill: ready, in use, simulated. `warn`: amber, something to check. `bad`: red, something wrong. The tone always matches the word; never colour alone.
- Corners `radius-md` (3px). In a column, badges share one width with the word centred (Plugins tab: 112px; How Silvia works: 112px).
- Status words: “Ready”, “Built in”, “Coming later” in Plain, “Planned” in Technical; “Good”, “Fair”, “Poor” for contact.

Hand-written from `components/prototype/ui.tsx` (`Badge`).

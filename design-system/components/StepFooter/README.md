# StepFooter

The bottom bar of every screen, sticky: what's missing or what was done on the left (16px, `soft`), the one next action on the right (a primary Button, with a secondary before it if needed).

- `carbon` at 90% with a `raised` rule above it; padding `space-3` × `space-10`.
- The status is a sentence that says what's needed (“Name the project to continue.”), never “Error”.

The consumer provides `status` and the buttons.

Hand-written from `components/prototype/ui.tsx` (`StepFooter`).

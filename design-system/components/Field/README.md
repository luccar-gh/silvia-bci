# Field

A label, the input and one line under it. Fields that must be filled carry the RequiredTag and one shared look.

- **Label** 16px medium `bone`; **RequiredTag** after it: “· required to continue” (or “to send”, “to start recording”) in `warn` while empty, “· required” in `muted` once filled. Optional fields say “· optional”.
- **Input** 48px for the main field (`input-lg`), 15px text in `bone`, `surface` fill, `divider` border, `pulse` border on focus.
- **Required look.** Amber while empty (`warn` border at 70%, fill at 5%); red (`bad`) once the person has left it empty; normal once filled. The help line turns `bad` and says what to do.
- Placeholders start with “For example:”. Hints are Plain-mode explanations.

Hand-written from `components/prototype/ui.tsx` (`requiredLook`, `RequiredTag`) and `components/prototype/SetUp.tsx`.

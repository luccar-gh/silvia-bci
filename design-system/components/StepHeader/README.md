# StepHeader

The top of every screen: the title (`screen-title`, 30px, `bone`) and one lead line (`lead`, 17px, `soft`), with screen actions (HeaderButton) level with the title on the right.

- The lead is one line where the screen has room: no width cap; shorten the words rather than wrap.
- No eyebrow, no “Step 3 of 6”: the side menu shows progress.
- Plain and Technical leads differ (Plain: what happens, in everyday words; Technical: the method).

The consumer provides `title`, `lead` and `right`.

Hand-written from `components/prototype/ui.tsx` (`StepHeader`).

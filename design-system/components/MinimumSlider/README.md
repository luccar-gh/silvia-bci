# MinimumSlider

Sets the safety minimum from 50% to 100% in steps of 5. Three marks only (50%, 75%, 100%) under the thumb's travel, in mono `dim`; the mark the value lands on turns `safety`.

- Above it: the title “Only act when sure” and the value in `safety`; below it, one line on what the value does (“13 of your 17 tries pass, none of them wrong.”).
- Plain hint: “Higher: fewer commands, fewer mistakes.” Technical: “Threshold on classifier probability. Higher: fewer false positives.”

The consumer provides `id`, `value` (50–100) and `onChange`.

Hand-written from `components/prototype/ui.tsx` (`MinimumSlider`).

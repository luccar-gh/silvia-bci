# HeaderButton

A screen-level action that sits level with the screen title, right-aligned: “Technical details” on every step and “Export” on Test results.

- 36px (`control-sm`), 14px text in `soft`, a 16px icon in `pulse`, a `raised` border that turns `divider` on hover.
- When it opens a menu (Export), add a chevron and `aria-haspopup="menu"` / `aria-expanded`.
- Disabled: dashed border, everything in `dim`, the reason in its tooltip. Use it only for something on the roadmap; prefer leaving a feature out.

The consumer provides the icon, the label and `onClick`.

Hand-written from `components/prototype/ui.tsx` (`HeaderButton`, `TechButton`).

# Card

The one container: a `raised` 1px border, `radius-xl` (4px), `surface` at 50% over `carbon`. With a title it starts with CardHeader: at least 52px (`card-header`), title in `card-title` (`bone`), an optional sub-line in `muted`, an optional action on the right, a `raised` rule under it.

- Content padding `space-5` horizontally; rows inside are split by `raised` rules, `space-3` vertical padding.
- Cards sit in one of four layouts with `space-6` gaps: work + side (main column and a 360px side column), side + work, two halves, three tiles. Rows stretch to equal height only where content fills them.
- Buttons in one card's rows share one width (136px in “What next”).
- No shadows, no coloured side borders. A tinted card (`neural`, `warn` or `bad` at 6–7% with the border at 40–50%) is only for a verdict.

Hand-written from `components/prototype/ui.tsx` (`Card`, `CardHeader`, the layout constants).

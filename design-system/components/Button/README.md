# Button

The app's action button: one primary per screen, in the bottom bar, naming the next step (“Next: Send to an app →”).

- **Variants.** `primary`: `neural` fill, `on-neural` text, `neural-hover` on hover; only the one next action. `secondary`: `surface` fill, `divider` border, `bone` text; every other action. `ghost`: `pulse` text, no border; quiet actions such as “Skip to the end”.
- **Sizes.** `md` is 44px (`control-md`), 16px text; `sm` is 36px (`control-sm`), 14px text, for actions inside cards.
- **States.** Disabled: `dim` text and, for primary, a `raised` fill. Loading: a spinner before the label, the label saying what is happening (“Creating project…”), the button disabled. Pressed: moves down 1px.
- Corners `radius-lg` (4px). Labels are verbs in sentence case; an arrow icon only on “Next”.

The consumer provides the label, `variant`, `size`, `onClick`, and `disabled` or `loading`.

Hand-written from `components/prototype/ui.tsx` (`Button`, `Spinner`).

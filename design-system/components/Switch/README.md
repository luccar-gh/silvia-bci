# Switch

The one on/off control: a 44 × 24px track (36 × 20px small), `neural` when on, `raised` with a `divider` border when off; an `on-neural` knob centred in the track in both states and both themes.

Always with a label (visible, or `aria-label` in a list of tries: “Use try 3 for training”). The label says what “on” means.

The consumer provides `on`, `label`, `onClick` and `size`.

Hand-written from `components/prototype/ui.tsx` (`Switch`).

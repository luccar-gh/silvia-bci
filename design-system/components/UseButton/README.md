# UseButton

One control in two states for choosing which version is in use: “Use this” (a secondary button) and “In use” (the selected state).

- Both are 36px tall and 104px wide (`use-button`), 14px medium text, so a row never shifts when the choice changes.
- “In use”: `pulse` text and a check, `neural` border at 50% and fill at 10%; it can't be clicked and carries `aria-current`.
- Used on Test results (profile versions) and in Compare models. In Technical mode the label stays “Use this”.

The consumer provides `inUse` and `onClick`.

Hand-written from `components/prototype/ui.tsx` (`UseButton`).

# Silvia design system

The tokens, components and writing rules of the Silvia prototype and its website. We set it up in iteration 5, from the code as it was then, so the next changes have one reference.

| File | What it is |
| --- | --- |
| `tokens.json` | Every token with its value in both themes and where to use it |
| `tokens.css` | The same tokens as CSS custom properties (dark by default, light with `data-theme="light"`) |
| `components/` | One folder per component, each with a README and a static preview |
| `components/bundle.css` | The styles the previews use, written by hand from the Tailwind classes in the app |
| `components/index.d.ts` | The props of each component as they are in the code |
| `assets/` | The app icon and the line icons |
| `index.html` | All previews on one page, with a theme switch |

To see the previews, serve this folder or the repo root with any static server and open `index.html`. Opened straight from disk, some browsers block the frames.

Silvia is software that connects brain headsets to any interface. It learns how one person's brain signal changes when they imagine squeezing their left or right hand, and sends LEFT or RIGHT to an app. This system covers the prototype (the app) and the website and poster around it.

## Content fundamentals

**Two modes, one product.** Every screen has a Plain mode (the default, for anyone) and a Technical mode (for BCI researchers and ML engineers). Where the words differ, write both; where they don't, write once.

| Plain | Technical |
| --- | --- |
| try · tries | trial · trials |
| profile | model |
| recording | session |
| test result · test results | run · runs |
| ready-made setup | template |
| Right about 9 of 10 times | 91% accuracy |
| guessing | chance |
| Can you use it? | Verdict |
| Coming later | Planned |

- **Say plainly what it is.** Titles name the thing (“Train profile”, “Test results”); no taglines, no marketing. Leads say what happens in one line: “The wearer follows cues on the screen while Silvia records.”
- **Two roles, named every time.** The *operator* is at the screen; the *wearer* wears the headset. “You are the operator. The wearer and the signal are simulated.”
- **Plain explains, Technical doesn't.** Explanations go in a Hint, shown in Plain only. Plain never uses F1, AUC, κ or µV without words; Technical never says “right 7 of 8” (it says “7/8 (88%)”).
- **Write the action.** Buttons are verbs in sentence case: “Save test result”, “Record more”, “Next: Send to an app →”. Status lines say what's needed: “Name the project to continue.”
- **Style.** Sentence case everywhere except `mono-label` and the website's display type. British spelling (“recognised”, “centre”, “labelled”). Curly quotes (“Use this”). Lower case after a colon (“In real life: re-seat the sensor”). No exclamation marks, no emoji. Numerals for numbers; “about” for estimates (“about 2½ min”). Placeholders start “For example:”.
- **Nothing pretends to be real.** Simulated data says so: “Demo · simulated data”, “Simulated data: the file name and the file itself say so.” Features not built yet say “Coming later” (Plain) or “Planned” (Technical), and look and act disabled.

## The three numbers

Three numbers appear on almost every screen. Each has one look, everywhere:

- The profile's score in `pulse`: Score, “Right about 9 of 10 times”.
- How sure Silvia is of one command, mono in `muted`: Sure, “76% sure”.
- The safety minimum in `safety` pink with the shield: Minimum, “at least 75% sure”. Pink means the safety minimum and nothing else.

## Visual foundations

**Colour.** Dark is the default theme; light is the second. One brand colour: `neural` (Neural Blue) for primary buttons, selection, switches and focus, with `on-neural` text on it and `neural-hover` on hover. `pulse` is blue as text and icons. Grounds go `carbon` (the page), `surface` (cards at 50%, inputs, menus), `raised` (borders, dividers, hovers), `divider` (input and button borders). Text goes `bone` (titles, values), `soft` (body, leads), `muted` (hints, metadata), `dim` (axis labels, disabled); every text token reads at 4.5:1 or more on `carbon`, `surface` and `raised` in both themes. Status: `warn` (amber, check this), `bad` (red, wrong), each with a word or icon too. `violet` is only the second series in charts. `glow`, `core`, `deep`, `hair` and `void` belong to the website.

**Type.** `font-display` (Switzer) is the website's and poster's voice: uppercase, tight, `display-xxl` to `display-m`. The app is `font-sans` (Geist): `screen-title`, `lead`, `card-title`, `body`, `hint`, `control`, `stat`, `verdict`. `font-mono` (Geist Mono) sets `mono-label`, `mono-data` and `badge`. Body is 16px; nothing is smaller than 13px.

**Space and layout.** A screen has `space-10` side padding, a StepHeader, cards in one of four layouts (work + side with a 360px `side-column`, side + work, halves, tiles) with `space-6` gaps, and a StepFooter. A screen fits a 1440 × 900 window without scrolling; on short windows gaps drop to 20px. Cards stretch to the screen's height only where their content grows (a live signal, a list of tries).

**Shape.** Sharp: `radius-lg` (4px) on buttons and inputs, `radius-xl` (4px) on cards, `radius-md` (3px) on badges, `radius-full` only on dots and switches.

**Depth.** Borders, not shadows. The one shadow is `shadow-menu`, for menus over the page.

**States.** Hover lightens a border (`raised` → `divider`, `divider` → `dim`) or fills `raised`. Focus is a 2px `pulse` outline, 3px out. Disabled is `dim` text; a disabled HeaderButton has a dashed border. Pressed buttons move down 1px.

**Motion.** Short and purposeful: 150ms colour changes, 200ms switches, the website's reveals on `cubic-bezier(0.16, 1, 0.3, 1)`. Respect reduce-motion: the website keeps its hero visible without movement.

**Imagery.** No photos. Outputs show as their brand marks or line icons; headsets as line drawings; the hand rehab example keeps its 3D hand.

**The website.** It uses the same tokens with three greys slightly different, for its large type: on dark `dim` #7a889d and `muted` #a7b4c6; on light `raised` #e2e7ef, `divider` #c9d1dd, `dim` #6b7a90, `muted` #475569, `soft` #253247; `rule` at 0.14 (dark) and 0.13 (light).

## Iconography

Line icons on a 24px grid, stroke 1.6–2, round caps and joins, drawn in `currentColor` so they take the colour of the text beside them (`pulse` in HeaderButtons, `safety` for the shield). The files under `assets/Icons/` are the product's icons, drawn here in `neural` so they show on both themes. No emoji, no filled icons. The app icon is eight dots, one in `glow` (`assets/Logos/silvia-icon.svg`). Third-party marks (headsets, Unity, ROS…) show planned integrations and are not part of this system.

## What is not in here

- The website's three grey variants are described above but are not tokens.
- Motion curves are not tokens.
- The real components are React with Tailwind classes (`components/prototype/ui.tsx`, `words.tsx`). The previews here are static copies styled by `components/bundle.css`, not the live components.
- Charts, the 3D hand, the head drawings and the Technical details views are not included.

The values match the code at the tag `iteration-5`.

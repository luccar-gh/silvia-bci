# SILVIA — Landing Page Build Spec

> **What this file is.** The single source of truth for designing and building the Silvia landing page. It is written as a build prompt for an AI coding agent (Claude Code) *and* as a brief a human designer can follow. Read it top to bottom before writing any code. Every decision here is deliberate; if something is ambiguous, follow the **spirit** in §4 and the **rules** in §18.
>
> **Language:** everything on the page is in English.
> **Status:** v1.0 · concept + UX course project, built to become a real company

---

## 0. TL;DR for the builder

1. **Silvia** is a developer platform for brain-computer interfaces: **connect** any brain-sensing headset, **train** software to understand one person's signals, and **amplify** them into robots (physical world) or XR (digital world).
2. The page must be **understandable by anyone** (a curious 15-year-old, an investor, a clinician) while quietly proving to engineers that this is real software. Default copy is **Plain**; a global **PLAIN ⇄ TECHNICAL** switch rewrites the page for experts.
3. Look & feel = **three layers fused**: Neurolyze's *dark + Neural Blue + organic brain/neuron imagery* · Vercel's *real product realism* · *acid-Swiss brutalism, giant type, HUD telemetry*. Color is **Neural Blue only** (no second accent).
4. The signature is **The Cortex**: one persistent WebGL particle system. A brain made of luminous dust that **disintegrates under the cursor and reforms**, then morphs through the story (signal → chaos → bus → robot arm + VR headset → neuron → brain).
5. Primary CTA: **Try the prototype** (opens it on laptops; below 1024 px it scrolls to the "Try the prototype" block). Secondary: **See how it works**. Early access stays as a form at the end of the page, linked from the menu.
6. **Never mention Vercel** on the page. No fake customers, testimonials or metrics. All product data in mocks is labeled **SIMULATED**.
7. Stack: Next.js 16 (App Router) · React 19 · TypeScript · Tailwind v4 · React Three Fiber + drei + postprocessing · custom GLSL · Motion · Lenis. Deploy on Vercel.

---

## 1. The product in one breath

**Plain:** Silvia is one place to connect brain-sensing headsets, teach software what a person's brain signals mean, and use them to move robots and virtual worlds.

**Technical:** Silvia is a hardware-agnostic platform for brain-computer interfaces: unified signal ingestion, session and dataset management, per-user decoder training, and real-time output routing to robotics and XR through SDKs and APIs.

**The insight (why it exists):** today every lab, startup and clinic rebuilds the same plumbing for every headset and every project: capture, sync, cleaning, training, wiring to a device. Silvia is the missing layer between neurotech hardware and real-world applications. It doesn't sell headsets; it makes all of them work together.

**The five-step workflow** (from the concept doc, keep this exact order and naming):

| # | Step | What it means |
|---|---|---|
| 01 | **CONNECT** | Connect supported headsets and manage devices from one workspace. |
| 02 | **PREPARE** | View live signal streams, organize sessions, prepare data. |
| 03 | **TRAIN** | Train, calibrate, evaluate or adapt models for a person or a task. |
| 04 | **AMPLIFY** | Route model outputs to **Amplifiers** in the **Physical World** (robotics) or the **Digital World** (XR). |
| 05 | **TEST & ITERATE** | Run experiments, inspect results, adjust, try again. |

**Amplifiers.** The brand name for everything Silvia controls. It always comes with a plain definition: *"Amplifiers: the robots and virtual worlds a mind can move."* Amplifiers live in **two worlds**:
- **Physical World:** robot arms, mobile robots, exoskeletons, assistive devices.
- **Digital World:** VR/AR headsets, simulations, games, interactive apps.

**What Silvia is NOT** (the page must never imply these): not a headset maker, not mind reading, not a medical device (today), not a consumer app, not "plug in anything and it just works".

---

## 2. Decisions locked

| Topic | Decision |
|---|---|
| Name | **Silvia** (final). Wordmark set in type only (see §6.3). |
| Language | English. |
| Primary CTA | **Try the prototype**, in the top bar, the hero and the phone menu. On laptops it opens `/prototype`; below 1024 px, where the prototype can't be used, it scrolls to the "Try the prototype" block (copy the link). Changed in Landing v3; it replaced "Get early access". |
| Secondary CTA | **See how it works ↓** (scrolls to §9.5, "What Silvia looks like"). The top bar also has **Download poster** (the A3 PDF). |
| Early access | No longer a button: the form (email + "I am a…" role chips + optional "What would you build?") stays at the end of the page, linked as "Early access" in the menu. |
| Output naming | **Amplifiers**, split into **Physical World** and **Digital World**. Always defined in plain words on first appearance. |
| Focus | Full story (Connect → Train → Amplify) with **three equal use cases**: Research labs · Rehab in XR · Robotics. No medical claims. |
| Brands | **As real as possible**: real logos of headsets, open tools, robots and XR platforms, labeled *"Designed to work with"* with a small honest footnote (§11). |
| Vercel | **Never mentioned** on the page. The analogy is internal only. |
| Color | **Neural Blue only** on a black/slate base. No green, no warm accents. |
| Type | **Mix**: Switzer for giant brutalist display type · Geist for body and UI · Geist Mono for HUD labels and code. |
| Audience rule | Plain by default; **PLAIN ⇄ TECHNICAL** switch for experts. |

---

## 3. References: what to take, what to leave

### 3.1 Neurolyze (Strangelabs, Dribbble): the *organism* layer
Local files in `neurolyze_references/` (25 images, sources in `neurolyze_references/SOURCES.md`). Key frames:
- `01_landing-page-uiux_*.jpg`, `04_hero-exploration-ui_*.jpg`, `20_neurotech-website-uiux_*.jpg`: the **luminous particle/filament brain** on pure black. This is the Cortex's look.
- `21_brain-mapping-uiux_*.jpg`, `24_brand-book-identity_*.jpg`: the **glossy blue neuron** (organic, wet, branching).
- `23_branding-color-palette_*.jpg`: the palette (sampled in §6.1; the hex codes printed in the image are placeholders, ignore them).
- `24_brand-book-identity_*.jpg`: numbered panel system ("01 / Brand Overview") and huge numerals.

**Take:** pure black screens, Neural Blue, glowing cyan-white cores, organic brain and neuron forms, big confident sans headlines, generous negative space.
**Leave:** the purely hypothetical marketing tone, device mockups on rocks, rounded "Dribbble" softness, the Fabio XM font (paid).

### 3.2 Vercel (vercel.com): the *product* layer
**Take:** the feeling that this is **real, shipping software**:
- Hero clarity: one statement, two buttons, three short descriptors.
- Feature sections built as *headline → real product UI → short feature list*.
- Code, CLI and terminal moments that look copy-pasteable.
- Crisp hairline grids with **"+" crosshair markers** at intersections.
- Short, declarative, confident copy.

**Leave:** the triangle, the monochrome-only palette, any mention of Vercel, customer logos we don't have.

### 3.3 Acid-Swiss brutalism: the *instrument* layer
**Take:**
- **Acid-Swiss brutalism**: gigantic uppercase headlines (two-tone: first line white, second line gray), hard edges, zero radius.
- **HUD / telemetry system**: bracketed section codes (`[ 02 ] // THE_PROTOCOL`), coordinates, a fixed bottom-left status panel (SECTOR / SCROLL / SIGNAL), a `● LIVE` indicator, "RETURN TO TOP ↗".
- **Spec-sheet tables** (OUTPUT / METHOD / STACK / STATUS rows).
- Accent-highlighted italic words inside giant statements, in **Neural Blue**.
- Marquee bands, terminal-style FAQ (`$ cat FAQ.md`) and terminal contact form.
- Exposed vertical grid lines, irreverent microcopy ("brutal honesty, both directions").

**Leave:** green accents and decorative blobs.

### 3.4 How the three fuse

| Layer | Source | Job on the page | Shape language |
|---|---|---|---|
| **ORGANISM** | Neurolyze | Emotion, wonder, "this is about the brain" | Particles, filaments, neurons, waves. Soft, glowing, alive. |
| **INSTRUMENT** | Acid-Swiss brutalism | Attitude, structure, boldness | Giant type, hairlines, brackets, mono labels, 0px radius. Hard, exact. |
| **PRODUCT** | Vercel | Credibility, "this is real" | Product UI windows, code, CLI, tables. 8px radius, friendly, precise. |

**The tension is the design.** The world around the product is brutal and exact; the brain is organic and alive; the product itself is calm and friendly. Never blur these three: brutal layer = 0px radius; product UI = 8px radius; organism = no edges at all.

---

## 4. Creative direction

### 4.1 Big idea: **BRAIN IN. WORLD OUT.**
The page is an instrument reading a living signal. The visitor's own cursor is treated as a signal too: it disturbs the brain, moves the SIGNAL meter, and (in the CTA) every keystroke fires a neural pulse. **You are the signal.**

### 4.2 Personality
Precise like a lab. Bold like a poster. Warm like a good teacher. A little bizarre. Never cold corporate SaaS, never sci-fi cliché.

### 4.3 Moments that must "break it" (non-negotiable)
1. **The Cortex**: brain of dust that disintegrates under the cursor and reforms with a spring (§8).
2. **Depth sandwich hero**: `BRAIN IN.` sits *in front of* the brain, `WORLD OUT.` sits *behind* it (particles pass over the letters).
3. **PLAIN ⇄ TECHNICAL**: the whole page rewrites itself with a scramble/decode transition.
4. **The Untangle**: a mess of ridiculous custom-script cables collapses into one clean Silvia bus, with a dramatic **flatline** beat before it.
5. **The Protocol**: a pinned section where a real-looking Silvia app changes screen per step.
6. **Two Worlds split**: particle robot arm vs particle VR headset; hovering a world makes it take over the screen.
7. **Keystroke pulses**: typing in the early-access terminal fires waves through the brain.

### 4.4 Voice & copy rules
- Plain mode: max ~20 words per sentence; grade-8 reading level; everyday analogies.
- Expand acronyms on first use: brain-computer interface (BCI), electroencephalography (EEG) → in plain mode just say "brain signals", extended reality (XR) → "VR and AR".
- Plain mode avoids: *pipeline, latency, decoder, inference, ingestion, middleware, orchestration*. Technical mode may use them.
- Honest by default: no "read your mind", no "cure", no "revolutionary". Specific beats grand.
- Irreverence lives in microcopy and mono labels, never in explanations.
- Section titles: ALL CAPS, 2–3 short lines, the last line gray or with one blue italic word.

---

## 5. Information architecture

```
[ NAV ]            SILVIA · How it works · Amplifiers · Developers · FAQ · [PLAIN⇄TECHNICAL] · [GET EARLY ACCESS]
[ 00 ] HERO              BRAIN IN. WORLD OUT.                         Cortex: BRAIN
[ 01 ] // MANIFESTO      Spec sheet + "We don't make the headset…"    Cortex: BRAIN (shifts, dims)
[ 02 ] // THE_SIGNAL     What is a BCI? Sense → Learn → Act           Cortex: BRAIN emits SIGNAL RIBBON
[ 03 ] // THE_PROBLEM    Every team rebuilds the same machine         Cortex: CHAOS → FLATLINE → BUS
[ 04 ] // THE_PROTOCOL   Five steps, one place (pinned app mock)      Cortex: 8-CHANNEL WAVE FIELD (dim)
[ 05 ] // AMPLIFIERS     Two worlds. One mind.                        Cortex: ROBOT ARM | VR HEADSET
[ 06 ] // COMPATIBILITY  Any headset. One language. (logo spec table) Cortex: DUST GRID (sparse)
[ 07 ] // DEVELOPERS     From headset to robot in five lines          Cortex: DUST GRID (sparse)
[ 08 ] // USE_CASES      Built for the people building it             Cortex: NEURON
[ ≈≈ ] MARQUEE           ANY HEADSET ▪ ANY ROBOT ▪ ANY WORLD ▪ …
[ 09 ] // PRINCIPLES     Four tenets                                  Cortex: NEURON (drifts)
[ 10 ] // QUESTIONS      Terminal FAQ                                 Cortex: DUST
[ 11 ] // OPEN_CHANNEL   Be first to connect (terminal form)          Cortex: BRAIN (reassembles)
[ FOOTER ]               Giant SILVIA. wordmark + colophon
```

Fixed chrome across the page: Nav (top), `● LIVE · SIMULATED` (top-right under nav), HUD status panel (bottom-left), RETURN TO TOP ↗ (bottom-right), custom cursor (desktop).

---

## 6. Design system

### 6.1 Color: Neural Blue only
Sampled from the Neurolyze references. Define as CSS variables in `:root` and expose to Tailwind v4 via `@theme`.

| Token | Hex | Use |
|---|---|---|
| `--void` | `#000000` | Page background. Pure black, always. |
| `--carbon` | `#05070D` | Alternate section background (barely lifted). |
| `--neural-dark` | `#0F172A` | Product UI surfaces, cards, form fields. |
| `--slate-800` | `#1E293B` | Product UI borders, raised surfaces. |
| `--slate-700` | `#334155` | Dividers inside product UI. |
| `--slate-500` | `#64748B` | **Second line of giant headlines** (display sizes only). |
| `--neural-gray` | `#94A3B8` | Secondary text, mono labels. |
| `--slate-300` | `#CBD5E1` | Body text on black. |
| `--bone` | `#F1F5F9` | Primary text, headlines. |
| `--white` | `#FFFFFF` | Highest emphasis, particle cores. |
| `--signal-deep` | `#0B2A80` | Particle shadows, deep glow. |
| `--neural-blue` | `#2563EB` | **The** brand color: primary buttons, highlighted words, active states. |
| `--pulse` | `#60A5FA` | Hover/focus, live indicators, links, chart lines. |
| `--glow` | `#8AE4FB` | Particle highlights, disturbed particles, neural pulses. |
| `--glow-core` | `#EAF6FF` | Hottest particles only. |
| `--hairline` | `rgba(241,245,249,0.06)` | Exposed grid lines. |
| `--rule` | `rgba(241,245,249,0.12)` | Section dividers, table rules. |

Rules:
- Background is black 90% of the time. No gradients as backgrounds, ever, except the particle glow itself and a single radial `--signal-deep` haze (8% opacity) behind the brain.
- Neural Blue appears in small, intentional doses: one highlighted word per statement, buttons, active states. The blue mass on screen comes from the Cortex, not from UI.
- Glow colors (`--glow`, `--glow-core`) are **reserved for the organism layer** (particles, neurons, waveforms). UI never uses them.
- Error state uses `--bone` text + a blue outline + a `[ ! ]` mono tag. No red.

### 6.2 Typography: the Mix

| Role | Font | Source |
|---|---|---|
| Display (giant, brutal) | **Switzer** 700 / 800 / 900 | Fontshare (free, ITF FFL). Self-host woff2 with `next/font/local`. |
| Body + product UI | **Geist** 400 / 500 / 600 | `next/font/google` (`Geist`). |
| HUD labels, code, data | **Geist Mono** 400 / 500 | `next/font/google` (`Geist_Mono`). |

Scale (fluid, desktop reference 1440px):

| Token | Spec |
|---|---|
| `display-xxl` | Switzer 900, `clamp(4.5rem, 15vw, 17rem)`, line-height 0.82, tracking −0.05em, uppercase. Hero only. |
| `display-xl` | Switzer 800, `clamp(3rem, 9.5vw, 10.5rem)`, lh 0.85, tracking −0.045em, uppercase. Section titles. |
| `display-l` | Switzer 800, `clamp(2.25rem, 5.5vw, 5rem)`, lh 0.9, tracking −0.035em, uppercase. Statements, step names. |
| `display-m` | Switzer 700, `clamp(1.75rem, 3vw, 2.75rem)`, lh 1.0, tracking −0.02em. Card titles. |
| `body-l` | Geist 400, 20/30, `--slate-300`. Lead paragraphs. |
| `body` | Geist 400, 16/26. |
| `body-s` | Geist 400, 14/22, `--neural-gray`. |
| `mono-label` | Geist Mono 500, 11–12px, uppercase, tracking 0.12em, `--neural-gray`. HUD, tags, table keys. |
| `mono-data` | Geist Mono 400, 13/20, tabular-nums. |
| `code` | Geist Mono 400, 14/22. |

Typographic signatures:
- **Two-tone titles:** line 1 `--bone`, last line `--slate-500` (e.g., "EVERY TEAM REBUILDS / THE SAME MACHINE.").
- **Blue italic word:** one word per statement in `--neural-blue` *italic* (Switzer 800 italic) e.g., "EVERYTHING *BETWEEN* THE BRAIN AND THE WORLD."
- Section codes: `[ 03 ] // THE_PROBLEM` in mono-label, preceded by a 48px hairline.
- Numbers as graphics: step numbers `01–05` and use-case numbers in `display-xl` outline style (1px `--rule` stroke, transparent fill) that fill blue on hover/active.

### 6.3 Wordmark
`SILVIA` in Switzer 900, tracking −0.04em, with a period in Neural Blue in the footer version: **SILVIA.** Optional glyph: a small 8-dot "electrode" mark (2×4 grid of dots) where dots pulse in sequence like a channel scan. No other logo work in this phase.

### 6.4 Grid, hairlines, spacing
- Desktop: 12 columns, 32px outer margin, 24px gutters, max content width 1600px (full-bleed allowed for type and Cortex).
- Tablet: 8 columns. Mobile: 4 columns, 16px margins, no horizontal scroll ever.
- **Exposed grid:** vertical 1px `--hairline` lines on every column, fixed to the viewport. Fade them to 0 behind product UI windows.
- **Crosshairs:** at section boundaries, a 1px `--rule` horizontal line with `+` markers (9px, `--neural-gray`) at column intersections (Vercel).
- Spacing scale (px): 4, 8, 12, 16, 24, 32, 48, 64, 96, 128, 192, 256. Sections breathe: min 160px vertical padding desktop, 96px mobile.

### 6.5 Shape & surfaces
- **Brutal layer:** radius 0. Borders 1px `--rule`. No shadows. Inverts on hover.
- **Product layer:** radius 8px (windows), 6px (controls), 1px `--slate-800` borders, background `--neural-dark`, inner top highlight `inset 0 1px 0 rgba(255,255,255,0.04)`. Window chrome: 3 dots (slate, not traffic-light colors) + breadcrumb in mono.
- **Organism layer:** no shapes, only light.

### 6.6 Components (brand layer)

**Primary button:** `[ GET EARLY ACCESS ↗ ]`, height 56px, padding 0 28px, bg `--neural-blue`, text white, Geist Mono 500 13px uppercase tracking 0.12em, radius 0. Hover: **instant** (0ms) invert to `--bone` bg / black text, arrow translates 4px ↗ over 200ms. Active: translateY(1px). Focus: 2px `--pulse` outline, 3px offset.

**Secondary button:** same metrics, transparent, 1px `--rule` border, text `--bone`. Hover: border `--bone`.

**Text link:** `--bone` with 1px underline at 30% opacity; hover underline 100% + `--pulse` color.

**Mono tag:** `[ SIMULATED DATA ]`, `[ ROADMAP ]`, mono-label in 1px `--rule` box, 4px 8px padding.

**Spec-sheet table:** two columns (key mono-label `--neural-gray` | value Geist 500 uppercase `--bone`), rows separated by 1px `--rule`, row height 48px.

**Glossary chip (plain mode):** unavoidable terms (BCI, EEG, VR/AR, Amplifier) get a dotted 1px underline; hover/focus shows a mono tooltip box (0 radius, `--neural-dark`, 1px `--rule`) with a one-line definition. Keyboard accessible.

**PLAIN ⇄ TECHNICAL switch:** segmented control, 0 radius, two mono labels, active segment filled `--neural-blue`. `role="switch"`, `aria-checked`. Lives in the nav (desktop) and in the mobile menu + floating at bottom-right on mobile.

**HUD status panel (fixed, bottom-left, desktop ≥1024px):** 220px wide, 1px `--rule` border, black 70% + backdrop blur 8px. Rows:
```
■ SECTOR      [04] PROTOCOL
  SCROLL          42.0%
  SIGNAL      ▮▮▮▯▯   ← driven by pointer velocity + simulated EEG
```
Small square `■` in `--neural-blue` blinks at 1Hz.

**LIVE indicator (top-right):** `● LIVE · SIMULATED` mono-label; dot in `--pulse` with a soft 2s pulse.

**Custom cursor (desktop, fine pointer only):** 20px crosshair (1px `--bone` lines) + mono readout to the right `X 0.42 · Y 0.18` (normalized viewport coords). States: over Cortex hit area → 64px ring + label `DISTURB`; over links/buttons → label `OPEN`; over code → `COPY`. Hidden when `prefers-reduced-motion` or touch.

---

## 7. Motion system

### 7.1 Principles
- **Organic vs mechanical.** The organism (particles, neurons, waves) moves with physics, noise and springs. The instrument (type, lines, labels) moves with hard, exact, eased cuts. Never animate the brutal layer "organically" and never move the organism linearly.
- Every animation tells the signal story (acquire → decode → actuate). No decorative motion.
- Motion responds to the visitor: pointer, scroll velocity, typing.

### 7.2 Tokens
| Token | Value |
|---|---|
| `ease-out-expo` | `cubic-bezier(0.16, 1, 0.3, 1)` (default for reveals) |
| `ease-in-out-quart` | `cubic-bezier(0.76, 0, 0.24, 1)` (masks, wipes, pinned transitions) |
| `snap` | 0ms (brutal hover inversions) |
| `dur-xs / s / m / l / xl` | 120 / 240 / 480 / 900 / 1400 ms |
| Stagger | 60–90ms between lines; 30ms between mono characters |

### 7.3 Catalog (implement as reusable primitives)
| Name | Behavior |
|---|---|
| `LineReveal` | Titles split into lines; each line in an `overflow:hidden` mask slides from `y:105%` to `0`, `dur-l`, expo-out, 80ms stagger. Triggered at 20% into viewport. |
| `Decode` | Mono labels scramble through `▮▯/\\_-01ABCDEF` glyphs and resolve left→right, `dur-m`. Also used for the PLAIN⇄TECHNICAL swap (350ms). |
| `RuleDraw` | Hairlines scaleX 0→1 from left, `dur-xl`, quart. Crosshairs fade in after. |
| `Counter` | Numbers tick to value with tabular-nums, `dur-l`. |
| `MaskWipe` | Hard rectangular clip-path wipe for product UI screen changes, `dur-m`, quart. |
| `Marquee` | Infinite horizontal scroll; base speed 40px/s; scroll velocity adds speed and a skewX up to ±6°. |
| `Typewriter` | Code/terminal lines type at 28–45ms per char with a block cursor `▍` blinking at 1Hz. |
| `Magnet` | Primary buttons pull toward cursor within 80px (max 6px). |

Smooth scroll: **Lenis** (`lerp: 0.1`, `smoothWheel: true`), synced to the R3F frame loop and to scroll-driven animations. Disable on reduced motion.

### 7.4 Preloader: "ACQUIRING SIGNAL" (≤1.6s)
Black screen. Center: mono `SILVIA // ACQUIRING SIGNAL` + counter `000 → 100`. Under it, a single 240px EEG line: flat, then three spikes, then a steady rhythm. At 100: **hard cut** (no fade) to the hero while the Cortex particles **assemble** from a random sphere into the brain over 1.4s (expo-out per particle with random 0–400ms delay). Skip on repeat visits in the same session (`sessionStorage`, wrapped in try/catch) and for reduced motion.

---

## 8. The Cortex: signature WebGL system

One persistent, full-viewport, transparent `<Canvas>` fixed behind the content (`position: fixed; inset: 0; z-index: 1; pointer-events: none`). Pointer events are read from `window`, not the canvas. Everything below is the technical recipe; follow it closely.

### 8.1 Architecture
- **GPGPU particles** with `GPUComputationRenderer` (`three/examples/jsm/misc/GPUComputationRenderer.js`): two float textures, `texturePosition` (xyz + `w = heat`) and `textureVelocity` (xyz + `w = seed`).
- Particle count by device tier (use `detect-gpu`):
  - High: 256×256 = **65,536**
  - Mid: 192×192 = 36,864
  - Low / mobile: 128×128 = **16,384**
- **Morph targets** are baked point clouds stored as `DataTexture`s of the same size. Shapes:
  `BRAIN`, `SIGNAL_RIBBON`, `CHAOS`, `BUS`, `WAVEFIELD`, `ROBOT_ARM`, `VR_HEADSET`, `NEURON`, `DUST`.
- Render with `THREE.Points` + custom `ShaderMaterial` (additive blending, `depthWrite: false`, size attenuation, soft round sprite computed in the fragment shader, no texture lookup).
- Post: `@react-three/postprocessing` `Bloom` (`mipmapBlur`, `luminanceThreshold 0.15`, `intensity 0.9`, `radius 0.7`) + very subtle `Noise` (opacity 0.04) for film grain. No chromatic aberration.

### 8.2 Baking the point clouds (build-time script)
`scripts/bake-points.mjs` (Node, run once, outputs `public/cortex/*.bin` as Float32Array xyz):
- Load GLB meshes with three's `GLTFLoader` (node-compatible build) and sample with `MeshSurfaceSampler` (`three/examples/jsm/math/MeshSurfaceSampler.js`), weighted by area.
- **Brain:** 80% surface samples + 20% interior volume samples (jitter surface points inward along the normal by 0–12% of the bounding radius) so it reads as *dust with depth*, not a shell. Bias 15% of samples toward the sulci (concave regions) to recreate the filament look of the Neurolyze brain.
- **Robot arm / VR headset:** surface samples only, plus 10% points along hard edges for a "technical drawing" crispness.
- **Neuron:** procedural, no model: soma = noisy sphere; 6–9 dendrites generated by a 3D L-system (branch angle 25–40°, 3–4 levels, radius tapering), axon = one long tapered curve; sample points along tubes with density ∝ radius.
- **Signal ribbon / bus / wavefield / chaos / dust:** procedural in the script (math only).
- Normalize every shape to a unit bounding sphere centered at origin; scale per chapter in the scene.

**3D model sourcing:** use only CC0 or CC-BY models (e.g., NIH 3D for the brain, Poly Pizza or Sketchfab CC-BY for the robot arm and VR headset). Record title, author, license and URL in `public/cortex/CREDITS.md` and credit CC-BY authors in the footer colophon.

### 8.3 Simulation (velocity shader)
Per particle, each frame:
```
target    = mix(targetA[uv], targetB[uv], uMorph)            // chapter morph
target   += curlNoise(target * 1.6 + uTime * 0.05) * uBreath  // idle breathing (uBreath ≈ 0.015)
spring    = (target - pos) * uStiffness                       // uStiffness ≈ 0.028 → reforms in ~1.2s
mouseDir  = pos - uMouseWorld
d         = length(mouseDir)
falloff   = 1.0 - smoothstep(0.0, uMouseRadius, d)            // uMouseRadius ≈ 0.22 of brain size
force     = normalize(mouseDir + curlNoise(pos*4.0)*0.6) * falloff * (uMouseStrength + uMouseSpeed * 2.5)
vel       = (vel + spring + force) * uDamping                 // uDamping ≈ 0.90
heat      = max(heat * 0.965, falloff * clamp(uMouseSpeed*4.0, 0.25, 1.0))
```
- `uMouseWorld`: pointer projected onto a camera-facing plane through the current shape's center (raycast against `THREE.Plane`). Smooth it (lerp 0.25).
- `uMouseSpeed`: smoothed pointer speed (normalized). Even a still cursor dissolves a little (`uMouseStrength` floor ≈ 0.004); fast swipes **explode** a channel through the brain, which then **heals**.
- Touch: drag disturbs exactly like a mouse; a tap fires a radial burst (strength ×2 for 300ms).
- **Morph transitions:** when a chapter changes, add a temporary turbulence boost (`uBreath` → 0.12 for 600ms) so particles visibly travel as a swarm, then settle.

### 8.4 Rendering (vertex/fragment)
- Size: `mix(1.2, 2.6, seed) * (1.0 + heat * 1.8)` px at DPR 1, attenuated by depth.
- Color ramp (by brightness `b` = depth light + pulse + heat):
  `--signal-deep #0B2A80 → --neural-blue #2563EB → --pulse #60A5FA → --glow #8AE4FB → --glow-core #EAF6FF`.
- **Neural pulses ("activity waves"):** up to 4 pulse origins on the current shape (uniform arrays `uPulseOrigin[4]`, `uPulseTime[4]`). A pulse is a thin expanding spherical shell: `pulse = exp(-pow((dist - (t*speed)) / width, 2.0))`. Points inside the shell brighten toward `--glow-core` and grow 40%. Fire a random pulse every 1.8–3.2s in the hero; fire on CTA keystrokes (§9.12); fire 3 rapid pulses on form success.
- Fresnel-like rim: brighten points whose (pre-baked) normal faces away from the camera, for the glowing outline seen in the references.
- Alpha: `0.55 + b * 0.45`, soft disc edge `smoothstep(0.5, 0.0, r)`.

### 8.5 Chapters (scroll-driven)
A `useChapter()` hook maps the active section to a target shape, transform and intensity. Transitions are scrubbed with scroll inside each section's entry zone (first 25% of the section) and eased with `ease-in-out-quart`.

| Section | Shape(s) | Placement (desktop) | Intensity |
|---|---|---|---|
| 00 Hero | `BRAIN` | Center-right, ~70vh tall, slow Y rotation (0.04 rad/s), tilts ±8° toward pointer | 100% |
| 01 Manifesto | `BRAIN` | Moves right edge, 55vh, 60% opacity | 60% |
| 02 The Signal | `BRAIN` → 35% of particles peel off into `SIGNAL_RIBBON` flowing left→right behind the SENSE → LEARN → ACT strip | Brain left, ribbon across | 80% |
| 03 The Problem | `CHAOS` (noisy cloud synced with tangled cables) → **flatline** (all particles collapse to a single horizontal line, 600ms, HUD SIGNAL reads `▯▯▯▯▯`) → `BUS` (one clean, flowing blue line) | Full width | 70% |
| 04 The Protocol | `WAVEFIELD` (8 horizontal lines with live wave displacement, one per EEG channel) | Behind the app window, full width | 30% (dimmed, it's background) |
| 05 Amplifiers | `ROBOT_ARM` (left half) + `VR_HEADSET` (right half): split particles 50/50 by index | Each centered in its half; hovered world gets +40% size/brightness and its shape scales 1.15 | 90% |
| 06–07 Compatibility, Developers | `DUST` (sparse grid-aligned dust drifting slowly) | Full viewport | 20% |
| 08 Use cases | `NEURON` (rotates slowly; dendrites twitch with pulses) | Right side | 80% |
| 09–10 Principles, Questions | `NEURON` → `DUST` | Drifts off | 30% |
| 11 Open Channel | `BRAIN` reassembles (particles converge from dust) | Center, behind the terminal | 100% |

The ROBOT_ARM shape is **articulated in the shader**: rotate the points of each segment group (store a segment id in the target texture's `w`) by small oscillating angles so the arm "moves" while idle; on Physical-world hover, it performs a slow reach.

### 8.6 Performance & fallbacks
- Lazy-load the Cortex chunk with `next/dynamic` (`ssr: false`) after first paint; the page must look complete without it.
- DPR clamp `[1, 1.5]`; `PerformanceMonitor` from drei: drop tier on sustained <45fps, raise on >58fps.
- Pause simulation when the tab is hidden; slow simulation to 30Hz in low-intensity chapters (≤30%).
- **Fallback poster** (`public/cortex/brain-poster.avif`, rendered from the real scene at 2560×1600): shown when WebGL2 is unavailable, when `prefers-reduced-motion: reduce`, and as the LCP-safe placeholder before the canvas mounts (crossfade 400ms when ready).

### 8.7 Simulated EEG generator (shared)
`lib/eeg.ts` produces believable multichannel EEG for the HUD, the Protocol app and the WAVEFIELD:
- Per channel: sum of oscillators: delta 1–3Hz, theta 4–7Hz, **alpha 8–12Hz** (dominant, waxing/waning envelope), beta 13–30Hz small; + pink noise; amplitude ±40µV equivalent.
- Occasional **eye-blink artifacts** on frontal channels (large slow bump, every 4–9s).
- **Event-related changes:** when a "LEFT"/"RIGHT" marker fires in the Protocol, suppress alpha/beta (mu rhythm) on the opposite motor channel (C4 for LEFT, C3 for RIGHT) for 1.5s. Experts will notice; that's the point.
- Render with Canvas2D (devicePixelRatio aware), 60fps, scrolling right→left. Always labeled `[ SIMULATED ]`.

---

## 9. Page, section by section

Each section lists: **Purpose · Layout · Copy (Plain / Technical) · Visual & interaction · Acceptance.** Copy in `{plain | technical}` pairs lives in `content/copy.ts`; where only one version is given, it is shared.

### 9.0 NAV
- Desktop: left `SILVIA` wordmark (Switzer 900, 22px). Center links (mono-label): `HOW IT WORKS · AMPLIFIERS · DEVELOPERS · FAQ`. Right: `[ PLAIN | TECHNICAL ]` switch + primary button `[ GET EARLY ACCESS ↗ ]` (compact, 40px).
- Background transparent; after 80px scroll becomes black 70% + blur 12px + bottom 1px `--rule`.
- Mobile: wordmark + `[ MENU ]` mono button → full-screen black menu with giant Switzer links (`display-l`), the switch, and the CTA.

### 9.1 [ 00 ] HERO
**Purpose:** instant wonder + instant clarity in under 5 seconds.

**Layout (desktop):**
- Top-left HUD block (mono-label, 3 lines):
  ```
  [ SILVIA // CORTEX_001 ]
  CH 08 · 256 HZ · SIMULATED
  THE PLATFORM BETWEEN MINDS AND MACHINES.
  ```
- **Depth sandwich:** `BRAIN IN.` (display-xxl, `--bone`) on layer z=2 in front of the canvas, top-left aligned. `WORLD OUT.` (display-xxl, `--slate-500` → turns `--bone` where particles pass behind/through, via the additive glow) on layer z=0 behind the canvas, bottom-right aligned. The brain sits between them.
- Bottom-left: lead paragraph (body-l, max 46ch) + two buttons.
- Bottom-center: mono hint `MOVE YOUR CURSOR THROUGH THE BRAIN ↘` (mobile: `TOUCH THE BRAIN`). Fades out after first disturbance.
- Bottom ticker (mono-label): `PROTOCOL ↘ CONNECT · PREPARE · TRAIN · AMPLIFY · ITERATE`.

**Copy:**
- H1: **BRAIN IN. / WORLD OUT.**
- Lead `{plain}`: "Silvia is one place to connect brain-sensing headsets, teach software what a person's signals mean, and use them to move robots and virtual worlds."
- Lead `{technical}`: "A hardware-agnostic platform for brain-computer interfaces. Ingest signals from any supported headset, train per-user decoders, and route outputs to robotics and XR in real time."
- Buttons: `[ GET EARLY ACCESS ↗ ]` · `[ SEE HOW IT WORKS ↓ ]`

**Interaction:** Cortex BRAIN full intensity, pointer disturbance, random neural pulses, subtle pointer tilt. Headline lines `LineReveal` after the preloader cut (BRAIN IN. first, WORLD OUT. 150ms later).

**Acceptance:** H1 is real text (LCP), legible over the brain at all widths; the brain disintegrates and fully reforms within ~1.5s after the cursor leaves.

### 9.2 [ 01 ] // MANIFESTO
**Purpose:** say what Silvia is in one unforgettable statement.

**Layout:** 12-col. Left (cols 1–4): spec-sheet table. Right (cols 6–12): giant statement (display-l → display-xl), then a short paragraph.

**Spec sheet** (shared copy, values change in technical mode where noted):
| KEY | Plain value | Technical value |
|---|---|---|
| PRODUCT | BRAIN-COMPUTER INTERFACE PLATFORM | BCI DEVELOPER PLATFORM |
| INPUT | HEADSETS FROM ANY BRAND | EEG · BIOSENSING · MULTI-VENDOR |
| OUTPUT | ROBOTS · VR · AR · APPS | ROS 2 · UNITY · UNREAL · WEBXR · API |
| METHOD | CONNECT → TRAIN → AMPLIFY | INGEST → DECODE → ROUTE |
| STANDARDS | OPEN, NOT LOCKED IN | LSL · BRAINFLOW · MNE · PYTORCH |
| STATUS | EARLY ACCESS · OPEN | EARLY ACCESS · OPEN |

**Statement:** **WE DON'T MAKE THE HEADSET. / WE MAKE EVERYTHING / *BETWEEN* THE BRAIN / AND THE WORLD.** (BETWEEN in Neural Blue italic, last line `--slate-500`).

**Paragraph `{plain}`:** "Brain-sensing headsets already exist. What's missing is the part in the middle: the software that makes any headset talk to any machine. That's Silvia."
**Paragraph `{technical}`:** "Silvia is the neutral middleware layer between neurotech hardware and applications: device abstraction, synchronization, training infrastructure and output APIs, with no hardware lock-in."

**Acceptance:** table rows `Decode` in sequence; statement uses `LineReveal`; reads perfectly on mobile (table stacks above statement).

### 9.3 [ 02 ] // THE_SIGNAL: what is a BCI?
**Purpose:** teach a total beginner what a BCI is in 20 seconds. This section makes the page "understandable by anyone".

**Title:** **YOUR BRAIN / IS ALREADY / TALKING.**

**Lead `{plain}`:** "Every time you think about moving your hand, your brain sends out tiny electrical signals. A brain-computer interface (BCI) is a headset that picks up those signals and turns them into commands a machine can follow. No surgery. No mind reading. Just patterns, learned with practice."
**Lead `{technical}`:** "Non-invasive BCIs record electrical brain activity (EEG) from the scalp. Task-related patterns, such as motor imagery, are detected by a trained decoder and mapped to discrete or continuous control signals."

**Three-step strip** (3 columns, giant outline numbers, the SIGNAL_RIBBON flows through them):
| # | Plain | Technical |
|---|---|---|
| 01 | **SENSE**: A headset picks up brain signals. | **ACQUIRE**: Multi-channel EEG, timestamped and synchronized. |
| 02 | **LEARN**: Software learns what a person's patterns mean. | **DECODE**: Filtering, feature extraction, per-user classification. |
| 03 | **ACT**: Something moves: a robot, or a virtual world. | **ACTUATE**: Commands streamed to robotics and XR endpoints. |

Each column has a micro-visual drawn in SVG/Canvas: (01) a tiny headset outline with 8 electrode dots lighting in sequence; (02) a wavy line resolving into a clean square wave; (03) a cursor-arrow becoming a robot gripper (morphing SVG path).

**Glossary chips active here:** BCI, EEG (technical), "headset".

**Acceptance:** a non-technical reader can explain BCI after this section (test with 3 people for the UX course).

### 9.4 [ 03 ] // THE_PROBLEM: the Untangle
**Purpose:** make the pain visible and a little funny, then resolve it.

**Title:** **EVERY TEAM / REBUILDS THE / SAME MACHINE.**

**Lead `{plain}`:** "Every headset speaks its own language. So every lab, startup and clinic builds the same plumbing again: capturing signals, syncing them, cleaning them, training models, wiring them to a robot or a game. By the time anyone tests an idea, the setup has eaten the calendar."
**Lead `{technical}`:** "BCI development is fragmented. Acquisition, synchronization, preprocessing and deployment layers are rebuilt per headset, per experiment and per application, raising cost and slowing every iteration."

**The visual (pinned, ~250vh of scroll):**
1. Left column: 5 headset logos (from §11 IN). Right column: 5 Amplifier logos (from §11 OUT).
2. Between them: **25 tangled SVG cables** (hand-drawn-feeling cubic paths, 1px `--neural-gray`, some dashed), each labeled in mono-label with a ridiculous custom-script filename that follows the path:
   `muse_to_unity_v3_FINAL.py` · `sync_fix_dont_touch.m` · `ros_bridge_old/` · `quest_eeg_hack(2).cs` · `timestamps_WHY.ipynb` · `cyton_reader_jorge.py` · `notch_50_or_60??.py` · `unity_socket_temp_temp.cs` · `train_v12_really_final.py` · `arm_control_DO_NOT_RUN.py` … (write 25).
   Cables jitter slightly (noise), the Cortex shows `CHAOS`.
3. A counter in mono: `5 HEADSETS × 5 AMPLIFIERS = 25 CUSTOM BRIDGES`.
4. **Flatline beat:** at 60% scroll, everything freezes, the HUD SIGNAL reads `▯▯▯▯▯`, the Cortex collapses into a flat line, the cursor readout shows `NO SIGNAL`. Hold 600ms of scroll.
5. **Resolution:** all 25 cables retract into a single clean horizontal blue bus labeled `SILVIA` in the center (the Cortex becomes `BUS`); counter rewrites (Decode) to `5 + 5 = 10 CONNECTIONS. BUILT ONCE.`

**Caption under resolution `{plain}`:** "Connect each headset once. Connect each machine once. Silvia handles everything in between."
**Caption `{technical}`:** "N × M point-to-point integrations become N + M adapters behind one common interface."

**Acceptance:** without reading anything, a viewer understands "mess → one clean thing". Reduced motion: show the before/after as two static frames side by side.

### 9.5 [ 04 ] // THE_PROTOCOL: five steps, one place
**Purpose:** prove it's real software (Vercel layer). Show the workflow like a product tour.

**Title:** **FIVE STEPS. / ONE PLACE.**

**Layout (desktop, pinned ~500vh):** left column (cols 1–4): the five steps as a vertical list; the active step expands (display-l name + description), inactive steps are mono-label rows. Right (cols 5–12): one **Silvia app window** (product layer, 8px radius) whose content changes per step with `MaskWipe`. A step progress rail (5 segments) above the window. Cortex `WAVEFIELD` dimmed behind.

**Steps copy:**
| Step | Plain | Technical |
|---|---|---|
| **01 CONNECT** | Put on any supported headset. Silvia recognizes it and checks the signal is good. | Auto-discovery for supported EEG and biosensing devices. Unified device model, channel metadata, impedance and signal-quality checks. |
| **02 PREPARE** | Watch brain signals live, record sessions, keep everything organized. | Real-time stream viewer, session and marker management, filtering, artifact rejection, versioned datasets. |
| **03 TRAIN** | Teach Silvia what each pattern means for one person, like "imagine moving left". | Calibration protocols, preprocessing pipelines, decoder training, cross-validation and per-user adaptation. |
| **04 AMPLIFY** | Send the result to an Amplifier: a robot in the physical world, or an experience in the digital one. | Route decoder outputs to physical and digital endpoints through SDKs and APIs: ROS 2, Unity, Unreal, WebXR, WebSocket. |
| **05 TEST & ITERATE** | Try it, see what happened, adjust, try again. Every run is saved. | Logged experiment runs with latency and accuracy, side-by-side comparison, one-click retraining. |

**App window screens:** see §10 for exact content.

**Mobile:** no pinning. Five stacked blocks, each with its step copy and its app screen (static frame with light live animation).

**Acceptance:** each screen looks like a real product screenshot at a glance, every screen shows `[ SIMULATED DATA ]`, step changes are instant and crisp (no fades).

### 9.6 [ 05 ] // AMPLIFIERS: two worlds
**Purpose:** the "wow, that's what it's for" moment. Introduce *Amplifiers* in plain words.

**Title:** **TWO WORLDS. / ONE *MIND*.**

**Intro `{plain}`:** "We call the things Silvia controls **Amplifiers**, because they amplify what a person can do with a thought. They live in two worlds."
**Intro `{technical}`:** "Amplifiers are output endpoints: physical actuators and digital environments that consume decoder outputs through Silvia's SDKs and APIs."

**Layout:** full-viewport split, two halves divided by a 1px `--rule` vertical line with crosshairs. Each half: mono header, giant title, Cortex shape, short copy, logo row (from §11). Hovering (or tapping on mobile) a half makes it expand to 70% width (flex-grow, 700ms quart), its particle shape scales up and brightens, the other half dims to 40%.

| | **PHYSICAL WORLD** | **DIGITAL WORLD** |
|---|---|---|
| Header | `[ A.01 ] // PHYSICAL_WORLD` | `[ A.02 ] // DIGITAL_WORLD` |
| Title | **ROBOTS. ARMS. / EXOSKELETONS.** | **VR. AR. / WHOLE WORLDS.** |
| Plain | Move a robot arm, guide a mobile robot, or drive an assistive device, with a person always in control. | Walk, grab and play inside virtual worlds, for research, training or rehabilitation. |
| Technical | ROS 2 nodes and robot teleoperation endpoints with confidence gating, rate limiting and human override. | Unity, Unreal and WebXR SDKs. XR as output *and* stimulus, with synchronized event markers. |
| Cortex | `ROBOT_ARM` (idle articulation, reaches on hover) | `VR_HEADSET` (slow rotation, a small particle "world" orbiting it) |
| Logos | ROS 2 · Universal Robots · Franka Robotics · Kinova · Unitree | Unity · Unreal Engine · WebXR · Meta Quest · Apple Vision Pro · PICO |

**Acceptance:** "Amplifiers" is defined in plain words before it's used anywhere else; both halves readable at 375px (stacked, tap to expand).

### 9.7 [ 06 ] // COMPATIBILITY: any headset, one language
**Purpose:** realism and ecosystem credibility.

**Title:** **ANY HEADSET. / ONE LANGUAGE.**

**Lead `{plain}`:** "Silvia is being built to work with the headsets, tools and machines researchers already use, so nobody has to start from zero."
**Lead `{technical}`:** "Designed around open standards and existing SDKs, so your current hardware, data formats and tooling keep working."

**Layout:** a brutalist **spec table** across 12 columns with three bands: `[ IN ] HEADSETS` · `[ CORE ] OPEN STANDARDS` · `[ OUT ] AMPLIFIERS`. Each band is a row of logo cells (equal width, 1px `--rule` grid, 120px tall). Logos monochrome `--bone` at 55% opacity; hover → 100% + cell background `--neural-dark` + a mono caption appears (e.g., `MUSE S · 4 CH · 256 HZ`). Band header in mono-label with a status tag: `[ DESIGNED TO WORK WITH ]`.

Footnote (body-s, `--neural-gray`): "Integrations in development. Silvia is an independent project and is not affiliated with or endorsed by these companies. All trademarks belong to their owners."

**Acceptance:** zero redrawn logos; every logo comes from an official source (§11); grid holds at every breakpoint (mobile: 2 columns per band).

### 9.8 [ 07 ] // DEVELOPERS
**Purpose:** let engineers feel the developer experience. Let non-coders see "how short it gets".

**Title:** **FROM HEADSET / TO ROBOT IN / FIVE LINES.**

**Lead `{plain}`:** "If you write code, this is how short it gets. If you don't, this is all the work your team gets to skip."
**Lead `{technical}`:** "Python and TypeScript SDKs, a CLI and real-time APIs. Same five calls, any headset, any Amplifier."

**Layout:** left (cols 1–5) lead + feature list; right (cols 6–12) a code window (product layer) with tabs `PYTHON · TYPESCRIPT · CLI` and a live output pane below it. Code types itself once on first view (`Typewriter`), then is static and copyable (`COPY` cursor state + a copy button → `COPIED ✓` in mono).

**Python:**
```python
import silvia

headset = silvia.connect("muse-s")                       # any supported headset
session = headset.record(minutes=5, task="left-vs-right")
decoder = silvia.train(session, model="motor-imagery")
decoder.amplify(to="ros2://robot-arm/gripper")           # or "xr://quest/hand"
```

**TypeScript:**
```ts
import { connect, train } from "@silvia/sdk";

const headset = await connect("openbci-cyton");
const session = await headset.record({ minutes: 5, task: "left-vs-right" });
const decoder = await train(session, { model: "motor-imagery" });
await decoder.amplify({ to: "xr://webxr/hand" });
```

**CLI:**
```bash
$ npx silvia init
$ silvia connect --device muse-s
✓ Muse S connected · 4 ch · 256 Hz · signal quality: good
$ silvia train --task motor-imagery
✓ decoder v3 trained · ready
$ silvia amplify --to ros2://robot-arm/gripper
● streaming · press ⌃C to stop
```

**Live output pane** (mono-data, streams after typing ends, labeled `[ SIMULATED ]`):
```
14:02:11.204  LEFT    conf 0.86  → gripper.rotate(-15°)
14:02:12.871  REST    conf 0.74  → hold
14:02:13.402  RIGHT   conf 0.81  → gripper.rotate(+15°)
```

**Feature list** (mono-label keys + body-s):
- `SDKS`: Python · TypeScript · C# for Unity
- `CLI`: init, connect, record, train, amplify
- `STREAMS`: real-time over WebSocket
- `FORMATS`: works with LSL, BrainFlow and MNE data
- `SAFETY`: confidence gates, rate limits, human override

> API names above are **illustrative** for the landing page; keep them consistent everywhere on the page.

**Acceptance:** code is real text (selectable, copyable), syntax-highlighted with a custom theme built only from the palette (keywords `--pulse`, strings `--glow`, comments `--neural-gray` italic, functions `--bone`).

### 9.9 [ 08 ] // USE_CASES
**Purpose:** humanize; show three equal paths.

**Title:** **BUILT FOR / THE PEOPLE / BUILDING IT.**

**Layout:** three full-width rows (brutal accordion). Each row: giant outline number, title, one-line hook, mono tags. Hover/focus expands the row (height + body copy + a small visual). Cortex `NEURON` lives on the right and fires a pulse each time a row opens.

| # | Title | Hook | Plain body | Technical body | Tags |
|---|---|---|---|---|---|
| 01 | **RESEARCH LABS** | Run the study, not the setup. | Use different headsets in the same study, keep every session organized, and repeat experiments without starting over. | Multi-device studies, versioned sessions and datasets, reproducible pipelines, exportable results. | `NEUROSCIENCE · HCI · PSYCHOLOGY` |
| 02 | **REHAB IN XR** | Practice movement in virtual worlds. | Rehabilitation teams can design guided exercises in VR that respond to a person's brain signals, and see progress session by session. | Closed-loop XR training protocols with synchronized stimuli, per-session metrics and adaptive difficulty. | `NEUROREHAB · XR · RESEARCH` |
| 03 | **ROBOTICS** | Move machines with intention. | Prototype robot arms and assistive devices controlled by brain signals, with a person always able to stop or correct them. | BCI-driven teleoperation and assistive control prototypes over ROS 2, with confidence gating and human-in-the-loop override. | `ROBOTICS · ASSISTIVE TECH · HRI` |

Row 02 carries a small persistent note (body-s): "Silvia is a research and development tool, not a medical device."

### 9.10 MARQUEE BAND
Two rows, full-bleed, Switzer 800 uppercase `display-l`:
- Row 1 (→, `--bone`): `ANY HEADSET ▪ ANY ROBOT ▪ ANY WORLD ▪ OPEN STANDARDS ▪ HUMAN IN THE LOOP ▪`
- Row 2 (←, `--slate-500`, italic): `CONNECT ▪ PREPARE ▪ TRAIN ▪ AMPLIFY ▪ ITERATE ▪`
`▪` separators in `--neural-blue`. Speed and skew react to scroll velocity.

### 9.11 [ 09 ] // PRINCIPLES
**Title:** **HONEST / BY *DESIGN*.**

Four columns (mobile: stacked), each: mono code, display-m title, one sentence.
| Code | Title | Sentence |
|---|---|---|
| `T.01` | HARDWARE-NEUTRAL | We don't sell headsets. We make all of them work together. |
| `T.02` | OPEN STANDARDS | Built on tools the research community already trusts. |
| `T.03` | HUMAN IN THE LOOP | A person can always pause, correct or override. |
| `T.04` | NO MAGIC | No mind reading. No miracle claims. Just signals, models and results you can inspect. |

### 9.12 [ 10 ] // QUESTIONS: terminal FAQ
**Title:** **QUESTIONS / ANSWERED.**

**Layout:** left: title + `▸ hello@silvia.[TBD]` (placeholder). Right: a terminal block `~/SILVIA $ cat FAQ.md ▍` followed by an accordion (brutal, 0 radius, `+`/`−` toggles, rows 64px). Answers always plain (no technical variant needed).

| Q | A |
|---|---|
| Do I need surgery? | No. Silvia works with headsets you wear, like a cap or a headband. |
| Can Silvia read my thoughts? | No. It only learns specific patterns a person practices on purpose, like imagining moving their left hand. Nothing else. |
| Is Silvia a medical device? | No. Today it's a tool for research and development teams. Any clinical use would come later, with the right approvals. |
| Which headsets will work? | We're designing Silvia for the most common research and consumer EEG headsets. Early-access members help decide which come first. |
| Do I need to know how to code? | To build new integrations, yes. To run sessions and studies, Silvia's interface is designed for non-coders too. |
| When can I try it? | Silvia is in early development. Join early access and you'll hear first. |

### 9.13 [ 11 ] // OPEN_CHANNEL: early access
**Purpose:** convert. Make signing up feel like plugging in.

**Title:** **BE FIRST / TO *CONNECT*.**
**Lead:** "Silvia is in early development. Leave your email and we'll open the channel when it's ready. Brutal honesty, both directions."

**Terminal form** (product layer window, Geist Mono, real `<form>` underneath):
```
SILVIA/SHELL · V0.1 · SESSION 0x5F1A
$ silvia request-access
> email:  ▍
> i am a: [ RESEARCHER ] [ DEVELOPER ] [ CLINICIAN / REHAB ] [ ROBOTICS ] [ XR ] [ STUDENT ] [ JUST CURIOUS ]
> what would you build? (optional) ▍
$ [ ENTER ↵ ]
```
- Role chips are a single-select radio group styled as mono chips (selected = Neural Blue fill).
- **Every keystroke fires a neural pulse** through the reassembled brain behind the terminal (throttle 1 per 80ms).
- Submit states (printed as terminal lines, `Decode` in):
  - Loading: `> transmitting… ▮▮▯▯▯`
  - Success: `> access requested · signal locked · we'll write to you first.` + 3 rapid pulses + the brain brightens to 100% for 1s.
  - Invalid email: `[ ! ] that email doesn't parse. try again.`
  - Server error: `[ ! ] channel dropped. your data wasn't sent. try again in a moment.`
- Small print: "We'll only email you about Silvia. Unsubscribe anytime."

**Backend:** `POST /api/early-access` (Next.js Route Handler) with zod validation, honeypot field, basic rate limit. **Storage is decided at build time**: provision a real store through the Vercel Marketplace (no mock in production). Track `cta_click`, `mode_toggle`, `early_access_submit` with Vercel Web Analytics custom events (useful UX-course data).

### 9.14 FOOTER
- Full-bleed giant wordmark **SILVIA.** (Switzer 900, ~22vw, `--bone`, blue period), clipped by the bottom of the viewport.
- Columns (mono-label headers): `[ NAVIGATE ]` (section links) · `[ CHANNELS ]` (email placeholder, LinkedIn) · `[ STATUS ]` `EARLY DEVELOPMENT · ACCEPTING EARLY ACCESS` · `[ COLOPHON ]` `NEXT.JS · R3F · CUSTOM GLSL · ZERO TEMPLATES` + 3D model credits.
- Bottom line: `© 2026 SILVIA` · `RETURN TO TOP ↗`.

---

## 10. Product UI mocks (The Protocol app window)

All built in HTML/CSS/SVG/Canvas (never screenshots). Product layer styling (§6.5). Window chrome: 3 slate dots · breadcrumb `silvia / motor-imagery-study / session-014` (mono) · right: `[ SIMULATED DATA ]` tag. Left sidebar (icons + labels): Devices · Sessions · Models · Amplifiers · Runs (active item reflects the step).

Use **real device specs** for realism:
| Device | Channels | Rate |
|---|---|---|
| Muse S (Interaxon) | 4 (TP9, AF7, AF8, TP10) | 256 Hz |
| OpenBCI Cyton | 8 | 250 Hz |
| Neurosity Crown | 8 | 256 Hz |
| Emotiv EPOC X | 14 | 128/256 Hz |

**Screen 01 · CONNECT: Devices**
- Table: device name + brand logo (small), channels, sample rate, status (`● CONNECTED` in `--pulse`, `○ PAIRING…` animated, `— OFFLINE` gray).
- Selected device panel: head diagram (top view, SVG) with electrode dots colored by signal quality (blue = good, `--slate-500` = poor), a quality bar per channel, button `Run signal check`.
- Live: dots flicker subtly; one device flips from PAIRING to CONNECTED while the step is active.

**Screen 02 · PREPARE: Live stream**
- 8-channel EEG viewer (from `lib/eeg.ts`), channel labels for a motor-imagery montage: `FC3 FC4 C3 Cz C4 CP3 CPz CP4`.
- Toolbar toggles: `Bandpass 1–40 Hz ✓` `Notch 50 Hz ✓` `Artifact rejection ✓`.
- Timeline with event markers (`LEFT`, `RIGHT`, `REST` flags) being dropped live; a blink artifact gets highlighted and auto-flagged `ARTIFACT`.
- Side list: Sessions (`session-012 · 05:00`, `session-013 · 05:00`, `session-014 · recording ●`).

**Screen 03 · TRAIN: Model**
- Header: `decoder · motor-imagery · v3`.
- Pipeline chips: `Bandpass → CSP → LDA` (classic motor-imagery pipeline; experts will recognize it).
- Training curve drawing over time (accuracy rising and plateauing), fold dots for 5-fold cross-validation, a 2×2 confusion matrix (LEFT/RIGHT) filling in.
- Footer: `Cross-validated accuracy 0.81 · simulated` + button `Deploy to Amplifier →`.

**Screen 04 · AMPLIFY: Routing**
- Node graph: `[ decoder v3 ]` → two output routes:
  - `LEFT / RIGHT → ros2://robot-arm/gripper` (Physical World tag)
  - `LEFT / RIGHT → xr://quest/hand.grip` (Digital World tag)
- Each edge animates small traveling dots when a prediction fires.
- Safety panel: `Confidence gate > 0.70 ✓` `Rate limit 4 cmd/s ✓` `Human override: ARMED`.

**Screen 05 · TEST & ITERATE: Runs**
- Run log (terminal list, mono): `run-013 · 12 trials · 9 hits`, `run-014 · 12 trials · 11 hits`.
- Compare card: run-013 vs run-014 (two small bar charts: hit rate, mean latency in ms). Values clearly simulated.
- Button `Retrain with run-014 →` that pulses once.

Charts follow the palette only: lines `--pulse`, fills `--neural-blue` at 20%, grid `--slate-800`, labels mono-data `--neural-gray`.

---

## 11. Real brands: logo wall & sourcing

The owner wants this **as real as possible**: use real logos.

| Band | Brands |
|---|---|
| **IN · Headsets** | OpenBCI · Emotiv · Muse (Interaxon) · Neurosity · g.tec · Brain Products · Wearable Sensing · BrainBit |
| **CORE · Open standards & tools** | Lab Streaming Layer (LSL) · BrainFlow · MNE-Python · Timeflux · PyTorch · Python |
| **OUT · Physical World** | ROS 2 · Universal Robots · Franka Robotics · Kinova · Unitree |
| **OUT · Digital World** | Unity · Unreal Engine · WebXR · Meta Quest · Apple Vision Pro · PICO |

Sourcing rules:
1. Get SVGs from each brand's official press / media kit; use **Simple Icons** (simpleicons.org, CC0) when the brand is there.
2. If no official vector exists (e.g., some open-source projects), set the name as a **text wordmark** in Geist Mono 500 uppercase. **Never redraw or approximate a logo.**
3. Store in `public/logos/{in,core,physical,digital}/<brand>.svg`, normalized to a 32px cap height, single color (`currentColor`), so they theme to `--bone`.
4. Always label bands `[ DESIGNED TO WORK WITH ]` and keep the footnote from §9.7. Never use the words "partners", "trusted by" or "customers".

---

## 12. Copy bank (microcopy)

- Nav CTA: `GET EARLY ACCESS ↗`
- Hero hint: `MOVE YOUR CURSOR THROUGH THE BRAIN ↘` / mobile `TOUCH THE BRAIN`
- Switch labels: `PLAIN` / `TECHNICAL`; tooltip: "Rewrite this page for engineers" / "Rewrite this page in plain words"
- HUD sectors: `[00] INDEX`, `[01] MANIFESTO`, `[02] SIGNAL`, `[03] PROBLEM`, `[04] PROTOCOL`, `[05] AMPLIFIERS`, `[06] COMPAT`, `[07] DEVELOPERS`, `[08] USE CASES`, `[09] PRINCIPLES`, `[10] FAQ`, `[11] CHANNEL`
- Cursor labels: `DISTURB` · `OPEN` · `COPY` · `NO SIGNAL` (flatline)
- Copy button: `COPY` → `COPIED ✓`
- Return to top: `RETURN TO TOP ↗`
- 404 page (bonus): giant **NO / SIGNAL.** + "This page flatlined." + `[ BACK TO SILVIA ↗ ]`

**Alternate hero headlines** (for A/B or the UX course; keep H1 = BRAIN IN. WORLD OUT. by default):
- THOUGHT IN. / MOTION OUT.
- THE PLATFORM / BETWEEN MINDS / AND MACHINES.
- ANY HEADSET. / ANY MACHINE. / ONE MIND.

**Meta:**
- Title: `Silvia: the platform between minds and machines`
- Description: "Connect brain-sensing headsets, train models that understand a person's signals, and use them to move robots and virtual worlds. Join early access."
- OG image (1200×630, generated with `next/og`): black, `BRAIN IN. / WORLD OUT.` in Switzer 900, the brain poster on the right, `SILVIA.` bottom-left, `[ EARLY ACCESS ]` tag.

---

## 13. Tech stack & project structure

| Concern | Choice |
|---|---|
| Framework | Next.js 16, App Router, TypeScript, React 19, Turbopack |
| Styling | Tailwind CSS v4 with `@theme` tokens from §6; CSS variables as the source of truth |
| 3D | `three`, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`, custom GLSL (Ashima simplex/curl noise) |
| GPU tier | `detect-gpu` |
| Motion | `motion` (Motion for React, formerly Framer Motion) for DOM; scroll progress via `useScroll`; Lenis for smooth scroll |
| Fonts | `next/font/local` (Switzer woff2), `next/font/google` (Geist, Geist Mono) |
| Forms | Route Handler + `zod`; storage via a Vercel Marketplace integration |
| Analytics | Vercel Web Analytics (custom events) |
| Hosting | Vercel |

```
app/
  layout.tsx            # fonts, metadata, Lenis provider, ModeProvider, fixed chrome
  page.tsx              # sections in order
  not-found.tsx         # NO SIGNAL.
  opengraph-image.tsx
  api/early-access/route.ts
components/
  chrome/               # Nav, ModeSwitch, HudPanel, LiveIndicator, Cursor, ReturnToTop, Preloader
  sections/             # Hero, Manifesto, Signal, Problem, Protocol, Amplifiers, Compatibility,
                        # Developers, UseCases, Marquee, Principles, Questions, OpenChannel, Footer
  product/              # AppWindow, DevicesScreen, StreamScreen, TrainScreen, AmplifyScreen, RunsScreen, CodeWindow
  ui/                   # Button, MonoTag, SpecTable, GlossaryChip, LineReveal, Decode, RuleDraw, Marquee
  cortex/               # CortexCanvas, Simulation (GPGPU), ParticlesMaterial, shaders/*.glsl, useChapter, targets.ts
lib/
  eeg.ts                # simulated EEG generator
  mode.tsx              # PLAIN/TECHNICAL context (+ ?mode=technical URL param, localStorage in try/catch)
  analytics.ts
content/
  copy.ts               # every string, { plain, technical } pairs
  brands.ts             # logo wall data
public/
  cortex/*.bin, brain-poster.avif, CREDITS.md
  logos/{in,core,physical,digital}/*.svg
  fonts/switzer/*.woff2
scripts/
  bake-points.mjs
```

**Content model rule:** no user-facing string is hardcoded in components. Everything comes from `content/copy.ts`:
```ts
type Copy = string | { plain: string; technical: string };
```
`useCopy(key)` returns the right variant for the current mode. The switch defaults to `plain`, accepts `?mode=technical`, and remembers the choice in `localStorage` (wrapped in try/catch; the page must work without it).

---

## 14. Responsive behavior

| Breakpoint | Key changes |
|---|---|
| ≥1440 | Reference design. HUD panel, custom cursor, full particle tier. |
| 1024–1439 | Same layout, display sizes scale fluidly, HUD panel stays. |
| 768–1023 | 8 cols. HUD panel hidden (LIVE indicator stays). Protocol still pinned but app window full width under the step list. |
| <768 | 4 cols, 16px margins, no horizontal scroll. Cortex low tier, centered behind the hero headline at 70% opacity. No pinning anywhere: Untangle becomes before/after frames, Protocol becomes stacked steps, Amplifiers stack vertically with tap-to-expand. Switch floats bottom-right. Custom cursor off; touch disturbs particles. |

Hero on mobile: `BRAIN IN.` top, brain middle, `WORLD OUT.` below it, lead + buttons at the bottom, all within `100svh`.

---

## 15. Accessibility

- One `h1` (hero). Sections are `<section aria-labelledby>`, real `h2`s.
- All text is real DOM text. Canvas is `aria-hidden="true"`.
- Contrast: body text ≥ 4.5:1 on black (`--slate-300`, `--bone`, `--neural-gray` all pass). `--slate-500` only for display-size text (≥ 32px bold, 3:1 rule).
- `prefers-reduced-motion: reduce` → no preloader, no Lenis, no pinning, no particle simulation (static poster), reveals become instant, marquee stops, typewriter shows final text.
- No flashing content (>3 flashes/s) anywhere; neural pulses are soft brightness waves.
- Keyboard: everything reachable; visible focus (2px `--pulse` outline, 3px offset); accordion and use-case rows are buttons with `aria-expanded`; switch is `role="switch"`; glossary chips open on focus.
- Form: real labels (visually styled as terminal prompts), `aria-live="polite"` for terminal status lines, errors linked with `aria-describedby`.
- Logos have `alt` with the brand name; decorative SVGs `aria-hidden`.

---

## 16. Performance budgets

| Metric | Target |
|---|---|
| LCP (hero H1) | < 2.0s on desktop / < 2.8s on mid mobile (4G) |
| CLS | 0 |
| INP | < 150ms |
| Initial JS (excluding Cortex chunk) | < 200 KB gzip |
| Cortex chunk + point clouds | < 1.2 MB total, loaded after first paint |
| Frame rate | 60fps desktop, ≥ 30fps mid mobile |
| Lighthouse (mobile) | Performance ≥ 85, Accessibility ≥ 95, Best Practices ≥ 95, SEO 100 |

Fonts: preload Switzer 900 and Geist 400 only; `font-display: swap` with size-adjusted fallbacks to avoid layout shift.

---

## 17. Build order (for the agent)

Work in this order. **The page must be complete, beautiful and usable after phase 2, before any WebGL exists.**

1. **Foundation:** scaffold Next.js, tokens (§6), fonts, exposed grid, crosshair rules, `content/copy.ts`, ModeProvider + switch, Nav, LIVE indicator, HUD panel, Return to top.
2. **All sections static** with final copy, layout, logos, product UI screens (static frames), FAQ, form UI, footer. Poster image in the hero. Responsive pass.
3. **Motion primitives:** LineReveal, Decode, RuleDraw, Marquee, Typewriter, MaskWipe, Lenis. PLAIN⇄TECHNICAL swap animation.
4. **Cortex v1:** bake BRAIN points, GPGPU sim, pointer disintegration + reform, rendering + bloom, pulses, poster crossfade, device tiers.
5. **Cortex chapters:** bake remaining shapes, `useChapter`, scroll-scrubbed morphs, ROBOT_ARM articulation, flatline beat.
6. **Live product layer:** `lib/eeg.ts`, live screens for the Protocol, pinned scroll, code typing + live output pane.
7. **Set pieces:** Untangle (pinned SVG), Amplifiers split, preloader, custom cursor, keystroke pulses, 404.
8. **Form backend + analytics + OG image + metadata.**
9. **Hardening:** reduced motion, accessibility audit, performance budgets, cross-browser (Chrome, Safari, Firefox; iOS Safari), deploy a preview on Vercel and run the checklist in §18.

---

## 18. Acceptance checklist & rules

### 18.1 "Does it break it?" checklist
- [ ] Within 5 seconds, a non-technical visitor can say what Silvia does in one sentence.
- [ ] The brain dissolves under the cursor and heals itself, smoothly, at 60fps on a MacBook.
- [ ] `BRAIN IN.` sits in front of the brain and `WORLD OUT.` behind it.
- [ ] Toggling PLAIN ⇄ TECHNICAL visibly rewrites the page and both versions read well.
- [ ] The Untangle's flatline moment lands (a beat of silence before the bus).
- [ ] The Protocol screens look like real software screenshots at a glance.
- [ ] Amplifiers are defined in plain words before they're used.
- [ ] Every product number carries `SIMULATED`; there are zero fake customers, testimonials or metrics.
- [ ] Vercel is not mentioned anywhere.
- [ ] Only Neural Blue as accent; no green, purple or warm colors anywhere.
- [ ] Brutal layer has 0px radius; product layer 8px; organism has no edges.
- [ ] Every section works and looks intentional with reduced motion and without WebGL.
- [ ] Mobile at 375px: no horizontal scroll, hero fits in `100svh`, all set pieces have mobile versions.
- [ ] Performance and accessibility budgets in §15–16 are met.

### 18.2 Do
- Make type enormous and confident. Let it crop at the viewport edge when it's decorative (never for the H1).
- Leave lots of black. The glow needs darkness.
- Keep every label meaningful (real channel names, real device specs, real standards).
- Treat the visitor's interaction as signal (cursor, scroll velocity, typing).

### 18.3 Don't
- No stock photos, no 3D renders of "AI heads", no glowing circuit-board brains, no robots-shaking-hands clichés.
- No purple-blue gradients, no glassmorphism cards, no rounded SaaS bento grids in the brand layer.
- No emojis. No exclamation marks.
- No "revolutionary", "cutting-edge", "unlock", "harness", "seamless".
- No medical, therapeutic or mind-reading claims.
- No text baked into images or canvas.

---

## 19. Open items (placeholders to confirm)

| Item | Placeholder now | Owner |
|---|---|---|
| Domain & contact email | `hello@silvia.[TBD]` | Team |
| Early-access storage | Neon Postgres (Vercel Marketplace), done | — |
| Final logo SVGs | Sourced per §11 | Builder |
| 3D models (brain, robot arm, VR headset) | CC0/CC-BY sources, credited | Builder |
| SDK/API names in code samples | Illustrative (`silvia`, `@silvia/sdk`) | Team |

---

## 20. Implementation notes (v1 build, 2026-11-06)

Where the v1 build deliberately differs from this spec:

| Spec | Built | Why |
|---|---|---|
| §8.2 GLB models baked by `scripts/bake-points.mjs` | Brain, neuron, robot arm and VR headset are **generated in code** (`lib/cortex/shapes.ts`) at runtime | No 3D model files, downloads or CC-BY credits to track; shapes stay tunable |
| §13 React Three Fiber + drei + postprocessing | **Plain three.js** renderer + GPGPU (`components/cortex/engine.ts`, `Cortex.tsx`); no bloom pass | Smaller bundle, transparent canvas for the depth sandwich, one rAF loop; glow comes from additive blending |
| §8.1 `detect-gpu` tiers | Tier by viewport/pointer + `hardwareConcurrency` (128² / 192² / 256²) | Avoids an extra dependency |
| §8.6 fallback poster image | Reduced motion renders the same Cortex as **static snapped shapes**; no WebGL2 → soft blue haze | No pre-rendered asset to maintain |
| §9.3 glossary tooltips | Inline definition line under the glossary chips | Tooltips overflowed on phones |
| §11 official logo SVGs | Simple Icons marks for ROS, Unity, Unreal Engine, Meta, Apple, PyTorch, Python; **mono wordmarks** for the rest | Add official SVGs from press kits later (`content/brands.ts`) |
| §9.13 storage | **Neon Postgres** via the Vercel Marketplace (`silvia-signups`, free plan). Table `early_access` (one row per email; role, idea, timestamps), created with `npm run db:setup` | Live since 2026-11-07 on Vercel (personal account, project `silvia`): https://silvia-snowy.vercel.app |

**Audit pass (2026-11-07):**
- Point clouds are baked in a **Web Worker** (`lib/cortex/shapes.worker.ts`), with a main-thread fallback. Long tasks on load went from ~600 ms to under ~170 ms.
- Particle shapes in Amplifiers, Use cases, Principles, the signup terminal and the mobile hero are **anchored to layout elements** (`data-anchor="…"`). They scroll and reflow with their own space on every breakpoint.
- Mobile: the PLAIN ⇄ TECHNICAL switch lives in the header (no floating control), the LIVE badge is tablet/desktop only, labels are 12px on phones and small text uses `--neural-gray` (≥ 7:1).
- Only Switzer Black, Geist and Geist Mono are preloaded; the other Switzer weights load on demand. The OG image uses a TTF copy (`app/fonts/og/`).
- The Problem and Protocol sections render their static layouts on the server (works without JS, nothing collapses on phones); desktops switch to the pinned versions after hydration.
- Final Lighthouse (production build, local): desktop 99 / 100 / 100 / 100, mobile 89 / 100 / 96 / 100.

Run locally: `npm install`, then `npm run dev` → http://localhost:3000. Append `?mode=technical` to open the page in Technical mode.

**PITCH mode and the A3 poster (2026-11-09):**
- PITCH is ultra simple and **light** (paper-white tokens in `globals.css`; Plain and Technical stay dark). It tells four ideas after the headline: **the problem** (the "Today" wiring diagram), **the solution** (Silvia in the middle, the "With Silvia" diagram), **what it looks like** (the five app screens) and **who it's for** (four kinds of teams). `?mode=pitch` renders `hero | problem | manifesto | protocol | usecases | footer` (`components/Story.tsx`), static, with particles only on their own stages.
- Scope: Silvia connects any headset to **any interface**: everyday software first, then robots and XR.
- **The print is one A3 poster**, `/poster` (`components/poster/`, 1600 × 2260 px → 297 × 420 mm), with Canvas2D particle stills in blue ink (WebGL does not print) and a QR code to production in PLAIN. `npm run poster:pdf` (dev server running) writes `silvia-poster-a3.pdf` and warns if the sheet overflows. No blurred box-shadows in print: macOS Preview draws them as solid boxes.
- Phones: finer particles (128² at up to 2×) and faint dust behind text chapters; tighter rhythm, a swipeable five-step carousel and swipeable logo rows. Horizontal scrollers are `relative` so screen-reader text inside them cannot widen the page.

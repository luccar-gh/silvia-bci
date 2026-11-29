/**
 * Checks text contrast in both themes (WCAG 2.1), straight from the colour tokens
 * in app/globals.css, for the landing and for the prototype app.
 *
 *   node scripts/contrast.mjs        # prints every pair; exits 1 if any fails
 *
 * Small text needs 4.5:1. The landing's `dim` is only used for the faint last
 * line of big titles, so it needs 3:1 (large text).
 */
import { readFile } from "node:fs/promises";

const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");

/** the `--color-*` hex values declared in the first block that opens with `selector {` */
function tokens(selector) {
  const at = css.indexOf(`${selector} {`);
  if (at < 0) throw new Error(`No block for ${selector}`);
  const body = css.slice(at, css.indexOf("}", at));
  return Object.fromEntries([...body.matchAll(/--color-([a-z]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
}

const base = tokens("@theme");
const light = tokens('html[data-theme="light"],\n.theme-light');
const THEMES = {
  "landing · dark": base,
  "landing · light": light,
  "app · dark": { ...base, ...tokens(".theme-app") },
  "app · light": { ...light, ...tokens('html[data-theme="light"] .theme-app') },
};

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

/** [text, background, minimum] for each kind of page */
const CHECKS = {
  landing: [
    ...["muted", "soft", "bone", "pulse"].flatMap((t) => ["void", "carbon", "surface"].map((b) => [t, b, 4.5])),
    ["dim", "void", 3],
    ["#ffffff", "neural", 4.5],
  ],
  app: [
    ...["dim", "muted", "soft", "bone", "pulse", "glow", "warn", "bad", "safety"].flatMap((t) => ["void", "carbon", "surface"].map((b) => [t, b, 4.5])),
    ...["dim", "muted", "soft", "bone"].map((t) => [t, "raised", 4.5]),
    ["#ffffff", "neural", 4.5],
    // the notes layer's markers and the pink Pause buttons: `void` text on a coloured fill
    ...["pulse", "glow", "safety"].map((b) => ["void", b, 4.5]),
  ],
};

let failed = 0;
for (const [name, t] of Object.entries(THEMES)) {
  const kind = name.startsWith("app") ? "app" : "landing";
  console.log(`\n${name}`);
  for (const [fg, bg, min] of CHECKS[kind]) {
    const a = fg.startsWith("#") ? fg : t[fg];
    const b = t[bg];
    const r = ratio(a, b);
    const ok = r >= min;
    if (!ok) failed++;
    console.log(`  ${ok ? "✓" : "✗"} ${fg.padEnd(8)} on ${bg.padEnd(8)} ${r.toFixed(2).padStart(5)} : 1  (needs ${min})`);
  }
}
console.log(failed ? `\n${failed} pair(s) below the minimum` : "\nAll pairs pass.");
process.exit(failed ? 1 : 0);

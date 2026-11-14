/**
 * Exports the five prototype screens the landing page shows ("What Silvia looks like")
 * and the A3 poster uses, as WebP images, in the dark and the light theme:
 * 01-connect.webp (dark) and 01-connect-light.webp (light), and so on.
 *
 *   npm run screens                       # dev server on :3000 → public/screens/
 *   npm run screens -- <url> <out-dir>    # another server or folder
 *
 * Each screen opens a step of the prototype with sample data (?demo=N, notes off),
 * then gets to the moment worth showing. 1440 × 940 has the shape of the tour's
 * window; screenshots are taken at 2× for Retina screens and print.
 * Run it again whenever the prototype changes. Takes about two minutes.
 */
import { mkdir, stat } from "node:fs/promises";
import { join, resolve } from "node:path";
import { launch, sleep } from "./lib/chrome.mjs";

const base = process.argv[2] ?? "http://localhost:3000/";
const outDir = resolve(process.argv[3] ?? "public/screens");

for (const theme of ["dark", "light"]) {
  const suffix = theme === "light" ? "-light" : "";
  const { open, click, until, checkFit, capture, close } = await launch({ base, view: { width: 1440, height: 940 }, theme });
  try {
    await mkdir(outDir, { recursive: true });
    const shot = async (name) => {
      await checkFit(name);
      const file = join(outDir, `${name}${suffix}.webp`);
      await capture(file, "webp", 90);
      console.log(`✓ ${name}${suffix}.webp  ${Math.round((await stat(file)).size / 1024)} KB`);
    };

    // 01 · Connect headset: the loose sensor, its warning, the 3D head turned to it
    await open("demo=2");
    await until(`[...document.querySelectorAll("main button")].some((b) => b.textContent.trim() === "Connect")`);
    await click("Connect", true);
    await until(`!!document.querySelector('[role="alert"]')`);
    await sleep(2500); // the head turns to the sensor
    await shot("01-connect");

    // 02 · Record data: the 4th trial's cue, after the 3rd was flagged for a blink
    await open("demo=3");
    await click("The participant agreed");
    await click("Start recording");
    await sleep(13200);
    await shot("02-record");

    // 03 · Train model: the result
    await open("demo=4");
    await click("Train model");
    await until(`document.querySelector("main").textContent.includes("Where it's unsure")`, 15000);
    await sleep(800);
    await shot("03-train");

    // 04 · Send to an app: the demo game, its mapping and the safety gate
    await open("demo=5");
    await sleep(1800); // a few preview moves
    await shot("04-send");

    // 05 · Test and improve: a live run, just after target 4's first command. The dot has moved
    // toward the target, 3 are reached, and 6 of the 7 commands in the log moved the dot (picked
    // by simulating the run: most other moments show more "Ignored, under 75%", which reads as failing).
    await open("demo=6");
    await click("Start test");
    await until(`document.querySelector("main").textContent.includes("Target 4 of 10")`, 40000);
    await sleep(2250); // the cue (1.1 s), then the first command (0.8 s later), before the second
    await shot("05-test");
  } finally {
    await close();
  }
}

console.log(`\nLanding screens saved to ${outDir}`);

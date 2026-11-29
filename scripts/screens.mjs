/**
 * Exports the seven prototype screens the landing page shows ("What Silvia looks like")
 * and the A3 poster uses, as WebP images, in the dark and the light theme:
 * 00-setup.webp (dark) and 00-setup-light.webp (light), 01-connect.webp, and so on.
 * They follow one example (?story=rehab): a researcher builds a hand-therapy study with
 * participant P-07, and the same profile drives a robotic glove.
 * Iteration 4: the wearer code starts empty (it's typed here), the practice round is switched
 * off, and the tries are slower (7.7 s each).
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
  const { open, click, until, evaluate, checkFit, capture, close } = await launch({ base, view: { width: 1440, height: 940 }, theme });
  /** type into a React input (sets the value the way a keystroke would) */
  const type = (selector, text) =>
    evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(el, ${JSON.stringify(text)}); el.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  try {
    await mkdir(outDir, { recursive: true });
    const shot = async (name) => {
      await checkFit(name);
      const file = join(outDir, `${name}${suffix}.webp`);
      await capture(file, "webp", 90);
      console.log(`✓ ${name}${suffix}.webp  ${Math.round((await stat(file)).size / 1024)} KB`);
    };

    // 00 · Set up (iteration 4): the project form, with the study's name typed in
    await open("demo=1&story=rehab");
    if (await evaluate(`!!document.querySelector("#project-name") && !document.querySelector("#project-name").value`)) await type("#project-name", "Hand therapy after a stroke");
    await sleep(400);
    await shot("00-setup");

    // 01 · Connect headset: the loose sensor, its warning, the 3D head turned to it
    await open("demo=2&story=rehab");
    await click("Search for headsets");
    await until(`[...document.querySelectorAll("main button")].some((b) => b.textContent.trim() === "Connect")`);
    await click("Connect", true);
    await until(`!!document.querySelector('[role="alert"]')`);
    await sleep(2500); // the head turns to the sensor
    await shot("01-connect");

    // 02 · Record data: the 4th try's "Imagine" phase, after the 3rd was set aside for a blink
    await open("demo=3&story=rehab");
    await type("#wearer", "P-07");
    await evaluate(`document.querySelector('[aria-label="Start with a practice round"]').click()`);
    await sleep(300);
    await click("Start recording");
    await sleep(28800); // the countdown (3 s), three tries (7.7 s each), then 1.2 s ready and 1.5 s into the cue
    await shot("02-record");

    // 03 · Train model: the result
    await open("demo=4&story=rehab");
    await click("Train profile");
    await until(`document.querySelector("main").textContent.includes("Can you use it?")`, 15000);
    await sleep(800);
    await shot("03-train");

    // 04 · Send to an app: the demo game, its mapping and the safety gate
    await open("demo=5&story=rehab");
    await sleep(1800); // a few preview moves
    await shot("04-send");

    // 05 · Test and improve: a live run, just after target 4's first command (each test takes a fresh
    // seed since iteration 4, so the numbers differ from run to run).
    await open("demo=6&story=rehab");
    await click("Start test");
    await until(`document.querySelector("main").textContent.includes("Target 4 of 10")`, 40000);
    await sleep(2250); // the cue (1.1 s), then the first command (0.8 s later), before the second
    await shot("05-test");

    // 06 · Example: hand rehab: the glove closing P-07's left hand
    await open("demo=8&story=rehab");
    await until(`document.querySelector("main").textContent.includes("The glove closes the hand.")`, 30000);
    await sleep(1100); // the fingers close
    await shot("06-use");
  } finally {
    await close();
  }
}

console.log(`\nLanding screens saved to ${outDir}`);

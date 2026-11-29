/**
 * Exports the annotated wireframes: every screen of the prototype (app/prototype)
 * with the notes layer on, as PNGs for the report and FigJam.
 *
 *   npm run wireframes                        # dev server on :3000 → iterations/04/wireframes/
 *   npm run wireframes -- <url> <out-dir>     # e.g. the production URL
 *   npm run wireframes -- <url> <out-dir> 1440x800   # another window size (warns if a screen scrolls)
 *
 * Each shot opens a step with sample data (?demo=N&notes=1), then clicks through
 * to the state worth showing (a sensor warning, a cue, results). 1728 × 1000 is a
 * 16" MacBook's browser window; screenshots are taken at 2× for print.
 * Needs Google Chrome (or CHROME_PATH) and Node 22+. Takes about two minutes.
 */
import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { launch, sleep } from "./lib/chrome.mjs";

const base = process.argv[2] ?? "http://localhost:3000/";
const outDir = resolve(process.argv[3] ?? "iterations/04/wireframes");
const [vw, vh] = (process.argv[4] ?? "1728x1000").split("x").map(Number);

// iteration 4: light is the default theme
const { open, click, until, evaluate, checkFit, capture, close } = await launch({ base, view: { width: vw, height: vh }, theme: "light" });
/** type into a React input the way a keystroke would (iteration 4: fields start empty) */
const type = (selector, text) =>
  evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(el, ${JSON.stringify(text)}); el.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);

try {
  await mkdir(outDir, { recursive: true });
  const shot = async (name) => {
    await checkFit(name);
    await capture(join(outDir, `${name}.png`));
    console.log(`✓ ${name}.png`);
  };

  // 1 · Set up
  await open("demo=1&notes=1");
  await shot("01-set-up");

  // 2 · Connect headset: a loose sensor, its warning and its noisy line
  await open("demo=2&notes=1");
  await click("Search for headsets");
  await until(`[...document.querySelectorAll("main button")].some((b) => b.textContent.trim() === "Connect")`);
  await click("Connect", true);
  await until(`!!document.querySelector('[role="alert"]')`);
  await sleep(1500);
  await shot("02-connect-headset");

  // 3 · Record data: the form, a cue mid-session, the review
  await open("demo=3&notes=1");
  await shot("03a-record-data-setup");
  await type("#wearer", "W-01");
  await evaluate(`document.querySelector('[aria-label="Start with a practice round"]').click()`);
  await click("Start recording");
  await sleep(28800); // the 4th try's cue, after the noisy 3rd (after the countdown; 7.7 s per try)
  await shot("03b-record-data-cues");
  await click("Skip to the end"); // the prototype's shortcut: the rest of the batch at once
  await until(`document.querySelector("main").textContent.includes("Use for training")`, 20000);
  await sleep(800);
  await shot("03c-record-data-review");

  // 4 · Train model: progress, then the result
  await open("demo=4&notes=1");
  await click("Train profile");
  await sleep(2600);
  await shot("04a-train-model-progress");
  await until(`document.querySelector("main").textContent.includes("Can you use it?")`, 15000);
  await sleep(800);
  await shot("04b-train-model-result");

  // 5 · Send to an app: the demo game, then your own app with a test command
  await open("demo=5&notes=1");
  await sleep(1800); // a few preview moves
  await shot("05a-send-to-an-app-demo-game");
  await click("Your app", true);
  await until(`document.querySelector("main").textContent.includes("Connected: a sample app")`, 8000);
  await click("Send a test command");
  await sleep(900);
  await shot("05b-send-to-an-app-your-app");

  // 6 · Test and improve: live (the same moment as the landing's screenshot: target 4, just after
  // its first command, most of the log "Moved"), then the results
  await open("demo=6&notes=1");
  await click("Start test");
  await until(`document.querySelector("main").textContent.includes("Target 4 of 10")`, 40000);
  await sleep(2250);
  await shot("06a-test-live");
  await until(`document.querySelector("main").textContent.includes("Each target")`, 120000);
  await sleep(800);
  await shot("06b-test-results");

  // 7 · Test results: two saved tests and two profiles, compared
  await open("demo=7&notes=1");
  await shot("07-test-results");

  // 8 · Example: hand therapy with a robotic glove
  await open("demo=8&notes=1");
  await sleep(4000);
  await shot("08-example-hand-rehab");

  console.log(`\nAnnotated wireframes saved to ${outDir}`);
} finally {
  await close();
}

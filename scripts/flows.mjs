/**
 * Captures every view of the prototype for the annotated wireframe flows (FigJam),
 * plus the position of each control on screen, so an arrow can start at the exact
 * trigger that leads to the next view.
 *
 *   npm run flows                       # dev server on :3000 → iterations/04/wireframe-flows/
 *   npm run flows -- <url> <out-dir>
 *
 * Light theme, 1440 × 900, captured at 2×. Writes one PNG per view and controls.json:
 * { "<view>": [{ "text", "x", "y", "w", "h" }, …] } in CSS pixels of the 1440 × 900 window.
 * Iteration 3 adds the welcome, Connect's prepare / search / fit, the practice try and the
 * wearer's view, the robot preview, the verdict, "Next time", Test results, the four errors
 * (armed in the facilitator view, ?test=1) and one screen in Technical words.
 * Iteration 4 swaps the welcome for the projects list, types the wearer code (fields start empty),
 * ends the test on the saved summary, and adds the "Headset not found" error.
 * Every view follows the rehab example (?story=rehab), like the landing and the poster.
 * Needs Google Chrome (or CHROME_PATH) and Node 22+. Takes about five minutes.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { launch, sleep } from "./lib/chrome.mjs";

const base = process.argv[2] ?? "http://localhost:3000/";
const outDir = resolve(process.argv[3] ?? "iterations/04/wireframe-flows");
const { open: openPage, click, until, capture, evaluate, close } = await launch({ base, view: { width: 1440, height: 900 }, theme: "light" });
/** every view follows one example: a rehab team trains a profile for P-07, a patient after a stroke (?story=rehab) */
const open = (query) => openPage(query ? `${query}&story=rehab` : "story=rehab");
const has = (t) => `document.querySelector("main").textContent.includes(${JSON.stringify(t)})`;
/** type into a React input the way a keystroke would */
const type = (selector, text) =>
  evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(el, ${JSON.stringify(text)}); el.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
const controls = {};

const CONTROLS = `(() => {
  const own = (x) => [...x.childNodes].filter((n) => !(n.nodeType === 1 && n.getAttribute("aria-hidden") === "true")).map((n) => n.textContent).join("").replace(/\\s+/g, " ").trim();
  return [...document.querySelectorAll("button, label, a[href], input[type=range], select")]
    .map((e) => { const r = e.getBoundingClientRect(); return { text: (own(e) || e.getAttribute("aria-label") || e.tagName.toLowerCase()).slice(0, 80), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; })
    .filter((c) => c.w > 0 && c.h > 0 && c.y < 900);
})()`;

/** open the facilitator panel and arm one error (point 12) */
const arm = async (name) => {
  await click("Facilitator");
  await sleep(200);
  await click(name);
  await click("Facilitator");
  await sleep(200);
};

try {
  await mkdir(outDir, { recursive: true });
  const shot = async (name) => {
    await capture(join(outDir, `${name}.png`));
    controls[name] = await evaluate(CONTROLS);
    const scroll = await evaluate(`(() => { const m = document.querySelector("main.proto-main"); return m ? m.scrollHeight - m.clientHeight : 0; })()`);
    console.log(`✓ ${name}${scroll > 0 ? `  ! the screen scrolls by ${scroll}px at 1440 × 900` : ""}`);
  };

  // NAV-02: the projects list (the sample project is open), then Set up with its folded intro
  await open("demo=7");
  await click("Projects");
  await sleep(600);
  await shot("00-projects");

  await open("demo=1");
  await shot("01-set-up");

  // points 4, 7, 8: choose → get it ready → search → found → connect → fit
  await open("demo=2");
  await shot("02a-connect-prepare");
  await click("Muse S");
  await sleep(500);
  await shot("02b-connect-prepare-muse");
  await click("Search for headsets");
  await sleep(900);
  await shot("02c-connect-searching");
  await until(has("Headsets found"), 8000);
  await sleep(300);
  await shot("02d-connect-found");
  // HS-01: no listed headset fails any more; "not found" is the facilitator's error (e0, below)
  await open("demo=2");
  await click("Search for headsets");
  await until(has("Headsets found"), 8000);
  await click("Connect", true);
  await until(`!!document.querySelector('[role="alert"]')`, 8000);
  await sleep(1500);
  await shot("02f-connect-fit-warning");
  await click("I adjusted it");
  await until(has("sensors have good contact"), 8000);
  await sleep(900);
  await shot("02g-connect-ready");
  // asking for a headset that isn't listed
  await open("demo=2");
  await click("Ask for it");
  await sleep(500);
  await shot("02h-connect-ask");

  // point 9, REC-01/02: optional practice → "Ready? Recording starts" → imagine / rest → the wearer's full screen → review
  await open("demo=3");
  await shot("03a-record-setup");
  await type("#wearer", "P-07");
  await click("Start recording");
  await sleep(2800);
  await shot("03b-record-practice");
  await until(has("Ready? Recording starts"), 25000);
  await sleep(300);
  await shot("03c-record-countdown");
  await until(has("Try 1 of 20"), 8000);
  await sleep(24500); // the 4th try's cue, after the noisy 3rd
  await shot("03d-record-cue");
  await click("Show to the wearer");
  await until(`!!document.querySelector('[aria-label="Cue for the wearer"]') && document.body.textContent.includes("Imagine squeezing")`, 8000);
  await sleep(400);
  await shot("03e-record-wearer-view");
  await evaluate(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))`);
  await sleep(400);
  await click("Skip to the end");
  await until(has("Use for training"), 20000);
  await sleep(800);
  await shot("03f-record-review");

  await open("demo=4");
  await shot("04a-train-choose");
  await click("Train profile");
  await sleep(2600);
  await shot("04b-train-progress");
  await until(has("Can you use it?"), 15000);
  await sleep(800);
  await shot("04c-train-result");

  // point 10: the strip on top, and the robot arm preview
  await open("demo=5");
  await sleep(1800);
  await shot("05a-send-demo-game");
  await click("Your app", true);
  await until(has("Connected: a sample app"), 8000);
  await click("Send a test command");
  await sleep(900);
  await shot("05b-send-your-app");
  await click("Robot arm");
  await sleep(1600);
  await shot("05c-send-robot-preview");

  // points 11, 13, RES-02: the settings, live, paused, the verdict, then the saved summary
  await open("demo=6");
  await shot("06a-test-ready");
  await click("Start test");
  await until(has("Target 4 of 10"), 40000);
  await sleep(2250);
  await shot("06b-test-live");
  await click("Pause");
  await sleep(700);
  await shot("06c-test-paused");
  await click("Resume", true);
  await until(has("Each target"), 120000);
  await sleep(800);
  await shot("06d-test-verdict");
  await click("Save test result");
  await until(has("Test 1 saved"), 8000);
  await sleep(900);
  await shot("06e-test-saved");

  // point 14: the 7th item, with two saved tests and two profiles
  await open("demo=7");
  await sleep(400);
  await shot("07-test-results");

  // the 8th: one real-world example, hand therapy with a robotic glove (caught as it closes)
  await open("demo=8");
  await until(has("Silvia read"), 20000);
  await sleep(700);
  await shot("08-example-hand-rehab");

  // point 12: the four errors, armed in the facilitator view
  await open("demo=2&test=1");
  await arm("Bluetooth is off");
  await click("Search for headsets");
  await until(has("Bluetooth is off"), 8000);
  await sleep(300);
  await shot("e1-bluetooth-off");
  await arm("Headset not found");
  await click("Search again");
  await until(has("No headset found"), 15000);
  await sleep(300);
  await shot("e0-headset-not-found");
  await arm("Low battery");
  await click("Search again");
  await until(has("Headsets found"), 8000);
  await click("Connect", true);
  await until(has("Battery at 10%"), 8000);
  await sleep(1500);
  await shot("e2-low-battery");
  await open("demo=3&test=1");
  await arm("Connection lost");
  await type("#wearer", "P-07");
  await evaluate(`document.querySelector('[aria-label="Start with a practice round"]').click()`);
  await click("Start recording");
  await until(has("The headset disconnected"), 40000);
  await sleep(500);
  await shot("e3-connection-lost");
  await open("demo=3&test=1");
  await arm("Too few clean tries");
  await type("#wearer", "P-07");
  await evaluate(`document.querySelector('[aria-label="Start with a practice round"]').click()`);
  await click("Start recording");
  await until(has("Skip to the end"), 15000);
  await click("Skip to the end");
  await until(has("Training needs at least"), 10000);
  await sleep(800);
  await shot("e4-too-few-tries");

  // point 2: the same screen in Technical words
  await open("demo=4&mode=technical");
  await click("Train model");
  await until(has("Can you use it?"), 15000);
  await sleep(800);
  await shot("t1-train-result-technical");

  await writeFile(join(outDir, "controls.json"), JSON.stringify(controls, null, 1));
  console.log(`\nViews and controls saved to ${outDir}`);
} finally {
  await close();
}

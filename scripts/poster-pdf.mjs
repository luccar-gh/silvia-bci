/**
 * Prints the A3 poster (app/poster: the pitch on one light sheet) to a PDF
 * ready for paper: A3 portrait, no margins, background and particles kept.
 * It's saved in public/, so the landing's "Download the poster" serves this file.
 *
 *   npm run poster:pdf                      # dev server on :3000 → public/silvia-poster-a3.pdf
 *   npm run poster:pdf -- <url> <out.pdf>   # e.g. the production URL
 *
 * The page sets its own A3 size and scale in CSS (globals.css, "A3 poster"),
 * so a browser's ⌘P gives the same result; this script just waits until every
 * particle still has been drawn. Needs Google Chrome (or CHROME_PATH) and Node 22+.
 */
import { spawn } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { ANALYTICS } from "./lib/chrome.mjs";

const base = process.argv[2] ?? "http://localhost:3000/";
const out = resolve(process.argv[3] ?? "public/silvia-poster-a3.pdf");
const CHROME = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const url = new URL("/poster", base);

const profile = await mkdtemp(join(tmpdir(), "silvia-pdf-"));
const chrome = spawn(
  CHROME,
  ["--headless=new", `--user-data-dir=${profile}`, "--remote-debugging-port=0", "--no-first-run", "--hide-scrollbars", "about:blank"],
  { stdio: ["ignore", "ignore", "pipe"] },
);

try {
  const endpoint = await new Promise((ok, fail) => {
    let log = "";
    chrome.stderr.on("data", (d) => {
      log += d;
      const m = log.match(/DevTools listening on (ws:\/\/\S+)/);
      if (m) ok(m[1]);
    });
    chrome.on("exit", (code) => fail(new Error(`Chrome exited (${code}). Is it installed? Set CHROME_PATH.`)));
  });

  const ws = new WebSocket(endpoint);
  await new Promise((ok) => ws.addEventListener("open", ok, { once: true }));
  let seq = 0;
  const pending = new Map();
  const waiting = [];
  ws.addEventListener("message", (e) => {
    const msg = JSON.parse(e.data);
    if (msg.id && pending.has(msg.id)) {
      const { ok, fail } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) fail(new Error(msg.error.message));
      else ok(msg.result);
    } else {
      for (const w of [...waiting]) if (w.method === msg.method) w.ok(msg.params);
    }
  });
  const send = (method, params = {}, sessionId) =>
    new Promise((ok, fail) => {
      const id = ++seq;
      pending.set(id, { ok, fail });
      ws.send(JSON.stringify({ id, method, params, sessionId }));
    });
  const next = (method) =>
    new Promise((ok) => {
      const w = { method, ok: (p) => (waiting.splice(waiting.indexOf(w), 1), ok(p)) };
      waiting.push(w);
    });

  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  await send("Page.enable", {}, sessionId);
  await send("Network.enable", {}, sessionId);
  await send("Network.setBlockedURLs", { urls: ANALYTICS }, sessionId);
  // about the CSS width of an A3 sheet, so the app screens' breakpoints match paper
  await send("Emulation.setDeviceMetricsOverride", { width: 1123, height: 1588, deviceScaleFactor: 2, mobile: false }, sessionId);

  const loaded = next("Page.loadEventFired");
  await send("Page.navigate", { url: url.toString() }, sessionId);
  await loaded;

  // hydration, fonts, every particle still and every image
  const { result } = await send(
    "Runtime.evaluate",
    {
      awaitPromise: true,
      returnByValue: true,
      expression: `new Promise((ok) => {
        const t0 = Date.now();
        const check = () => {
          const stills = document.querySelectorAll("canvas[data-still]");
          const pending = document.querySelectorAll("canvas[data-still]:not([data-drawn])").length;
          // the prototype screenshots, too
          const images = [...document.images].every((i) => i.complete && i.naturalWidth > 0);
          if ((stills.length && !pending && images) || Date.now() - t0 > 30000)
            document.fonts.ready.then(() => setTimeout(() => ok({ stills: stills.length, pending }), 1500));
          else setTimeout(check, 150);
        };
        check();
      })`,
    },
    sessionId,
  );
  if (!result.value.stills || result.value.pending) throw new Error(`Particle stills not ready: ${JSON.stringify(result.value)}`);

  // under print media (the size rules in globals.css), does each sheet hold its content?
  await send("Emulation.setEmulatedMedia", { media: "print" }, sessionId);
  const fit = await send(
    "Runtime.evaluate",
    {
      returnByValue: true,
      expression: `[...document.querySelectorAll(".poster-sheet")].map((s) => {
        const inner = s.lastElementChild;
        return { sheet: s.getAttribute("aria-label"), overflow: Math.round(inner.scrollHeight - s.clientHeight) };
      })`,
    },
    sessionId,
  );
  for (const f of fit.result.value) {
    if (f.overflow > 0) console.warn(`! ${f.sheet}: content is ${f.overflow}px taller than the sheet`);
  }
  // print layout resized the canvases (which clears them): let them draw again
  await send("Runtime.evaluate", { awaitPromise: true, expression: "new Promise((ok) => setTimeout(ok, 1200))" }, sessionId);

  const { data } = await send(
    "Page.printToPDF",
    {
      printBackground: true,
      preferCSSPageSize: true, // @page poster: A3 portrait, no margins
      marginTop: 0,
      marginBottom: 0,
      marginLeft: 0,
      marginRight: 0,
    },
    sessionId,
  );
  await writeFile(out, Buffer.from(data, "base64"));
  console.log(`✓ ${out}`);
  ws.close();
} finally {
  chrome.kill();
  await rm(profile, { recursive: true, force: true }).catch(() => {});
}

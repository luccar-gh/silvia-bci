/**
 * Drives the prototype (app/prototype) in headless Chrome over the DevTools protocol.
 * Shared by the scripts that export its screens: wireframes.mjs (annotated, for the
 * report and FigJam) and screens.mjs (clean, for the landing page and the poster).
 * Needs Google Chrome (or CHROME_PATH) and Node 22+ (built-in WebSocket).
 */
import { spawn } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

/** a scripted visit must never count in Vercel Analytics (it matters when a script is pointed at the live site) */
export const ANALYTICS = ["*/_vercel/insights/*", "*/_vercel/speed-insights/*", "*va.vercel-scripts.com/*"];

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Opens headless Chrome at `view` (CSS pixels, captured at 2×) and returns helpers
 * to open prototype URLs, click, wait and capture. `theme`: "dark" (the default)
 * or "light", stored before any page runs, as a visitor's choice would be.
 * Always call `close()`.
 */
export async function launch({ base, view, theme = "dark" }) {
  const profile = await mkdtemp(join(tmpdir(), "silvia-chrome-"));
  const chrome = spawn(
    CHROME,
    ["--headless=new", `--user-data-dir=${profile}`, "--remote-debugging-port=0", "--no-first-run", "--hide-scrollbars", "about:blank"],
    { stdio: ["ignore", "ignore", "pipe"] },
  );
  const close = async () => {
    chrome.kill();
    await rm(profile, { recursive: true, force: true }).catch(() => {});
  };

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
    ws.addEventListener("message", (e) => {
      const msg = JSON.parse(e.data);
      if (msg.id && pending.has(msg.id)) {
        const { ok, fail } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) fail(new Error(msg.error.message));
        else ok(msg.result);
      }
    });
    const send = (method, params = {}, sessionId) =>
      new Promise((ok, fail) => {
        const id = ++seq;
        pending.set(id, { ok, fail });
        ws.send(JSON.stringify({ id, method, params, sessionId }));
      });

    const { targetId } = await send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    await send("Page.enable", {}, sessionId);
    await send("Network.enable", {}, sessionId);
    await send("Network.setBlockedURLs", { urls: ANALYTICS }, sessionId);
    await send("Emulation.setDeviceMetricsOverride", { ...view, deviceScaleFactor: 2, mobile: false }, sessionId);
    await send(
      "Page.addScriptToEvaluateOnNewDocument",
      { source: `try{localStorage.setItem("silvia-theme", ${JSON.stringify(theme)})}catch(e){}` },
      sessionId,
    );

    const evaluate = async (expression) => {
      const { result, exceptionDetails } = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }, sessionId);
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result.value;
    };

    /** wait until an expression is truthy */
    const until = async (expression, timeout = 20000) => {
      const t0 = Date.now();
      while (Date.now() - t0 < timeout) {
        if (await evaluate(expression)) return;
        await sleep(200);
      }
      throw new Error(`Timed out waiting for: ${expression}`);
    };

    /** click the first button or label whose text starts with `text` (or is exactly `text`) */
    const click = async (text, exact = false) => {
      const found = await evaluate(`(() => {
        const t = ${JSON.stringify(text)};
        // a button's own text, without the note markers drawn inside it
        const own = (x) =>
          [...x.childNodes]
            .filter((n) => !(n.nodeType === 1 && n.getAttribute("aria-hidden") === "true"))
            .map((n) => n.textContent)
            .join("")
            .trim();
        const el = [...document.querySelectorAll("button, label")].find((x) => {
          const s = own(x);
          return ${exact} ? s === t : s.startsWith(t);
        });
        if (!el) return false;
        el.click();
        return true;
      })()`);
      if (!found) throw new Error(`Nothing to click: "${text}"`);
    };

    /** open any page of the site (a path or a full URL) and wait until `ready` is true */
    const visit = async (path, ready = `!!document.querySelector("main")`) => {
      await send("Page.navigate", { url: new URL(path, base).toString() }, sessionId);
      await until(`(${ready}) && document.fonts.status === "loaded"`, 30000);
    };

    /** open /prototype?<query> and wait for the screen to settle */
    const open = async (query) => {
      await visit(`/prototype?${query}`, `!!document.querySelector("main h1")`);
      // the dev server's own badge isn't part of the app
      await evaluate(`document.head.insertAdjacentHTML("beforeend", "<style>nextjs-portal{display:none!important}</style>")`);
      await sleep(1200); // the screen's entrance animation
    };

    /** warn when the screen (or the notes panel) doesn't fit the window */
    const checkFit = async (name) => {
      const cut = await evaluate(`(() => { const l = document.querySelector(".notes-list"); return l ? l.scrollHeight - l.clientHeight : 0; })()`);
      if (cut > 0) console.warn(`! ${name}: the notes panel is ${cut}px taller than the screen`);
      const scroll = await evaluate(`(() => { const m = document.querySelector("main.proto-main"); return m.scrollHeight - m.clientHeight; })()`);
      if (scroll > 0) console.warn(`! ${name}: the screen scrolls by ${scroll}px at ${view.width}×${view.height}`);
    };

    /** save the window as an image: `format` is "png" or "webp" */
    const capture = async (file, format = "png", quality) => {
      const { data } = await send("Page.captureScreenshot", { format, quality, captureBeyondViewport: false }, sessionId);
      await writeFile(file, Buffer.from(data, "base64"));
    };

    return { evaluate, until, click, visit, open, checkFit, capture, close };
  } catch (e) {
    await close();
    throw e;
  }
}

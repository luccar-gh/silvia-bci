const GLYPHS = "▮▯/\\_-01ABCDEF#<>";

/**
 * Animate text from `from` to `to`, resolving left to right through noise glyphs.
 * Calls `onFrame` with the intermediate string; returns a cancel function.
 */
export function scramble(from: string, to: string, duration: number, onFrame: (s: string) => void) {
  const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || duration <= 0) {
    onFrame(to);
    return () => {};
  }
  const len = Math.max(from.length, to.length);
  const start = performance.now();
  let raf = 0;
  const frame = (now: number) => {
    const t = Math.min((now - start) / duration, 1);
    const resolved = Math.floor(t * len);
    let out = "";
    for (let i = 0; i < len; i++) {
      if (i < resolved) out += to[i] ?? "";
      else if (i < resolved + 6) {
        const ch = to[i] ?? from[i] ?? "";
        out += ch === " " || ch === "" ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      } else out += from[i] ?? to[i] ?? "";
    }
    onFrame(t >= 1 ? to : out);
    if (t < 1) raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}

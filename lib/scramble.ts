/**
 * Swap text from `from` to `to`. Iteration 4 (G-06) removed the glyph-noise "decode" effect:
 * the new text now appears at once. The signature stays so callers don't change.
 * Returns a cancel function.
 */
export function scramble(_from: string, to: string, _duration: number, onFrame: (s: string) => void) {
  onFrame(to);
  return () => {};
}

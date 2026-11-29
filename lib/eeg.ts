/**
 * Believable simulated multichannel EEG (SILVIA_LANDING.md §8.7).
 * Alpha-dominant oscillators + pink-ish noise, frontal blink artifacts,
 * and mu/beta suppression on the motor channel opposite an imagined movement.
 * Values are roughly in [-1, 1]. Always labeled SIMULATED in the UI.
 */
export class EegSim {
  readonly rate = 256;
  private t = 0;
  private bands: { f: number; a: number; ph: number }[][];
  private pink: Float32Array;
  private mult: Float32Array;
  private target: Float32Array;
  private blinkAt: number;
  blinking = false;
  /** blinks on their own every few seconds; off, they only happen on blinkNow() (REC-10) */
  auto = true;

  constructor(
    readonly channels: number,
    private frontal: number[] = [0, 1],
    seed = 1,
  ) {
    let s = seed * 9301 + 49297;
    const rand = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    this.bands = Array.from({ length: channels }, () => [
      { f: 1.5 + rand() * 1.5, a: 0.22, ph: rand() * 6.28 },
      { f: 5 + rand() * 2, a: 0.16, ph: rand() * 6.28 },
      { f: 9 + rand() * 2.5, a: 0.5, ph: rand() * 6.28 },
      { f: 15 + rand() * 10, a: 0.12, ph: rand() * 6.28 },
    ]);
    this.pink = new Float32Array(channels);
    this.mult = new Float32Array(channels).fill(1);
    this.target = new Float32Array(channels).fill(1);
    this.blinkAt = 3 + rand() * 4;
  }

  /** No blinks on their own from now on (the Record step), only on blinkNow(). */
  stopBlinks() {
    this.auto = false;
    this.blinkAt = Infinity;
  }

  /** A blink starts now (the Record step's noisy tries, so the drawn signal matches the label). */
  blinkNow() {
    this.blinkAt = this.t + 0.05;
  }

  /** Suppress alpha/beta (event-related desynchronization) on one channel. */
  suppress(channel: number, seconds = 1.5) {
    if (channel < 0 || channel >= this.channels) return;
    this.target[channel] = 0.3;
    setTimeout(() => (this.target[channel] = 1), seconds * 1000);
  }

  next(out: Float32Array) {
    const dt = 1 / this.rate;
    this.t += dt;
    const t = this.t;
    if (t > this.blinkAt + 0.35) {
      this.blinkAt = this.auto ? t + 4 + Math.random() * 5 : Infinity;
    }
    const sinceBlink = t - this.blinkAt;
    const blink = sinceBlink > 0 && sinceBlink < 0.35 ? Math.sin((sinceBlink / 0.35) * Math.PI) * 1.6 : 0;
    this.blinking = blink > 0.2;
    for (let c = 0; c < this.channels; c++) {
      this.mult[c] += (this.target[c] - this.mult[c]) * 0.02;
      const b = this.bands[c];
      const env = 0.65 + 0.35 * Math.sin(t * 0.5 + c);
      let v = b[0].a * Math.sin(6.283 * b[0].f * t + b[0].ph) + b[1].a * Math.sin(6.283 * b[1].f * t + b[1].ph);
      v += (b[2].a * env * Math.sin(6.283 * b[2].f * t + b[2].ph) + b[3].a * Math.sin(6.283 * b[3].f * t + b[3].ph)) * this.mult[c];
      this.pink[c] = this.pink[c] * 0.92 + (Math.random() - 0.5) * 0.35;
      v += this.pink[c];
      if (this.frontal.includes(c)) v += blink;
      out[c] = v * 0.55;
    }
  }
}

// Key estimation from audio, pure parts. A chroma vector (how much of each
// of the 12 pitch classes is heard) is accumulated from FFT frames, then
// correlated with the Krumhansl–Kessler major/minor key profiles.
// Simple and dependency-free; it confuses relative major/minor and close
// keys fairly often, which is why the UI allows a manual override.
import type { Key } from './keys';

export type Chroma = number[];

const MAJOR_PROFILE = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MINOR_PROFILE = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

export const MIN_HZ = 60;
export const MAX_HZ = 2100;
/** Frames quieter than this (peak, dBFS) count as silence. */
export const SILENCE_DB = -70;

export function emptyChroma(): Chroma {
  return new Array(12).fill(0);
}

/**
 * One frame's chroma from AnalyserNode.getFloatFrequencyData output.
 * Only bins close to a semitone centre count. Normalised to sum 1, or null
 * for a silent frame.
 */
export function chromaFromSpectrum(db: ArrayLike<number>, sampleRate: number, fftSize: number): Chroma | null {
  const binHz = sampleRate / fftSize;
  const first = Math.max(1, Math.ceil(MIN_HZ / binHz));
  const last = Math.min(db.length - 1, Math.floor(MAX_HZ / binHz));
  let peak = -Infinity;
  for (let i = first; i <= last; i++) if (db[i] > peak) peak = db[i];
  if (!(peak > SILENCE_DB)) return null;

  const chroma = emptyChroma();
  for (let i = first; i <= last; i++) {
    const value = db[i];
    if (!Number.isFinite(value)) continue;
    const midi = 69 + 12 * Math.log2((i * binHz) / 440);
    const nearest = Math.round(midi);
    if (Math.abs(midi - nearest) > 0.35) continue;
    chroma[((nearest % 12) + 12) % 12] += Math.pow(10, value / 20);
  }
  const total = chroma.reduce((a, b) => a + b, 0);
  return total > 0 ? chroma.map((v) => v / total) : null;
}

export function addChroma(into: Chroma, frame: Chroma): void {
  for (let i = 0; i < 12; i++) into[i] += frame[i];
}

function pearson(a: number[], b: number[]): number {
  const n = a.length;
  const ma = a.reduce((s, x) => s + x, 0) / n;
  const mb = b.reduce((s, x) => s + x, 0) / n;
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < n; i++) {
    num += (a[i] - ma) * (b[i] - mb);
    da += (a[i] - ma) ** 2;
    db += (b[i] - mb) ** 2;
  }
  return da === 0 || db === 0 ? 0 : num / Math.sqrt(da * db);
}

export interface KeyEstimate {
  key: Key;
  /** 0–1. A softmax over the 24 key scores: a relative ranking, not a calibrated probability. */
  confidence: number;
}

const SOFTMAX_TEMPERATURE = 0.05;

export function estimateKey(chroma: Chroma): KeyEstimate | null {
  if (chroma.length !== 12 || chroma.every((v) => v === 0)) return null;
  const scores: { key: Key; r: number }[] = [];
  for (let pc = 0; pc < 12; pc++) {
    // rotate the profile so its tonic lands on pc
    const major = MAJOR_PROFILE.map((_, i) => MAJOR_PROFILE[(i - pc + 12) % 12]);
    const minor = MINOR_PROFILE.map((_, i) => MINOR_PROFILE[(i - pc + 12) % 12]);
    scores.push({ key: { pc, mode: 'major' }, r: pearson(chroma, major) });
    scores.push({ key: { pc, mode: 'minor' }, r: pearson(chroma, minor) });
  }
  scores.sort((x, y) => y.r - x.r);
  const best = scores[0];
  const sum = scores.reduce((s, { r }) => s + Math.exp((r - best.r) / SOFTMAX_TEMPERATURE), 0);
  return { key: best.key, confidence: 1 / sum };
}

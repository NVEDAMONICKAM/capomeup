import { addChroma, chromaFromSpectrum, emptyChroma, estimateKey } from '../keyDetect';

// Chroma from a list of chords (pitch classes), each weighted by beats.
function chromaOf(chords: [number[], number][]): number[] {
  const c = emptyChroma();
  chords.forEach(([notes, beats]) => notes.forEach((pc) => { c[pc] += beats; }));
  return c;
}

const C = 0, D = 2, E = 4, F = 5, G = 7, A = 9, B = 11;
const Fs = 6, Gs = 8, Cs = 1, Bb = 10;

describe('estimateKey', () => {
  test('G major: G C D G Em', () => {
    const est = estimateKey(chromaOf([[[G, B, D], 8], [[C, E, G], 4], [[D, Fs, A], 4], [[G, B, D], 4], [[E, G, B], 2]]));
    expect(est?.key).toEqual({ pc: G, mode: 'major' });
  });

  test('E major: E A B E C#m', () => {
    const est = estimateKey(chromaOf([[[E, Gs, B], 8], [[A, Cs, E], 4], [[B, 3, Fs], 4], [[Cs, E, Gs], 2]]));
    expect(est?.key).toEqual({ pc: E, mode: 'major' });
  });

  test('A minor: Am Dm E Am (harmonic minor)', () => {
    const est = estimateKey(chromaOf([[[A, C, E], 10], [[D, F, A], 4], [[E, Gs, B], 4], [[A, C, E], 4]]));
    expect(est?.key).toEqual({ pc: A, mode: 'minor' });
  });

  test('F major: F Bb C F', () => {
    const est = estimateKey(chromaOf([[[F, A, C], 8], [[Bb, D, F], 4], [[C, E, G], 4]]));
    expect(est?.key).toEqual({ pc: F, mode: 'major' });
  });

  test('confidence is 0–1 and higher for clearer input', () => {
    const clear = estimateKey(chromaOf([[[G, B, D], 8], [[C, E, G], 4], [[D, Fs, A], 4]]))!;
    const flat = estimateKey([1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.01])!;
    expect(clear.confidence).toBeGreaterThan(0);
    expect(clear.confidence).toBeLessThanOrEqual(1);
    expect(clear.confidence).toBeGreaterThan(flat.confidence);
  });

  test('silence -> null', () => {
    expect(estimateKey(emptyChroma())).toBeNull();
  });
});

describe('chromaFromSpectrum', () => {
  const sampleRate = 48000;
  const fftSize = 8192;
  const binHz = sampleRate / fftSize;
  const spectrum = (peaksHz: number[], peakDb = -20) => {
    const db = new Float32Array(fftSize / 2).fill(-120);
    peaksHz.forEach((hz) => { db[Math.round(hz / binHz)] = peakDb; });
    return db;
  };

  test('a 440 Hz peak is an A', () => {
    const c = chromaFromSpectrum(spectrum([440]), sampleRate, fftSize)!;
    expect(c.indexOf(Math.max(...c))).toBe(A);
    expect(c.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6);
  });

  test('a G major triad lights up G, B and D', () => {
    const c = chromaFromSpectrum(spectrum([196, 246.94, 293.66]), sampleRate, fftSize)!;
    const top3 = c.map((v, i) => [v, i]).sort((x, y) => y[0] - x[0]).slice(0, 3).map(([, i]) => i).sort((x, y) => x - y);
    expect(top3).toEqual([D, G, B]);
  });

  test('silence -> null', () => {
    expect(chromaFromSpectrum(spectrum([], -20), sampleRate, fftSize)).toBeNull();
    expect(chromaFromSpectrum(spectrum([440], -90), sampleRate, fftSize)).toBeNull();
  });

  test('accumulating frames then estimating', () => {
    const total = emptyChroma();
    [[196, 246.94, 293.66], [261.63, 329.63, 392], [293.66, 369.99, 440], [196, 246.94, 293.66]].forEach((chord) => {
      addChroma(total, chromaFromSpectrum(spectrum(chord), sampleRate, fftSize)!);
    });
    expect(estimateKey(total)?.key).toEqual({ pc: G, mode: 'major' });
  });
});

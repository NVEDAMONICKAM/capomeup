import {
  clamp, clampCents, clampSemitones, formatCents, formatCentsShort, formatSemitones, noteName,
  pitchClass, pitchRatio, semitonesBetween, totalSemitones, transposeKey,
} from '../pitch';

describe('pitchRatio', () => {
  test.each([
    [0, 0, 1],
    [12, 0, 2],
    [-12, 0, 0.5],
    [7, 0, 1.4983070768766815],
    [1, 0, 1.0594630943592953],
    [0, 100, 1.0594630943592953],
    [0, -50, 0.9715319411536059],
    [2, -25, Math.pow(2, 1.75 / 12)],
  ])('%i semitones %i cents -> %f', (semis, cents, ratio) => {
    expect(pitchRatio(semis, cents)).toBeCloseTo(ratio, 12);
  });

  test('cents default to 0', () => {
    expect(pitchRatio(-5)).toBeCloseTo(pitchRatio(-5, 0), 15);
  });
});

test('totalSemitones', () => {
  expect(totalSemitones(3, 0)).toBe(3);
  expect(totalSemitones(-2, 50)).toBe(-1.5);
  expect(totalSemitones(0, -50)).toBe(-0.5);
});

describe('clamping', () => {
  test.each([
    [5, 0, 10, 5], [-1, 0, 10, 0], [11, 0, 10, 10], [NaN, 0, 10, 0],
  ])('clamp(%f, %f, %f) = %f', (v, min, max, out) => {
    expect(clamp(v, min, max)).toBe(out);
  });

  test.each([[0, 0], [13, 12], [-13, -12], [2.6, 3], [-100, -12]])('clampSemitones(%f) = %i', (v, out) => {
    expect(clampSemitones(v)).toBe(out);
  });

  test.each([[0, 0], [51, 50], [-51, -50], [12.4, 12]])('clampCents(%f) = %i', (v, out) => {
    expect(clampCents(v)).toBe(out);
  });
});

test('formatting', () => {
  expect(formatSemitones(3)).toBe('+3');
  expect(formatSemitones(0)).toBe('0');
  expect(formatSemitones(-2)).toBe('−2');
  expect(formatCentsShort(12)).toBe('+12\u00A2');
  expect(formatCents(-8)).toBe('−8 ¢');
});

describe('key names', () => {
  test.each([
    ['C', 0], ['c', 0], ['C#', 1], ['Db', 1], ['B#', 0], ['Cb', 11], ['F♯', 6], ['B♭', 10], ['H', null], ['Am', null], ['', null],
  ])('pitchClass(%s) = %p', (name, pc) => {
    expect(pitchClass(name)).toBe(pc);
  });

  test('noteName wraps and respects spelling', () => {
    expect(noteName(1)).toBe('C#');
    expect(noteName(1, true)).toBe('Db');
    expect(noteName(-1)).toBe('B');
    expect(noteName(14)).toBe('D');
  });

  test.each([
    ['G', 'E', -3], ['E', 'G', 3], ['C', 'C', 0], ['C', 'F#', -6], ['C', 'F', 5], ['Bb', 'C', 2], ['X', 'C', null],
  ])('semitonesBetween(%s, %s) = %p', (from, to, out) => {
    expect(semitonesBetween(from, to)).toBe(out);
  });

  test('transposeKey', () => {
    expect(transposeKey('G', -3)).toBe('E');
    expect(transposeKey('A', 1, true)).toBe('Bb');
    expect(transposeKey('nope', 1)).toBeNull();
  });
});

import {
  effectiveKey, Key, keyLabel, keyName, mod12, noteLabel, parseKey, playingKey, resolveShift,
  sameKey, shiftForTarget, songId,
} from '../keys';

const k = (pc: number, mode: Key['mode'] = 'major'): Key => ({ pc, mode });

describe('spelling (same table as the Chords page)', () => {
  test.each([
    [1, 'sharps', 'C#'], [1, 'flats', 'Db'], [10, 'sharps', 'A#'], [10, 'flats', 'Bb'], [4, 'flats', 'E'], [-1, 'sharps', 'B'], [13, 'flats', 'Db'],
  ] as const)('noteLabel(%i, %s) = %s', (pc, spelling, out) => {
    expect(noteLabel(pc, spelling)).toBe(out);
  });

  test('keyLabel / keyName', () => {
    expect(keyLabel(k(4), 'sharps')).toBe('E');
    expect(keyLabel(k(1, 'minor'), 'sharps')).toBe('C#m');
    expect(keyLabel(k(10, 'minor'), 'flats')).toBe('Bbm');
    expect(keyName(k(6, 'minor'), 'flats')).toBe('Gb minor');
  });
});

describe('recording key + shift -> playing key', () => {
  test.each([
    [4, -2, 2], [4, 0, 4], [7, 5, 0], [0, -1, 11], [11, 1, 0], [9, 12, 9], [9, -12, 9], [2, -7, 7],
  ])('%i shifted %i -> %i', (from, shift, to) => {
    expect(playingKey(k(from), shift)).toEqual(k(to));
  });

  test('mode is kept', () => {
    expect(playingKey(k(9, 'minor'), 3)).toEqual(k(0, 'minor'));
  });
});

describe('recording key + target -> shift (shortest, −6…+5)', () => {
  test.each([
    [4, 2, -2],  // E -> D
    [2, 4, 2],   // D -> E
    [7, 4, -3],  // G -> E (not +9)
    [4, 7, 3],   // E -> G
    [0, 6, -6],  // tritone goes down
    [6, 0, -6],
    [0, 5, 5],   // C -> F up a fourth
    [0, 7, -5],  // C -> G down a fourth
    [11, 0, 1],  // B -> C wraps
    [0, 11, -1],
    [9, 9, 0],
  ])('%i -> %i = %i', (from, target, shift) => {
    expect(shiftForTarget(k(from), target)).toBe(shift);
    expect(playingKey(k(from), shift).pc).toBe(target);
  });
});

describe('resolveShift', () => {
  test('target + known recording key wins over the stepper', () => {
    expect(resolveShift(k(4), 2, 5)).toBe(-2);
  });
  test('no target: stepper value stands', () => {
    expect(resolveShift(k(4), null, 5)).toBe(5);
  });
  test('target but unknown recording key: stepper value stands', () => {
    expect(resolveShift(null, 2, 3)).toBe(3);
  });
  test('correcting the recording key recomputes the shift for the same target', () => {
    expect(resolveShift(k(4), 2, 0)).toBe(-2); // detected E, play in D
    expect(resolveShift(k(5), 2, -2)).toBe(-3); // corrected to F, still D
  });
});

test('effectiveKey prefers the override', () => {
  expect(effectiveKey(k(4), null)).toEqual(k(4));
  expect(effectiveKey(k(4), k(5))).toEqual(k(5));
  expect(effectiveKey(null, k(5))).toEqual(k(5));
  expect(effectiveKey(null, null)).toBeNull();
});

test('sameKey', () => {
  expect(sameKey(k(4), k(4))).toBe(true);
  expect(sameKey(k(4), k(4, 'minor'))).toBe(false);
  expect(sameKey(null, null)).toBe(true);
  expect(sameKey(k(4), null)).toBe(false);
});

test.each([
  [{ pc: 4, mode: 'major' }, k(4)],
  [{ pc: 11, mode: 'minor' }, k(11, 'minor')],
  [{ pc: 12, mode: 'major' }, null],
  [{ pc: 1.5, mode: 'major' }, null],
  [{ pc: 1, mode: 'dorian' }, null],
  ['E', null],
  [null, null],
])('parseKey(%p)', (input, out) => {
  expect(parseKey(input)).toEqual(out);
});

test('songId', () => {
  expect(songId('  Amazing   Grace ')).toBe('amazing grace');
  expect(songId('AMAZING GRACE')).toBe(songId('amazing grace'));
  expect(songId('   ')).toBe('');
});

test('mod12', () => {
  expect(mod12(-1)).toBe(11);
  expect(mod12(24)).toBe(0);
});

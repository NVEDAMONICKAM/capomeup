// Pure maths for the Practice Room. No DOM or Web Audio here, so it's all
// unit-testable.

export const SEMITONE_MIN = -12;
export const SEMITONE_MAX = 12;
export const CENTS_MIN = -50;
export const CENTS_MAX = 50;
export const VOLUME_MIN = 0;
export const VOLUME_MAX = 1;

export function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function clampSemitones(value: number): number {
  return clamp(Math.round(value), SEMITONE_MIN, SEMITONE_MAX);
}

export function clampCents(value: number): number {
  return clamp(Math.round(value), CENTS_MIN, CENTS_MAX);
}

/** Total shift in (fractional) semitones, e.g. +2 and -25 cents -> 1.75. */
export function totalSemitones(semitones: number, cents: number): number {
  return semitones + cents / 100;
}

/** Frequency ratio for a shift: 2^((semitones + cents/100) / 12). */
export function pitchRatio(semitones: number, cents = 0): number {
  return Math.pow(2, totalSemitones(semitones, cents) / 12);
}

/** "+3", "0", "−2" (with a real minus sign, for display). */
export function formatSemitones(value: number): string {
  if (value > 0) return `+${value}`;
  if (value < 0) return `−${Math.abs(value)}`;
  return '0';
}

/** Compact form for badges and suffixes: "+12¢", "−8¢". */
export function formatCentsShort(value: number): string {
  return `${formatSemitones(value)}\u00A2`;
}

/** "+12 ¢", "0 ¢", "−8 ¢". */
export function formatCents(value: number): string {
  return `${formatSemitones(value)} ¢`;
}

// Key-name maths, for v2 (key detection / "from key X to key Y").
const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'] as const;
const NATURALS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Pitch class (0–11) of a note name like "Bb", "F#", "C♯"; null if not a note. */
export function pitchClass(name: string): number | null {
  const match = /^([A-Ga-g])([#b♯♭]?)$/.exec(name.trim());
  if (!match) return null;
  const base = NATURALS[match[1].toUpperCase()];
  const accidental = match[2];
  const offset = accidental === '#' || accidental === '♯' ? 1 : accidental === 'b' || accidental === '♭' ? -1 : 0;
  return (base + offset + 12) % 12;
}

export function noteName(pc: number, useFlats = false): string {
  const index = ((Math.round(pc) % 12) + 12) % 12;
  return (useFlats ? FLAT_NAMES : SHARP_NAMES)[index];
}

/**
 * Smallest shift (−6…+5, ties go down) that moves `from` to `to`,
 * e.g. G -> E is −3, not +9. Null if either name isn't a note.
 */
export function semitonesBetween(from: string, to: string): number | null {
  const a = pitchClass(from);
  const b = pitchClass(to);
  if (a === null || b === null) return null;
  const up = (b - a + 12) % 12;
  return up > 5 ? up - 12 : up;
}

/** Key name after shifting, e.g. transposeKey('G', -3) -> 'E'. */
export function transposeKey(key: string, semitones: number, useFlats = false): string | null {
  const pc = pitchClass(key);
  return pc === null ? null : noteName(pc + semitones, useFlats);
}

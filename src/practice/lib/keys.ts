// Musical keys for the Practice Room: spelling, recording key -> playing key,
// and target key -> shift. Pure, unit-tested. Shares the note table with the
// Chords page so keys are spelled the same way there and here.
import { newKeys } from '../../backend/Keys';

export type Mode = 'major' | 'minor';
export type Spelling = 'sharps' | 'flats';

export interface Key {
  /** Pitch class of the tonic, 0 = C … 11 = B. */
  pc: number;
  mode: Mode;
}

export const PITCH_CLASSES: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

export function mod12(n: number): number {
  return ((Math.round(n) % 12) + 12) % 12;
}

/** Note name in the Chords page's spelling (newKeys: column 0 flats, 1 sharps). */
export function noteLabel(pc: number, spelling: Spelling): string {
  return (newKeys as string[][])[mod12(pc)][spelling === 'sharps' ? 1 : 0];
}

/** "E", "C#m", "Bbm". */
export function keyLabel(key: Key, spelling: Spelling): string {
  return noteLabel(key.pc, spelling) + (key.mode === 'minor' ? 'm' : '');
}

/** Long form for screen readers: "E major", "C# minor". */
export function keyName(key: Key, spelling: Spelling): string {
  return `${noteLabel(key.pc, spelling)} ${key.mode}`;
}

export function sameKey(a: Key | null, b: Key | null): boolean {
  return a === b || (!!a && !!b && a.pc === b.pc && a.mode === b.mode);
}

/** The override if set, otherwise the detected key. */
export function effectiveKey(detected: Key | null, override: Key | null): Key | null {
  return override ?? detected;
}

/** Key you hear after shifting by `semitones` (cents don't change the name). */
export function playingKey(recording: Key, semitones: number): Key {
  return { pc: mod12(recording.pc + semitones), mode: recording.mode };
}

/**
 * Shift that moves `recording` to the target tonic by the shortest interval:
 * −6…+5, a tritone resolving to −6 (down). Mode is kept.
 */
export function shiftForTarget(recording: Key, targetPc: number): number {
  const up = mod12(targetPc - recording.pc);
  return up >= 6 ? up - 12 : up;
}

/**
 * The shift to use: follows the target key when there is one and the
 * recording key is known; otherwise the stepper's value stands.
 */
export function resolveShift(recording: Key | null, targetPc: number | null, semitones: number): number {
  return recording !== null && targetPc !== null ? shiftForTarget(recording, targetPc) : semitones;
}

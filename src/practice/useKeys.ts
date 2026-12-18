// Key state for the Practice Room: detected key, manual override (for the
// current share only), optional target ("play in") key, and spelling.
//
// Shift rules ("last action wins"):
// - Picking a target key sets the shift to reach it (shortest interval) and
//   keeps following it: correcting the recording key recomputes the shift.
// - Nudging the stepper (buttons or arrow keys) clears the target, so a manual
//   shift is never overwritten.
import { useCallback, useEffect, useRef, useState } from 'react';
import { KeyEstimate } from './lib/keyDetect';
import { startKeyDetection } from './lib/keyDetector';
import { effectiveKey, Key, playingKey, shiftForTarget, Spelling } from './lib/keys';
import type { PracticeAudio } from './usePracticeAudio';

export const SPELLING_KEY = 'practiceRoom:spelling:v1';

export type DetectionStatus = 'idle' | 'listening' | 'done';

function readSpelling(): Spelling {
  try {
    return window.localStorage.getItem(SPELLING_KEY) === 'flats' ? 'flats' : 'sharps';
  } catch {
    return 'sharps';
  }
}

export interface KeyState {
  spelling: Spelling;
  setSpelling(value: Spelling): void;
  detection: { status: DetectionStatus; estimate: KeyEstimate | null; progress: number };
  detectAgain(): void;
  override: Key | null;
  setOverride(key: Key | null): void;
  /** Override if set, otherwise detected; null if neither. */
  recordingKey: Key | null;
  /** recordingKey shifted by the current semitones (null if unknown). */
  shiftedKey: Key | null;
  targetPc: number | null;
  setTarget(pc: number | null): void;
  /** Manual stepper change: clears the target. */
  nudge(delta: number): void;
  /** Back to the original key: no target, 0 semitones, 0 cents. */
  resetShift(): void;
}

export function useKeys(audio: PracticeAudio): KeyState {
  const { analyser, sourceSerial, semitones, setSemitones, stepSemitones, setCents } = audio;

  const [spelling, setSpellingState] = useState<Spelling>(readSpelling);
  const [status, setStatus] = useState<DetectionStatus>('idle');
  const [estimate, setEstimate] = useState<KeyEstimate | null>(null);
  const [progress, setProgress] = useState(0);
  const [detectRun, setDetectRun] = useState(0);
  const [override, setOverrideState] = useState<Key | null>(null);
  const [targetPc, setTargetPc] = useState<number | null>(null);

  const setSpelling = useCallback((value: Spelling) => {
    setSpellingState(value);
    try {
      window.localStorage.setItem(SPELLING_KEY, value);
    } catch {
      // per-session only
    }
  }, []);

  // New source (connect / Change tab): a correction belongs to the last song.
  useEffect(() => {
    if (sourceSerial !== 0) setOverrideState(null);
  }, [sourceSerial]);

  // Detection: runs on every new source and on "Detect again".
  useEffect(() => {
    if (!analyser) {
      setStatus('idle');
      setEstimate(null);
      setProgress(0);
      return undefined;
    }
    setStatus('listening');
    setEstimate(null);
    setProgress(0);
    return startKeyDetection(analyser, {
      onProgress: setProgress,
      onResult: (result) => {
        setEstimate(result);
        setStatus('done');
      },
    });
  }, [analyser, sourceSerial, detectRun]);

  const detectAgain = useCallback(() => setDetectRun((n) => n + 1), []);

  const recordingKey = effectiveKey(estimate?.key ?? null, override);
  const recordingPc = recordingKey?.pc ?? null;
  const recordingMode = recordingKey?.mode ?? null;
  const latestRef = useRef({ estimate, override, targetPc });
  latestRef.current = { estimate, override, targetPc };

  // Following a target: set the shift in the same update as the choice, so
  // the stepper and "Now playing in" never show a stale value.
  const followTarget = useCallback(
    (recording: Key | null, target: number | null) => {
      if (recording && target !== null) setSemitones(shiftForTarget(recording, target));
    },
    [setSemitones]
  );

  const setOverride = useCallback(
    (key: Key | null) => {
      setOverrideState(key);
      const { estimate: est, targetPc: target } = latestRef.current;
      followTarget(effectiveKey(est?.key ?? null, key), target);
    },
    [followTarget]
  );

  // Also recompute when the recording key changes on its own (a detection
  // result arriving).
  useEffect(() => {
    if (recordingPc === null || recordingMode === null || targetPc === null) return;
    setSemitones(shiftForTarget({ pc: recordingPc, mode: recordingMode }, targetPc));
  }, [recordingPc, recordingMode, targetPc, setSemitones]);

  const setTarget = useCallback(
    (pc: number | null) => {
      setTargetPc(pc);
      const { estimate: est, override: current } = latestRef.current;
      followTarget(effectiveKey(est?.key ?? null, current), pc);
    },
    [followTarget]
  );

  const nudge = useCallback(
    (delta: number) => {
      setTargetPc(null);
      stepSemitones(delta);
    },
    [stepSemitones]
  );

  const resetShift = useCallback(() => {
    setTargetPc(null);
    setSemitones(0);
    setCents(0);
  }, [setSemitones, setCents]);

  return {
    spelling,
    setSpelling,
    detection: { status, estimate, progress },
    detectAgain,
    override,
    setOverride,
    recordingKey,
    shiftedKey: recordingKey ? playingKey(recordingKey, semitones) : null,
    targetPc,
    setTarget,
    nudge,
    resetShift,
  };
}

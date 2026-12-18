// Key state for the Practice Room: detected key, manual override (saved per
// song), optional target ("play in") key, and spelling.
//
// Shift rules ("last action wins"):
// - Picking a target key sets the shift to reach it (shortest interval) and
//   keeps following it: correcting the recording key recomputes the shift.
// - Nudging the stepper (buttons or arrow keys) clears the target, so a manual
//   shift is never overwritten.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { KeyEstimate } from './lib/keyDetect';
import { startKeyDetection } from './lib/keyDetector';
import { effectiveKey, Key, parseKey, playingKey, shiftForTarget, songId, Spelling } from './lib/keys';
import { isGenericLabel } from './lib/sources/tabSource';
import type { PracticeAudio } from './usePracticeAudio';

export const OVERRIDES_KEY = 'practiceRoom:keyOverrides:v1';
export const SPELLING_KEY = 'practiceRoom:spelling:v1';

export type DetectionStatus = 'idle' | 'listening' | 'done';

interface StoredOverride {
  name: string;
  pc: number;
  mode: string;
}

type OverrideStore = Record<string, StoredOverride>;

function readStore(): OverrideStore {
  try {
    const raw = window.localStorage.getItem(OVERRIDES_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed) ? (parsed as OverrideStore) : {};
  } catch {
    return {};
  }
}

function writeStore(store: OverrideStore): void {
  try {
    window.localStorage.setItem(OVERRIDES_KEY, JSON.stringify(store));
  } catch {
    // storage full or blocked: the override still works for this session
  }
}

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
  songName: string;
  setSongName(value: string): void;
  /** Call when the song name is final (blur / Enter / picked from the list). */
  commitSongName(value?: string): void;
  savedSongNames: string[];
}

export function useKeys(audio: PracticeAudio): KeyState {
  const { analyser, sourceSerial, sourceLabel, semitones, setSemitones, stepSemitones, setCents } = audio;

  const [spelling, setSpellingState] = useState<Spelling>(readSpelling);
  const [status, setStatus] = useState<DetectionStatus>('idle');
  const [estimate, setEstimate] = useState<KeyEstimate | null>(null);
  const [progress, setProgress] = useState(0);
  const [detectRun, setDetectRun] = useState(0);
  const [override, setOverrideState] = useState<Key | null>(null);
  const [targetPc, setTargetPc] = useState<number | null>(null);
  const [songName, setSongName] = useState('');
  const [store, setStore] = useState<OverrideStore>(readStore);

  const songIdRef = useRef('');
  const overrideRef = useRef<Key | null>(null);
  overrideRef.current = override;

  const setSpelling = useCallback((value: Spelling) => {
    setSpellingState(value);
    try {
      window.localStorage.setItem(SPELLING_KEY, value);
    } catch {
      // per-session only
    }
  }, []);

  const updateStore = useCallback((id: string, key: Key | null, name: string) => {
    const next = { ...readStore() };
    if (key) next[id] = { name: name.trim(), pc: key.pc, mode: key.mode };
    else delete next[id];
    writeStore(next);
    setStore(next);
  }, []);

  const commitSongName = useCallback(
    (value?: string) => {
      const name = value ?? songName;
      const id = songId(name);
      if (id === songIdRef.current) return;
      songIdRef.current = id;
      if (!id) return;
      const saved = parseKey(readStore()[id]);
      if (saved) setOverrideState(saved);
      // Named the song after correcting its key: remember the correction.
      else if (overrideRef.current) updateStore(id, overrideRef.current, name);
    },
    [songName, updateStore]
  );

  const commitSongNameRef = useRef(commitSongName);
  commitSongNameRef.current = commitSongName;

  // New source (connect / Change tab): forget the last song's override and
  // suggest a name if the browser gave a real one.
  useEffect(() => {
    if (sourceSerial === 0) return;
    setOverrideState(null);
    songIdRef.current = '';
    const suggested = isGenericLabel(sourceLabel) ? '' : sourceLabel ?? '';
    setSongName(suggested);
    if (suggested) commitSongNameRef.current(suggested);
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
  const latestRef = useRef({ estimate, targetPc });
  latestRef.current = { estimate, targetPc };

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
      const id = songIdRef.current;
      if (id) updateStore(id, key, songName);
    },
    [songName, updateStore, followTarget]
  );
  const recordingPc = recordingKey?.pc ?? null;
  const recordingMode = recordingKey?.mode ?? null;

  // Also recompute when the recording key changes on its own (a detection
  // result arriving, or a saved override loading for a named song).
  useEffect(() => {
    if (recordingPc === null || recordingMode === null || targetPc === null) return;
    setSemitones(shiftForTarget({ pc: recordingPc, mode: recordingMode }, targetPc));
  }, [recordingPc, recordingMode, targetPc, setSemitones]);

  const setTarget = useCallback(
    (pc: number | null) => {
      setTargetPc(pc);
      followTarget(effectiveKey(latestRef.current.estimate?.key ?? null, overrideRef.current), pc);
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

  const savedSongNames = useMemo(
    () => Object.values(store).map((entry) => entry.name).filter(Boolean).sort((a, b) => a.localeCompare(b)),
    [store]
  );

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
    songName,
    setSongName,
    commitSongName,
    savedSongNames,
  };
}

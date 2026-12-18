// React state for the Practice Room: owns the AudioContext, engine and
// current source, and keeps them in step with the controls.

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPitchEngine, EngineSettings, PitchEngine } from './lib/audioEngine';
import { clampCents, clampSemitones, clamp, VOLUME_MAX, VOLUME_MIN } from './lib/pitch';
import { createTabSource, requestTabStream } from './lib/sources/tabSource';
import { PracticeSource, SourceError } from './lib/sources/types';

export type PracticeStatus = 'idle' | 'connecting' | 'live';

export interface PracticeAudio extends EngineSettings {
  status: PracticeStatus;
  /** Muting keeps `volume` so unmuting restores it. */
  muted: boolean;
  /** FFT of the unshifted input while live (for key detection). */
  analyser: AnalyserNode | null;
  /** Changes every time a new source connects (Change tab included). */
  sourceSerial: number;
  error: string | null;
  sourceLabel: string | null;
  videoStream: MediaStream | null;
  latencyMs: number | null;
  connectTab(): void;
  disconnect(): void;
  stepSemitones(delta: number): void;
  setSemitones(value: number): void;
  setCents(value: number): void;
  setVolume(value: number): void;
  setMuted(value: boolean): void;
  setBypass(value: boolean): void;
  toggleBypass(): void;
  clearError(): void;
}

const DEFAULTS: EngineSettings = { semitones: 0, cents: 0, bypass: false, volume: 1 };

export function usePracticeAudio(): PracticeAudio {
  const [status, setStatus] = useState<PracticeStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [sourceLabel, setSourceLabel] = useState<string | null>(null);
  const [videoStream, setVideoStream] = useState<MediaStream | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [semitones, setSemitonesState] = useState(DEFAULTS.semitones);
  const [cents, setCentsState] = useState(DEFAULTS.cents);
  const [volume, setVolumeState] = useState(DEFAULTS.volume);
  const [bypass, setBypassState] = useState(DEFAULTS.bypass);
  const [muted, setMutedState] = useState(false);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const [sourceSerial, setSourceSerial] = useState(0);

  const contextRef = useRef<AudioContext | null>(null);
  const enginePromiseRef = useRef<Promise<PitchEngine> | null>(null);
  const engineRef = useRef<PitchEngine | null>(null);
  const sourceRef = useRef<PracticeSource | null>(null);
  const busyRef = useRef(false);
  const mountedRef = useRef(false);
  const settingsRef = useRef<EngineSettings>(DEFAULTS);
  // What the engine's volume gain should be.
  const outputVolume = muted ? 0 : volume;
  settingsRef.current = { semitones, cents, volume: outputVolume, bypass };

  // Stop the source, close the engine and context. Leaves the controls as
  // they are so the next song starts with the same settings.
  const teardown = useCallback(() => {
    const source = sourceRef.current;
    const enginePromise = enginePromiseRef.current;
    const context = contextRef.current;
    sourceRef.current = null;
    engineRef.current = null;
    enginePromiseRef.current = null;
    contextRef.current = null;
    if (source) source.dispose();
    if (enginePromise) {
      enginePromise.then((engine) => engine.dispose()).catch(() => {
        if (context && context.state !== 'closed') void context.close();
      });
    } else if (context && context.state !== 'closed') {
      void context.close();
    }
    if (mountedRef.current) {
      setStatus('idle');
      setSourceLabel(null);
      setVideoStream(null);
      setLatencyMs(null);
      setAnalyser(null);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      teardown();
    };
  }, [teardown]);

  const connectTab = useCallback(() => {
    if (busyRef.current) return;
    busyRef.current = true;
    setError(null);
    const wasLive = sourceRef.current !== null;
    if (!wasLive) setStatus('connecting');

    // Both of these need the click's user activation, so they start
    // synchronously, before any await.
    const streamPromise = requestTabStream();
    if (!contextRef.current) contextRef.current = new AudioContext({ latencyHint: 'interactive' });
    const context = contextRef.current;
    void context.resume();
    if (!enginePromiseRef.current) {
      enginePromiseRef.current = createPitchEngine(context, settingsRef.current);
    }
    const enginePromise = enginePromiseRef.current;

    (async () => {
      let stream: MediaStream;
      try {
        stream = await streamPromise;
      } catch (err) {
        if (!(err instanceof SourceError && err.code === 'cancelled')) {
          setError(err instanceof Error ? err.message : 'Could not share that tab.');
        }
        // Cancelling "Change tab" keeps the current share going.
        if (!wasLive) teardown();
        return;
      }

      let engine: PitchEngine;
      try {
        engine = await enginePromise;
      } catch {
        stream.getTracks().forEach((track) => track.stop());
        setError("Couldn't start the pitch shifter in this browser.");
        teardown();
        return;
      }

      // Unmounted, or disconnected while the picker was open.
      if (!mountedRef.current || contextRef.current !== context) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      const previous = sourceRef.current;
      const source = createTabSource(context, stream);
      sourceRef.current = source;
      engineRef.current = engine;
      if (previous) previous.dispose();
      source.onEnded(() => {
        if (sourceRef.current === source) teardown();
      });
      engine.connectSource(source.node);
      // Settings may have changed while the picker was open.
      const latest = settingsRef.current;
      engine.setPitch(latest.semitones, latest.cents);
      engine.setBypass(latest.bypass);
      engine.setVolume(latest.volume);

      setSourceLabel(source.label);
      setVideoStream(source.videoStream);
      setLatencyMs(Math.round(engine.latencySeconds * 1000));
      setAnalyser(engine.analyser);
      setSourceSerial((n) => n + 1);
      setStatus('live');
    })().finally(() => {
      busyRef.current = false;
    });
  }, [teardown]);

  const disconnect = useCallback(() => {
    setError(null);
    teardown();
  }, [teardown]);

  useEffect(() => {
    engineRef.current?.setPitch(semitones, cents);
  }, [semitones, cents]);

  useEffect(() => {
    engineRef.current?.setBypass(bypass);
  }, [bypass]);

  useEffect(() => {
    engineRef.current?.setVolume(outputVolume);
  }, [outputVolume]);

  const stepSemitones = useCallback((delta: number) => {
    setSemitonesState((s) => clampSemitones(s + delta));
  }, []);
  const setSemitones = useCallback((value: number) => setSemitonesState(clampSemitones(value)), []);
  const setCents = useCallback((value: number) => setCentsState(clampCents(value)), []);
  const setVolume = useCallback((value: number) => setVolumeState(clamp(value, VOLUME_MIN, VOLUME_MAX)), []);
  const setMuted = useCallback((value: boolean) => setMutedState(value), []);
  const setBypass = useCallback((value: boolean) => setBypassState(value), []);
  const toggleBypass = useCallback(() => setBypassState((b) => !b), []);
  const clearError = useCallback(() => setError(null), []);

  return {
    status, error, sourceLabel, videoStream, latencyMs, analyser, sourceSerial,
    semitones, cents, volume, muted, bypass,
    connectTab, disconnect, stepSemitones, setSemitones, setCents, setVolume, setMuted, setBypass, toggleBypass, clearError,
  };
}

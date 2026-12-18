// The Web Audio graph for the Practice Room. Source-agnostic: a source hands
// us an AudioNode (tab capture now, an audio file in v2) and we route it.
//
//            ┌─> stretch (pitch shift) ──> wetGain ─┐
//  source ─> input                                   ├─> volume ─> destination
//            └─> dryDelay (= stretch latency) ─> dryGain ─┘
//
// Bypass crossfades wet/dry rather than setting pitch to 0, so "Original" is
// the untouched signal. The dry path is delayed by the shifter's latency so
// A/B switching doesn't jump in time.
//
// `analyser` taps `input` (before shifting) for key detection, so it always
// hears the recording's own key.

import type { StretchNode } from 'signalsmith-stretch';
import { loadStretch } from './loadStretch';
import { clamp, totalSemitones, VOLUME_MAX, VOLUME_MIN } from './pitch';

export interface PitchEngine {
  readonly context: AudioContext;
  /** Extra delay the shifter adds, in seconds (both paths are delayed by it). */
  readonly latencySeconds: number;
  /** FFT of the unshifted input, for key detection. Not connected to the output. */
  readonly analyser: AnalyserNode;
  connectSource(node: AudioNode): void;
  disconnectSource(): void;
  setPitch(semitones: number, cents: number): void;
  setBypass(bypass: boolean): void;
  setVolume(volume: number): void;
  dispose(): Promise<void>;
}

export interface EngineSettings {
  semitones: number;
  cents: number;
  bypass: boolean;
  volume: number;
}

/** Crossfade/ramp time constant; ~5 time constants ≈ 25 ms to settle. */
const RAMP_SECONDS = 0.005;
/** Fallback if the shifter doesn't report its latency. */
const DEFAULT_LATENCY_SECONDS = 0.15;
const MAX_DELAY_SECONDS = 1;
export const ANALYSER_FFT_SIZE = 8192;

export async function createPitchEngine(context: AudioContext, initial: EngineSettings): Promise<PitchEngine> {
  // Lazy-loaded so the ~48 KB (gzipped) WASM engine is only fetched here.
  const SignalsmithStretch = await loadStretch();
  const stretch: StretchNode = await SignalsmithStretch(context);

  const input = context.createGain();
  const wetGain = context.createGain();
  const dryGain = context.createGain();
  const dryDelay = context.createDelay(MAX_DELAY_SECONDS);
  const volume = context.createGain();
  const analyser = context.createAnalyser();
  analyser.fftSize = ANALYSER_FFT_SIZE;
  analyser.smoothingTimeConstant = 0;

  input.connect(stretch);
  stretch.connect(wetGain);
  input.connect(dryDelay);
  input.connect(analyser);
  dryDelay.connect(dryGain);
  wetGain.connect(volume);
  dryGain.connect(volume);
  volume.connect(context.destination);

  // Not compensating for pitch changes: semitones apply from "now".
  await stretch.schedule({ active: true, semitones: totalSemitones(initial.semitones, initial.cents) });

  let latencySeconds = DEFAULT_LATENCY_SECONDS;
  try {
    const reported = await stretch.latency();
    if (Number.isFinite(reported) && reported > 0) latencySeconds = Math.min(reported, MAX_DELAY_SECONDS);
  } catch {
    // keep the fallback
  }
  dryDelay.delayTime.value = latencySeconds;
  wetGain.gain.value = initial.bypass ? 0 : 1;
  dryGain.gain.value = initial.bypass ? 1 : 0;
  volume.gain.value = clamp(initial.volume, VOLUME_MIN, VOLUME_MAX);

  let source: AudioNode | null = null;
  let disposed = false;

  const ramp = (param: AudioParam, value: number) => {
    const now = context.currentTime;
    param.cancelScheduledValues(now);
    param.setValueAtTime(param.value, now);
    param.setTargetAtTime(value, now, RAMP_SECONDS);
  };

  return {
    context,
    latencySeconds,
    analyser,
    connectSource(node) {
      if (disposed) return;
      if (source) source.disconnect();
      source = node;
      node.connect(input);
    },
    disconnectSource() {
      if (source) source.disconnect();
      source = null;
    },
    setPitch(semitones, cents) {
      if (disposed) return;
      void stretch.schedule({ semitones: totalSemitones(semitones, cents) });
    },
    setBypass(bypass) {
      if (disposed) return;
      ramp(wetGain.gain, bypass ? 0 : 1);
      ramp(dryGain.gain, bypass ? 1 : 0);
    },
    setVolume(value) {
      if (disposed) return;
      ramp(volume.gain, clamp(value, VOLUME_MIN, VOLUME_MAX));
    },
    async dispose() {
      if (disposed) return;
      disposed = true;
      if (source) source.disconnect();
      source = null;
      try {
        await stretch.stop();
      } catch {
        // the context may already be closed
      }
      stretch.port.close();
      [input, stretch, wetGain, dryDelay, dryGain, volume, analyser].forEach((n) => n.disconnect());
      if (context.state !== 'closed') await context.close();
    },
  };
}

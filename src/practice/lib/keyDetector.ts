// Runs key detection on an AnalyserNode: samples the spectrum every 100 ms,
// accumulates chroma over ~15 s of audible audio (silence and pauses don't
// count), then reports one estimate.
import { addChroma, Chroma, chromaFromSpectrum, emptyChroma, estimateKey, KeyEstimate } from './keyDetect';

export const FRAME_MS = 100;
export const FRAMES_NEEDED = 150; // ~15 s of audible audio

export interface DetectorCallbacks {
  onProgress?(fraction: number): void;
  onResult(estimate: KeyEstimate | null): void;
}

/** Starts detection; returns a function that stops it. */
export function startKeyDetection(analyser: AnalyserNode, callbacks: DetectorCallbacks): () => void {
  const spectrum = new Float32Array(analyser.frequencyBinCount);
  const total: Chroma = emptyChroma();
  let frames = 0;
  let stopped = false;

  const timer = window.setInterval(() => {
    if (stopped) return;
    analyser.getFloatFrequencyData(spectrum);
    const frame = chromaFromSpectrum(spectrum, analyser.context.sampleRate, analyser.fftSize);
    if (!frame) return;
    addChroma(total, frame);
    frames += 1;
    callbacks.onProgress?.(frames / FRAMES_NEEDED);
    if (frames >= FRAMES_NEEDED) {
      stop();
      callbacks.onResult(estimateKey(total));
    }
  }, FRAME_MS);

  function stop() {
    stopped = true;
    window.clearInterval(timer);
  }
  return stop;
}

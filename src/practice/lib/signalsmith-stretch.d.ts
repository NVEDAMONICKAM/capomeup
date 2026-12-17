// Types for the parts of signalsmith-stretch (MIT) we use. The package ships
// no typings. See node_modules/signalsmith-stretch/README.md.
declare module 'signalsmith-stretch' {
  export interface StretchSchedule {
    /** Audio-context time the change applies at (defaults to now). */
    outputTime?: number;
    active?: boolean;
    /** Buffer mode only (v2 file source). */
    input?: number;
    rate?: number;
    semitones?: number;
    tonalityHz?: number;
    formantSemitones?: number;
    formantCompensation?: boolean;
    formantBaseHz?: number;
    loopStart?: number;
    loopEnd?: number;
  }

  export interface StretchConfig {
    blockMs?: number | null;
    intervalMs?: number;
    splitComputation?: boolean;
    preset?: 'default' | 'cheaper';
  }

  export interface StretchNode extends AudioWorkletNode {
    inputTime: number;
    schedule(change: StretchSchedule, adjustPrevious?: boolean): Promise<unknown>;
    start(when?: number): Promise<unknown>;
    stop(when?: number): Promise<unknown>;
    /** Live-input latency in seconds. */
    latency(): Promise<number>;
    configure(config: StretchConfig): Promise<unknown>;
    addBuffers(channels: Float32Array[]): Promise<number>;
    dropBuffers(toSeconds?: number): Promise<{ start: number; end: number }>;
    setUpdateInterval(seconds: number, callback?: (inputTime: number) => void): Promise<unknown>;
  }

  export default function SignalsmithStretch(
    context: BaseAudioContext,
    options?: AudioWorkletNodeOptions
  ): Promise<StretchNode>;
}

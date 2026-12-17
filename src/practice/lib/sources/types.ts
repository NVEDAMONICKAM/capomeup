// A source feeds audio into the engine. v1 has the shared tab; v2 can add a
// file source implementing the same interface.
export type SourceKind = 'tab' | 'file';

export interface PracticeSource {
  readonly kind: SourceKind;
  /** Human-readable name for the UI. */
  readonly label: string;
  /** Audio output, created in the engine's AudioContext. */
  readonly node: AudioNode;
  /** Video to preview (tab capture), or null. */
  readonly videoStream: MediaStream | null;
  /** Called once if the source stops by itself (e.g. Chrome's "Stop sharing"). */
  onEnded(callback: () => void): void;
  /** Stop everything this source owns. Safe to call more than once. */
  dispose(): void;
}

export class SourceError extends Error {
  constructor(public readonly code: 'cancelled' | 'no-audio' | 'unsupported' | 'failed', message: string) {
    super(message);
    this.name = 'SourceError';
  }
}

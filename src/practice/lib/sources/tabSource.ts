// Tab capture via getDisplayMedia.

import { PracticeSource, SourceError } from './types';

// Chrome-only constraints that TypeScript 4.9's DOM types don't know about.
interface TabAudioConstraints extends MediaTrackConstraints {
  suppressLocalAudioPlayback?: boolean;
}

interface TabDisplayMediaOptions {
  video: boolean | MediaTrackConstraints;
  audio: TabAudioConstraints;
  selfBrowserSurface?: 'include' | 'exclude';
  systemAudio?: 'include' | 'exclude';
  surfaceSwitching?: 'include' | 'exclude';
  monitorTypeSurfaces?: 'include' | 'exclude';
  preferCurrentTab?: boolean;
}

interface DisplayMediaDevices {
  getDisplayMedia(options: TabDisplayMediaOptions): Promise<MediaStream>;
}

export const NO_AUDIO_MESSAGE =
  "No audio was shared — when picking the tab, make sure 'Share tab audio' is on.";

const TAB_OPTIONS: TabDisplayMediaOptions = {
  // Chrome requires video; we use it for the preview. Prefer tab surfaces.
  video: { displaySurface: 'browser' } as MediaTrackConstraints,
  audio: {
    // Mutes the tab's own playback; the captured audio still reaches us.
    suppressLocalAudioPlayback: true,
    echoCancellation: false,
    noiseSuppression: false,
    autoGainControl: false,
  },
  selfBrowserSurface: 'exclude',
  systemAudio: 'exclude',
  // Lets the user point an existing share at another tab from Chrome's bar.
  surfaceSwitching: 'include',
  monitorTypeSurfaces: 'exclude',
  preferCurrentTab: false,
};

export function canCaptureTabs(): boolean {
  return typeof navigator !== 'undefined' && !!navigator.mediaDevices && typeof navigator.mediaDevices.getDisplayMedia === 'function';
}

/**
 * Opens Chrome's picker. Must be called from a user gesture (a click).
 * Rejects with a SourceError; 'cancelled' if the user closed the picker.
 */
export async function requestTabStream(): Promise<MediaStream> {
  if (!canCaptureTabs()) throw new SourceError('unsupported', 'This browser cannot share tabs.');
  const devices = navigator.mediaDevices as unknown as DisplayMediaDevices;
  let stream: MediaStream;
  try {
    stream = await devices.getDisplayMedia(TAB_OPTIONS);
  } catch (error) {
    const name = error instanceof DOMException ? error.name : '';
    if (name === 'NotAllowedError' || name === 'AbortError') {
      throw new SourceError('cancelled', 'Sharing was cancelled.');
    }
    throw new SourceError('failed', 'Could not share that tab. Please try again.');
  }
  if (stream.getAudioTracks().length === 0) {
    stream.getTracks().forEach((track) => track.stop());
    throw new SourceError('no-audio', NO_AUDIO_MESSAGE);
  }
  return stream;
}

const SURFACE_LABELS: Record<string, string> = {
  browser: 'Shared browser tab',
  window: 'Shared window',
  monitor: 'Shared screen',
};

export function isGenericLabel(label: string | null | undefined): boolean {
  return !label || Object.values(SURFACE_LABELS).includes(label);
}

/**
 * Best-effort name for what was shared. Chrome doesn't expose the tab's
 * title, and track labels are usually opaque ids, so only a label that reads
 * like words is used.
 */
export function labelForTrack(track: MediaStreamTrack | undefined): string {
  const label = track?.label?.trim() ?? '';
  if (label && /\s/.test(label) && !label.includes('://')) return label;
  const surface = (track?.getSettings() as { displaySurface?: string } | undefined)?.displaySurface;
  return (surface && SURFACE_LABELS[surface]) || SURFACE_LABELS.browser;
}

export function createTabSource(context: AudioContext, stream: MediaStream): PracticeSource {
  const node = context.createMediaStreamSource(stream);
  const videoTrack = stream.getVideoTracks()[0];
  const videoStream = videoTrack ? new MediaStream([videoTrack]) : null;
  const tracks = stream.getTracks();

  let endedCallback: (() => void) | null = null;
  let finished = false;

  const handleEnded = () => {
    if (finished) return;
    finished = true;
    cleanup();
    if (endedCallback) endedCallback();
  };

  // Chrome's "Stop sharing" ends every track; ending either one means the
  // share is over.
  tracks.forEach((track) => track.addEventListener('ended', handleEnded));

  function cleanup() {
    tracks.forEach((track) => {
      track.removeEventListener('ended', handleEnded);
      track.stop();
    });
    node.disconnect();
  }

  return {
    kind: 'tab',
    label: labelForTrack(videoTrack),
    node,
    videoStream,
    onEnded(callback) {
      endedCallback = callback;
    },
    dispose() {
      if (finished) return;
      finished = true;
      cleanup();
    },
  };
}

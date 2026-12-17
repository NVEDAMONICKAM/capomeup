// Loads signalsmith-stretch from public/vendor (copied there, untouched, by
// scripts/copy-engine.js). It must NOT go through webpack/Babel: the library
// stringifies its own worklet code, and Babel's rewrites break it.
import type SignalsmithStretchFn from 'signalsmith-stretch';

/** Must match the installed version (checked by a unit test). */
export const STRETCH_VERSION = '1.3.2';
export const STRETCH_URL = `${process.env.PUBLIC_URL}/vendor/signalsmith-stretch-${STRETCH_VERSION}.js`;

type StretchModule = { default: typeof SignalsmithStretchFn };

let loading: Promise<typeof SignalsmithStretchFn> | null = null;

export function loadStretch(): Promise<typeof SignalsmithStretchFn> {
  if (!loading) {
    const url = new URL(STRETCH_URL, window.location.href).href;
    loading = (import(/* webpackIgnore: true */ url) as Promise<StretchModule>).then((m) => m.default);
    loading.catch(() => {
      loading = null; // allow a retry
    });
  }
  return loading;
}

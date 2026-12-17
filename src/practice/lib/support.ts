// Practice Room needs desktop Chrome/Edge: tab-audio capture only exists in
// Chromium on desktop.

import { canCaptureTabs } from './sources/tabSource';

export const MIN_DESKTOP_WIDTH = 900;
export const DESKTOP_QUERY = `(min-width: ${MIN_DESKTOP_WIDTH}px)`;

interface UADataLike {
  brands?: { brand: string }[];
  mobile?: boolean;
}

export function isDesktopChromium(nav: Navigator = navigator): boolean {
  const uaData = (nav as Navigator & { userAgentData?: UADataLike }).userAgentData;
  if (uaData && Array.isArray(uaData.brands)) {
    return !uaData.mobile && uaData.brands.some(({ brand }) => brand === 'Chromium');
  }
  // Fallback: UA sniffing (Chromium has had userAgentData since v90).
  const ua = nav.userAgent;
  return /Chrome\/|Edg\//.test(ua) && !/Mobile|Android|iPhone|iPad|Firefox|FxiOS/.test(ua);
}

export function isBrowserSupported(): boolean {
  return canCaptureTabs() && isDesktopChromium() && typeof AudioWorkletNode !== 'undefined';
}

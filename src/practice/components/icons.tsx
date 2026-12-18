import React from 'react';

// Small line icons drawn in currentColor. The `pr-icon` class overrides the
// global `svg` rule in App.css (40px, black fill), which stays loaded after
// visiting the Chords page.
const base = {
  className: 'pr-icon',
  viewBox: '0 0 24 24',
  width: 18,
  height: 18,
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  focusable: false,
};

export const TuneIcon = () => (
  <svg {...base}>
    <line x1='4' y1='6' x2='20' y2='6' />
    <line x1='4' y1='12' x2='20' y2='12' />
    <line x1='4' y1='18' x2='20' y2='18' />
    <circle cx='9' cy='6' r='2' fill='currentColor' />
    <circle cx='15' cy='12' r='2' fill='currentColor' />
    <circle cx='7' cy='18' r='2' fill='currentColor' />
  </svg>
);

export type SpeakerLevel = 'muted' | 'low' | 'high';

export const SpeakerIcon = ({ level }: { level: SpeakerLevel }) => (
  <svg {...base}>
    <path d='M4 9h4l5-4v14l-5-4H4z' fill='currentColor' />
    {level === 'muted' && (
      <>
        <line x1='16' y1='9' x2='22' y2='15' />
        <line x1='22' y1='9' x2='16' y2='15' />
      </>
    )}
    {level !== 'muted' && <path d='M16 9.5a3.5 3.5 0 0 1 0 5' />}
    {level === 'high' && <path d='M18.5 7a7 7 0 0 1 0 10' />}
  </svg>
);

export const ChevronIcon = () => (
  <svg {...base} className='pr-icon pr-icon--small' width={14} height={14}>
    <polyline points='6 9 12 15 18 9' />
  </svg>
);

export function speakerLevel(volume: number, muted: boolean): SpeakerLevel {
  if (muted || volume <= 0) return 'muted';
  return volume < 0.5 ? 'low' : 'high';
}

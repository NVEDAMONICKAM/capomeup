import React, { useEffect, useMemo } from 'react';
import Nav from '../frontend/Nav';
import Logo from '../frontend/svg/CapoMeUp-Logo.svg';
import { navigate } from '../router';
import KeyCard from './components/KeyCard';
import NotesPanel from './components/NotesPanel';
import SourceCard from './components/SourceCard';
import { DESKTOP_QUERY, isBrowserSupported, MIN_DESKTOP_WIDTH } from './lib/support';
import { useMediaQuery } from './useMediaQuery';
import { useKeys } from './useKeys';
import { usePracticeAudio } from './usePracticeAudio';
import './practice.css';

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  // Also ignore keys inside popovers (pickers use arrows/letters themselves).
  return target.closest('textarea, input, select, [contenteditable=""], [contenteditable="true"], [role="dialog"]') !== null;
}

function Workspace() {
  const audio = usePracticeAudio();
  const keys = useKeys(audio);
  const { toggleBypass } = audio;
  const { nudge } = keys;

  // ↑/↓ = ±1 semitone, B = Original/Shifted. Ignored while typing (notes)
  // or on sliders, which use the arrow keys themselves.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (isTypingTarget(event.target)) return;
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault();
        nudge(event.key === 'ArrowUp' ? 1 : -1);
      } else if ((event.key === 'b' || event.key === 'B') && !event.repeat) {
        event.preventDefault();
        toggleBypass();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [nudge, toggleBypass]);

  return (
    <div className='practice__grid'>
      <main className='practice__main'>
        <SourceCard audio={audio} keys={keys} />
        <KeyCard audio={audio} keys={keys} />
      </main>
      <aside className='practice__sidebar'>
        <NotesPanel />
      </aside>
    </div>
  );
}

function Unsupported({ tooNarrow }: { tooNarrow: boolean }) {
  return (
    <div className='practice__unsupported'>
      <section className='pr-card pr-card--center' aria-labelledby='unsupported-title'>
        <h1 id='unsupported-title' className='pr-card__title'>Practice Room works on desktop Chrome or Edge</h1>
        <p className='pr-muted'>
          {tooNarrow
            ? `It needs a wider window (at least ${MIN_DESKTOP_WIDTH}px). Make this window bigger, or open Capo Me Up on a computer.`
            : 'It shares a browser tab’s sound to re-pitch it, and only desktop Chrome and Edge can do that.'}
        </p>
        <a
          className='pr-button'
          href='/'
          onClick={(event) => {
            event.preventDefault();
            navigate('/');
          }}
        >
          Back to Chords
        </a>
      </section>
    </div>
  );
}

function PracticeRoom() {
  const browserSupported = useMemo(isBrowserSupported, []);
  const wideEnough = useMediaQuery(DESKTOP_QUERY);

  return (
    <div className='practice'>
      <header className='practice__header'>
        <a
          href='/'
          className='practice__logo-link'
          onClick={(event) => {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
            event.preventDefault();
            navigate('/');
          }}
        >
          <img className='practice__logo' src={Logo} alt='Capo Me Up' />
        </a>
        <Nav current='practice' />
      </header>
      {/* A narrow window only hides the workspace: unmounting it would stop
          the share and lose the settings if the window is briefly resized. */}
      {browserSupported && (
        <div hidden={!wideEnough}>
          <Workspace />
        </div>
      )}
      {(!browserSupported || !wideEnough) && <Unsupported tooNarrow={browserSupported && !wideEnough} />}
    </div>
  );
}

export default PracticeRoom;

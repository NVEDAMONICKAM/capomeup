import React, { useEffect, useRef, useState } from 'react';

export const NOTES_KEY = 'practiceRoom:notes:v1';
const SAVE_DELAY_MS = 500;

type SaveState = 'idle' | 'pending' | 'saved' | 'error';

function loadNotes(): string {
  try {
    return window.localStorage.getItem(NOTES_KEY) ?? '';
  } catch {
    return '';
  }
}

function saveNotes(value: string): boolean {
  try {
    window.localStorage.setItem(NOTES_KEY, value);
    return true;
  } catch {
    return false;
  }
}

const NotesPanel = () => {
  const [notes, setNotes] = useState(loadNotes);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const pendingRef = useRef<string | null>(null);

  // Debounced autosave.
  useEffect(() => {
    if (pendingRef.current === null) return undefined;
    const timer = window.setTimeout(() => {
      const value = pendingRef.current;
      if (value === null) return;
      pendingRef.current = null;
      setSaveState(saveNotes(value) ? 'saved' : 'error');
    }, SAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [notes]);

  // Don't lose the last few keystrokes on navigation or tab close.
  useEffect(() => {
    const flush = () => {
      if (pendingRef.current !== null) {
        saveNotes(pendingRef.current);
        pendingRef.current = null;
      }
    };
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, []);

  const status = saveState === 'pending' ? 'Saving…' : saveState === 'saved' ? 'Saved' : saveState === 'error' ? 'Couldn’t save' : '';

  return (
    <section className='pr-card pr-notes' aria-labelledby='notes-title'>
      <div className='pr-card__head'>
        <h2 id='notes-title' className='pr-card__title'>Notes</h2>
        <span className={`pr-small pr-save pr-save--${saveState}`} role='status' aria-live='polite'>{status}</span>
      </div>
      <textarea
        className='pr-notes__text'
        aria-labelledby='notes-title'
        placeholder='Capo 2, start at the bridge, watch the key change…'
        value={notes}
        spellCheck
        onChange={(event) => {
          pendingRef.current = event.target.value;
          setSaveState('pending');
          setNotes(event.target.value);
        }}
      />
      <p className='pr-muted pr-small'>Saved in this browser only.</p>
    </section>
  );
};

export default NotesPanel;

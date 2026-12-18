import React, { useState } from 'react';
import { Key, keyLabel, keyName, Mode, noteLabel, PITCH_CLASSES, sameKey, shiftForTarget } from '../lib/keys';
import { formatSemitones } from '../lib/pitch';
import type { KeyState } from '../useKeys';

export function detectedText(keys: KeyState, live: boolean): string {
  const { status, estimate } = keys.detection;
  if (status === 'listening') return 'Listening…';
  if (status === 'done' && estimate) {
    return `Detected: ${keyLabel(estimate.key, keys.spelling)} · ${Math.round(estimate.confidence * 100)}%`;
  }
  if (status === 'done') return 'Not detected';
  return live ? 'Listening…' : 'Not detected';
}

const SpellingSwitch = ({ keys }: { keys: KeyState }) => (
  <div className='pr-segmented pr-segmented--small' role='group' aria-label='Note spelling'>
    {(['sharps', 'flats'] as const).map((value) => (
      <button
        key={value}
        type='button'
        className={`pr-segmented__item${keys.spelling === value ? ' pr-segmented__item--active' : ''}`}
        aria-pressed={keys.spelling === value}
        aria-label={value === 'sharps' ? 'Sharps' : 'Flats'}
        onClick={() => keys.setSpelling(value)}
      >
        {value === 'sharps' ? '♯' : '♭'}
      </button>
    ))}
  </div>
);

export const RecordingKeyPicker = ({ keys, live, close }: { keys: KeyState; live: boolean; close: () => void }) => {
  const detected = keys.detection.estimate?.key ?? null;
  const [mode, setMode] = useState<Mode>(keys.override?.mode ?? detected?.mode ?? 'major');

  const choose = (pc: number) => {
    keys.setOverride({ pc, mode });
    close();
  };

  return (
    <div className='pr-picker'>
      <div className='pr-picker__head'>
        <span className='pr-picker__title'>Recording key</span>
        <SpellingSwitch keys={keys} />
      </div>
      <p className='pr-muted pr-small pr-picker__detected'>{detectedText(keys, live)}</p>
      <div className='pr-segmented pr-segmented--small pr-picker__mode' role='group' aria-label='Mode'>
        {(['major', 'minor'] as const).map((value) => (
          <button
            key={value}
            type='button'
            className={`pr-segmented__item${mode === value ? ' pr-segmented__item--active' : ''}`}
            aria-pressed={mode === value}
            onClick={() => setMode(value)}
          >
            {value === 'major' ? 'Major' : 'Minor'}
          </button>
        ))}
      </div>
      <div className='pr-keygrid' role='group' aria-label='Choose the recording key'>
        {PITCH_CLASSES.map((pc) => {
          const key: Key = { pc, mode };
          const isCurrent = sameKey(keys.recordingKey, key);
          const isDetected = sameKey(detected, key);
          return (
            <button
              key={pc}
              type='button'
              className={`pr-keygrid__key${isCurrent ? ' pr-keygrid__key--current' : ''}${isDetected ? ' pr-keygrid__key--detected' : ''}`}
              aria-pressed={isCurrent}
              aria-label={`${keyName(key, keys.spelling)}${isDetected ? ' (detected)' : ''}`}
              onClick={() => choose(pc)}
            >
              {keyLabel(key, keys.spelling)}
            </button>
          );
        })}
      </div>
      <div className='pr-picker__actions'>
        <button
          type='button'
          className='pr-link'
          disabled={!keys.override}
          onClick={() => {
            keys.setOverride(null);
            close();
          }}
        >
          Use detected key
        </button>
        <button
          type='button'
          className='pr-link'
          disabled={!live}
          onClick={() => {
            keys.detectAgain();
            close();
          }}
        >
          Detect again
        </button>
      </div>
    </div>
  );
};

export const TargetKeyPicker = ({ keys, close }: { keys: KeyState; close: () => void }) => {
  const recording = keys.recordingKey;
  if (!recording) {
    return (
      <div className='pr-picker'>
        <span className='pr-picker__title'>Play in…</span>
        <p className='pr-muted pr-small'>Set the recording key first.</p>
      </div>
    );
  }
  return (
    <div className='pr-picker'>
      <div className='pr-picker__head'>
        <span className='pr-picker__title'>Play in…</span>
        <SpellingSwitch keys={keys} />
      </div>
      <p className='pr-muted pr-small pr-picker__detected'>
        The shift follows this key, even if you correct the recording key. Using − / + switches back to a manual shift.
      </p>
      <div className='pr-keygrid' role='group' aria-label='Choose the key to play in'>
        {PITCH_CLASSES.map((pc) => {
          const shift = shiftForTarget(recording, pc);
          const selected = keys.targetPc === pc;
          const label = noteLabel(pc, keys.spelling) + (recording.mode === 'minor' ? 'm' : '');
          return (
            <button
              key={pc}
              type='button'
              className={`pr-keygrid__key${selected ? ' pr-keygrid__key--current' : ''}`}
              aria-pressed={selected}
              aria-label={`${keyName({ pc, mode: recording.mode }, keys.spelling)}, ${shift} semitones`}
              onClick={() => {
                keys.setTarget(pc);
                close();
              }}
            >
              {label}
              <span className='pr-keygrid__shift' aria-hidden='true'>{formatSemitones(shift)}</span>
            </button>
          );
        })}
      </div>
      <div className='pr-picker__actions'>
        <button
          type='button'
          className='pr-link'
          disabled={keys.targetPc === null}
          onClick={() => {
            keys.setTarget(null);
            close();
          }}
        >
          Clear target (manual shift)
        </button>
      </div>
    </div>
  );
};

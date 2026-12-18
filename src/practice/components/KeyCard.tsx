import React from 'react';
import { keyLabel, keyName } from '../lib/keys';
import {
  CENTS_MAX, CENTS_MIN, formatCents, formatCentsShort, formatSemitones, SEMITONE_MAX, SEMITONE_MIN,
} from '../lib/pitch';
import type { KeyState } from '../useKeys';
import type { PracticeAudio } from '../usePracticeAudio';
import { ChevronIcon, SpeakerIcon, speakerLevel, TuneIcon } from './icons';
import { detectedText, RecordingKeyPicker, TargetKeyPicker } from './KeyPickers';
import Popover from './Popover';

const FineTune = ({ audio }: { audio: PracticeAudio }) => {
  const { cents, setCents } = audio;
  return (
    <Popover
      label={cents === 0 ? 'Fine tune' : `Fine tune, ${cents} cents`}
      panelLabel='Fine tune'
      className='pr-popover--pitch'
      align='end'
      placement='above'
      triggerClassName='pr-icon-button'
      trigger={
        <>
          <TuneIcon />
          {cents !== 0 && <span className='pr-badge'>{formatCentsShort(cents)}</span>}
        </>
      }
    >
      {() => (
        <div className='pr-tool'>
          <div className='pr-slider__head'>
            <label htmlFor='pr-cents'>Fine tune</label>
            <span className='pr-muted'>{formatCents(cents)}</span>
          </div>
          <input
            id='pr-cents'
            type='range'
            min={CENTS_MIN}
            max={CENTS_MAX}
            step={1}
            value={cents}
            onChange={(event) => setCents(Number(event.target.value))}
            onDoubleClick={() => setCents(0)}
            aria-valuetext={`${cents} cents`}
          />
          <div className='pr-tool__foot'>
            <span className='pr-muted pr-small'>Double-click slider to reset</span>
            <button type='button' className='pr-button pr-button--dark pr-button--small' disabled={cents === 0} onClick={() => setCents(0)}>
              Reset to 0
            </button>
          </div>
        </div>
      )}
    </Popover>
  );
};

const Volume = ({ audio }: { audio: PracticeAudio }) => {
  const { volume, muted, setVolume, setMuted } = audio;
  const percent = Math.round(volume * 100);
  return (
    <Popover
      label={muted ? 'Volume, muted' : `Volume, ${percent}%`}
      panelLabel='Volume'
      align='end'
      placement='above'
      triggerClassName='pr-icon-button'
      trigger={<SpeakerIcon level={speakerLevel(volume, muted)} />}
    >
      {() => (
        <div className='pr-tool'>
          <div className='pr-slider__head'>
            <label htmlFor='pr-volume'>Volume</label>
            <span className='pr-muted'>{muted ? 'Muted' : `${percent}%`}</span>
          </div>
          <input
            id='pr-volume'
            type='range'
            min={0}
            max={100}
            step={1}
            value={percent}
            onChange={(event) => {
              setVolume(Number(event.target.value) / 100);
              if (muted) setMuted(false);
            }}
            aria-valuetext={muted ? `${percent} percent, muted` : `${percent} percent`}
          />
          <div className='pr-tool__foot'>
            <span />
            <button
              type='button'
              className='pr-button pr-button--dark pr-button--small'
              aria-pressed={muted}
              onClick={() => setMuted(!muted)}
            >
              {muted ? 'Unmute' : 'Mute'}
            </button>
          </div>
        </div>
      )}
    </Popover>
  );
};

const KeyCard = ({ audio, keys }: { audio: PracticeAudio; keys: KeyState }) => {
  const { semitones, cents, bypass, setBypass, status } = audio;
  const live = status === 'live';
  const { recordingKey, shiftedKey, spelling, override, targetPc } = keys;

  const recordingText = recordingKey ? keyLabel(recordingKey, spelling) : '—';
  const shiftedText = shiftedKey ? keyLabel(shiftedKey, spelling) : null;
  // In Original mode you hear the recording key.
  const playingText = bypass ? recordingText : shiftedText ?? '—';
  const showCents = !bypass && cents !== 0 && shiftedKey !== null;
  const playingName = bypass
    ? recordingKey ? keyName(recordingKey, spelling) : 'unknown'
    : shiftedKey ? `${keyName(shiftedKey, spelling)}${cents ? `, ${cents} cents` : ''}` : 'unknown';

  return (
    <section className={`pr-card pr-keycard${bypass ? ' pr-keycard--bypassed' : ''}`} aria-labelledby='key-title'>
      <div className='pr-card__head'>
        <h2 id='key-title' className='pr-card__title'>Key</h2>
        <div className='pr-card__head-end'>
          {/* Sits beside the switch so nothing below moves. */}
          {bypass && (
            <span className='pr-banner' aria-hidden='true'>
              Original audio — pitch shift is off
            </span>
          )}
          <div className={`pr-segmented${bypass ? ' pr-segmented--original' : ''}`} role='group' aria-label='Compare original and shifted sound'>
          <button
            type='button'
            className={`pr-segmented__item${bypass ? ' pr-segmented__item--active' : ''}`}
            aria-pressed={bypass}
            onClick={() => setBypass(true)}
          >
            Original
          </button>
          <button
            type='button'
            className={`pr-segmented__item${!bypass ? ' pr-segmented__item--active' : ''}`}
            aria-pressed={!bypass}
            onClick={() => setBypass(false)}
          >
            Shifted
          </button>
          </div>
        </div>
      </div>

      {/* Announces both directions; the visible banner is for sighted users. */}
      <p className='pr-visually-hidden' aria-live='polite'>
        {bypass ? 'Original audio. Pitch shift is off.' : 'Shifted audio. Pitch shift is on.'}
      </p>

      <div className='pr-keys'>
        <div className='pr-keys__col'>
          <span className='pr-keys__label'>Recording key</span>
          <span className='pr-keys__value'>
            {recordingText}
            {override && <span className='pr-tag'>Manual</span>}
          </span>
          <Popover
            label={`Recording key: ${recordingKey ? keyName(recordingKey, spelling) : 'not set'}${override ? ' (manual)' : ''}. ${detectedText(keys, live)}. Change`}
            panelLabel='Recording key'
            triggerClassName={`pr-chip${keys.detection.status === 'listening' ? ' pr-chip--listening' : ''}`}
            trigger={<>{detectedText(keys, live)}<ChevronIcon /></>}
          >
            {(close) => <RecordingKeyPicker keys={keys} live={live} close={close} />}
          </Popover>
        </div>

        <span className='pr-keys__arrow' aria-hidden='true'>→</span>

        <div className='pr-keys__col'>
          <span className='pr-keys__label'>Now playing in</span>
          <span className='pr-keys__value pr-keys__value--playing' aria-label={`Now playing in ${playingName}`}>
            {playingText}
            {showCents && <span className='pr-keys__cents'>{formatCentsShort(cents)}</span>}
            {bypass && shiftedText && <span className='pr-keys__off'>{shiftedText} (off)</span>}
          </span>
          <Popover
            label={`Play in a key${targetPc !== null && recordingKey ? `: following ${keyName({ pc: targetPc, mode: recordingKey.mode }, spelling)}` : ''}. Choose`}
            panelLabel='Play in'
            triggerClassName='pr-chip'
            trigger={
              <>
                {targetPc !== null && recordingKey
                  ? `Target: ${keyLabel({ pc: targetPc, mode: recordingKey.mode }, spelling)}`
                  : 'Choose a key'}
                <ChevronIcon />
              </>
            }
          >
            {(close) => <TargetKeyPicker keys={keys} close={close} />}
          </Popover>
        </div>
      </div>
      {!recordingKey && (
        <p className='pr-muted pr-small pr-keys__hint'>Set the recording key to see the resulting key.</p>
      )}

      <div className='pr-pitch'>
        <div className='pr-stepper'>
          <button
            type='button'
            className='pr-round'
            aria-label='Down a semitone'
            onClick={() => keys.nudge(-1)}
            disabled={semitones <= SEMITONE_MIN}
          >
            <span aria-hidden='true'>−</span>
          </button>
          <div className='pr-stepper__value'>
            <output className='pr-stepper__number' aria-live='polite' aria-label={`${semitones} semitones${bypass ? ', off' : ''}`}>
              {formatSemitones(semitones)}
            </output>
            <span className='pr-muted pr-small'>semitones{bypass ? ' (off)' : ''}</span>
          </div>
          <button
            type='button'
            className='pr-round'
            aria-label='Up a semitone'
            onClick={() => keys.nudge(1)}
            disabled={semitones >= SEMITONE_MAX}
          >
            <span aria-hidden='true'>+</span>
          </button>
        </div>

        <div className='pr-tools'>
          <button
            type='button'
            className='pr-link'
            onClick={keys.resetShift}
            disabled={semitones === 0 && cents === 0 && targetPc === null}
          >
            Reset to original key
          </button>
        </div>
      </div>

      <div className='pr-keycard__foot'>
        <p className='pr-muted pr-small pr-shortcuts'>
          Shortcuts: <kbd>↑</kbd> <kbd>↓</kbd> change semitones · <kbd>B</kbd> switch Original/Shifted
        </p>
        <div className='pr-keycard__tools'>
          <FineTune audio={audio} />
          <Volume audio={audio} />
        </div>
      </div>
    </section>
  );
};

export default KeyCard;

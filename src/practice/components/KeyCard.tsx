import React from 'react';
import {
  CENTS_MAX, CENTS_MIN, formatCents, formatSemitones, SEMITONE_MAX, SEMITONE_MIN,
} from '../lib/pitch';
import type { PracticeAudio } from '../usePracticeAudio';

const KeyCard = ({ audio }: { audio: PracticeAudio }) => {
  const {
    semitones, cents, volume, bypass, stepSemitones, setSemitones, setCents, setVolume, setBypass,
  } = audio;
  const volumePercent = Math.round(volume * 100);

  return (
    <section className='pr-card' aria-labelledby='key-title'>
      <div className='pr-card__head'>
        <h2 id='key-title' className='pr-card__title'>Key</h2>
        <div className='pr-segmented' role='group' aria-label='Compare original and shifted sound'>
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

      <div className='pr-stepper'>
        <button
          type='button'
          className='pr-round'
          aria-label='Down a semitone'
          onClick={() => stepSemitones(-1)}
          disabled={semitones <= SEMITONE_MIN}
        >
          <span aria-hidden='true'>−</span>
        </button>
        <div className='pr-stepper__value'>
          <output className='pr-stepper__number' aria-live='polite' aria-label={`${semitones} semitones`}>
            {formatSemitones(semitones)}
          </output>
          <span className='pr-muted pr-small'>semitones</span>
        </div>
        <button
          type='button'
          className='pr-round'
          aria-label='Up a semitone'
          onClick={() => stepSemitones(1)}
          disabled={semitones >= SEMITONE_MAX}
        >
          <span aria-hidden='true'>+</span>
        </button>
      </div>
      <div className='pr-stepper__reset'>
        <button
          type='button'
          className='pr-link'
          onClick={() => { setSemitones(0); setCents(0); }}
          disabled={semitones === 0 && cents === 0}
        >
          Reset to original key
        </button>
      </div>

      <div className='pr-sliders'>
        <div className='pr-slider'>
          <div className='pr-slider__head'>
            <label htmlFor='pr-cents'>Fine-tune</label>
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
        </div>
        <div className='pr-slider'>
          <div className='pr-slider__head'>
            <label htmlFor='pr-volume'>Volume</label>
            <span className='pr-muted'>{volumePercent}%</span>
          </div>
          <input
            id='pr-volume'
            type='range'
            min={0}
            max={100}
            step={1}
            value={volumePercent}
            onChange={(event) => setVolume(Number(event.target.value) / 100)}
            aria-valuetext={`${volumePercent} percent`}
          />
        </div>
      </div>

      <p className='pr-muted pr-small pr-shortcuts'>
        Shortcuts: <kbd>↑</kbd> <kbd>↓</kbd> change semitones · <kbd>B</kbd> switch Original/Shifted
      </p>
    </section>
  );
};

export default KeyCard;

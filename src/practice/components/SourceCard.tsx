import React, { useEffect, useRef } from 'react';
import type { KeyState } from '../useKeys';
import type { PracticeAudio } from '../usePracticeAudio';

function Preview({ stream, bypass }: { stream: MediaStream | null; bypass: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;
    video.srcObject = stream;
    if (stream) video.play().catch(() => undefined);
    return () => {
      video.srcObject = null;
    };
  }, [stream]);

  return (
    <div className={`pr-preview${bypass ? ' pr-preview--bypassed' : ''}`}>
      {/* Always muted: the sound you hear comes from the shifter. */}
      <video ref={videoRef} className='pr-preview__video' muted autoPlay playsInline aria-label='Live preview of the shared tab' />
      <span className='pr-pill'>
        <span className='pr-pill__dot' aria-hidden='true' />
        Live from shared tab
      </span>
      {bypass && (
        <span className='pr-preview__original' aria-hidden='true'>
          Original audio
        </span>
      )}
    </div>
  );
}

const SongField = ({ keys }: { keys: KeyState }) => (
  <div className='pr-song'>
    <label htmlFor='pr-song' className='pr-song__label'>Song</label>
    <input
      id='pr-song'
      className='pr-input'
      type='text'
      list='pr-song-list'
      autoComplete='off'
      placeholder='Name it to remember its key'
      value={keys.songName}
      onChange={(event) => {
        const { value } = event.target;
        keys.setSongName(value);
        // Picked from the suggestions: commit straight away.
        if (keys.savedSongNames.includes(value)) keys.commitSongName(value);
      }}
      onBlur={() => keys.commitSongName()}
      onKeyDown={(event) => {
        if (event.key === 'Enter') keys.commitSongName();
      }}
    />
    <datalist id='pr-song-list'>
      {keys.savedSongNames.map((name) => <option key={name} value={name} />)}
    </datalist>
  </div>
);

const SourceCard = ({ audio, keys }: { audio: PracticeAudio; keys: KeyState }) => {
  const { status, error, sourceLabel, videoStream, latencyMs, connectTab, disconnect, bypass } = audio;
  const live = status === 'live';
  const connecting = status === 'connecting';

  return (
    <section className='pr-card' aria-labelledby='source-title'>
      <div className='pr-card__head'>
        <h2 id='source-title' className='pr-card__title'>Source</h2>
        <div className='pr-segmented' role='group' aria-label='Source type'>
          <button type='button' className='pr-segmented__item pr-segmented__item--active' aria-pressed='true'>
            Browser tab
          </button>
          <button
            type='button'
            className='pr-segmented__item'
            aria-pressed='false'
            disabled
            title='Coming soon'
          >
            Audio file <span className='pr-soon'>Soon</span>
          </button>
        </div>
      </div>

      {live ? (
        <>
          <Preview stream={videoStream} bypass={bypass} />
          <div className='pr-source-row'>
            <div className='pr-source-row__label'>
              <span className='pr-muted pr-small'>Now shifting</span>
              <span className='pr-source-row__name' title={sourceLabel ?? undefined}>{sourceLabel}</span>
            </div>
            <div className='pr-source-row__actions'>
              <button type='button' className='pr-button pr-button--dark' onClick={connectTab}>Change tab</button>
              <button type='button' className='pr-button pr-button--dark' onClick={disconnect}>Disconnect</button>
            </div>
          </div>
          <SongField keys={keys} />
          {latencyMs !== null && (
            <p className='pr-muted pr-small pr-note'>
              The shifted sound runs about {(latencyMs / 1000).toFixed(1)} s behind the video.
            </p>
          )}
        </>
      ) : (
        <div className='pr-empty'>
          <button type='button' className='pr-button' onClick={connectTab} disabled={connecting}>
            {connecting ? 'Waiting for a tab…' : 'Connect a tab'}
          </button>
          <p className='pr-muted'>
            Pick the tab playing your song. Its sound will be muted here and replaced with the shifted version.
          </p>
        </div>
      )}

      {error && (
        <p className='pr-error' role='alert'>
          {error}
        </p>
      )}
    </section>
  );
};

export default SourceCard;

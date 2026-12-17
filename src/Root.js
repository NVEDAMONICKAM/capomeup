import React, { Suspense, lazy, useEffect } from 'react';
import App from './App';
import { routeFor, usePath } from './router';

// Practice Room (and its pitch-shift engine) is code-split so the Chords
// page bundle doesn't grow.
const PracticeRoom = lazy(() => import('./practice/PracticeRoom'));

const TITLES = { chords: 'Capo Me Up', practice: 'Practice Room · Capo Me Up' };

function Root() {
  const route = routeFor(usePath());

  useEffect(() => {
    document.title = TITLES[route];
  }, [route]);

  if (route === 'practice') {
    return (
      <Suspense fallback={<div className='practice-loading' />}>
        <PracticeRoom />
      </Suspense>
    );
  }
  return <App />;
}

export default Root;

import { useEffect, useState } from 'react';

// A tiny history-based router: the site only has two pages, so a router
// library isn't worth its weight. GitHub Pages serves build/404.html (a copy
// of index.html, made in postbuild) for deep links like /practice.

const listeners = new Set();

export function navigate(path) {
  if (path === window.location.pathname) return;
  window.history.pushState(null, '', path);
  listeners.forEach((listener) => listener(path));
}

export function usePath() {
  const [path, setPath] = useState(window.location.pathname);
  useEffect(() => {
    const onPop = () => setPath(window.location.pathname);
    listeners.add(setPath);
    window.addEventListener('popstate', onPop);
    return () => {
      listeners.delete(setPath);
      window.removeEventListener('popstate', onPop);
    };
  }, []);
  return path;
}

// Treat '/practice' and '/practice/' the same; everything else is Chords.
export function routeFor(path) {
  return path.replace(/\/+$/, '') === '/practice' ? 'practice' : 'chords';
}

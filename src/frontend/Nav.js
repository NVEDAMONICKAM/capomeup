import React from 'react';
import { navigate } from '../router';
import './Nav.css';

const TABS = [
  { route: 'chords', path: '/', label: 'Chords' },
  { route: 'practice', path: '/practice', label: 'Practice Room', isNew: true },
];

// Real links (so middle-click / open in new tab work), intercepted for
// plain left clicks so the page doesn't reload.
const Nav = ({ current, className = '' }) => {
  const handleClick = (event, path) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(path);
  };

  return (
    <nav className={`site-nav ${className}`} aria-label='Main'>
      {TABS.map(({ route, path, label, isNew }) => (
        <a
          key={route}
          href={path}
          className={`site-nav__tab${current === route ? ' site-nav__tab--active' : ''}`}
          aria-current={current === route ? 'page' : undefined}
          onClick={(event) => handleClick(event, path)}
        >
          {label}
          {isNew && <span className='site-nav__badge'>New</span>}
        </a>
      ))}
    </nav>
  );
};

export default Nav;

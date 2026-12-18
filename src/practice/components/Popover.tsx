import React, { ReactNode, useCallback, useEffect, useId, useRef, useState } from 'react';

const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), select, textarea, a[href], [tabindex]:not([tabindex="-1"])';

interface PopoverProps {
  /** Accessible name of the trigger (required for icon-only triggers). */
  label: string;
  /** Accessible name of the panel. */
  panelLabel: string;
  /** What the trigger shows. */
  trigger: ReactNode;
  triggerClassName?: string;
  /** Which edge of the trigger the panel lines up with. */
  align?: 'start' | 'end' | 'center';
  /** Open below (default) or above the trigger. */
  placement?: 'below' | 'above';
  className?: string;
  /** Panel contents; call `close()` after a choice to close and refocus the trigger. */
  children: (close: () => void) => ReactNode;
}

// One popover for fine tune, volume and the key pickers. Closes on Esc, on a
// click outside and when focus leaves it; focus returns to the trigger
// (except when the outside click landed on another control, or Tab moved on).
const Popover = ({ label, panelLabel, trigger, triggerClassName = '', align = 'start', placement = 'below', className = '', children }: PopoverProps) => {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  const close = useCallback((refocus = true) => {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    // Move focus into the panel.
    const first = panelRef.current?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? panelRef.current)?.focus();

    // mousedown (not pointerdown) so preventDefault can stop the browser
    // moving focus to <body> when the click lands on plain content.
    const onMouseDown = (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (target && wrapperRef.current?.contains(target)) return;
      if (target && target.closest(FOCUSABLE)) {
        // Clicked another control: let it take focus.
        close(false);
      } else {
        event.preventDefault();
        close(true);
      }
    };
    document.addEventListener('mousedown', onMouseDown, true);
    return () => document.removeEventListener('mousedown', onMouseDown, true);
  }, [open, close]);

  return (
    <div
      ref={wrapperRef}
      className={`pr-popover ${className}`}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.preventDefault();
          event.stopPropagation();
          close();
        }
      }}
      onBlur={(event) => {
        if (open && event.relatedTarget && !wrapperRef.current?.contains(event.relatedTarget as Node)) close(false);
      }}
    >
      <button
        ref={triggerRef}
        type='button'
        className={triggerClassName}
        aria-label={label}
        aria-haspopup='dialog'
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => (open ? close() : setOpen(true))}
      >
        {trigger}
      </button>
      {open && (
        <div
          ref={panelRef}
          id={panelId}
          className={`pr-popover__panel pr-popover__panel--${align} pr-popover__panel--${placement}`}
          role='dialog'
          aria-label={panelLabel}
          tabIndex={-1}
        >
          {children(() => close())}
        </div>
      )}
    </div>
  );
};

export default Popover;

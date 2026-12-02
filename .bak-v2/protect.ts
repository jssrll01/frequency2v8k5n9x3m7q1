const w = window as unknown as { __frequencyProtect?: boolean };

if (!w.__frequencyProtect) {
  w.__frequencyProtect = true;

  const editable = (t: EventTarget | null): boolean => {
    const e = t instanceof Element ? t : t instanceof Node ? t.parentElement : null;
    return !!e && !!e.closest('input,textarea,select,[contenteditable=""],[contenteditable="true"]');
  };
  const stop = (e: Event) => e.preventDefault();

  document.addEventListener('contextmenu', stop);

  document.addEventListener(
    'keydown',
    (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;
      const fn = /^f([1-9]|1[0-2])$/.test(k);
      const dev = mod && e.shiftKey && ['i', 'j', 'c', 'k'].includes(k);
      const src = mod && !e.shiftKey && k === 'u';
      const zoom = mod && ['+', '=', '-', '_', '0'].includes(k);
      if (fn || dev || src || zoom) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true
  );

  document.addEventListener('selectstart', (e: Event) => {
    if (!editable(e.target)) e.preventDefault();
  });

  ['gesturestart', 'gesturechange', 'gestureend'].forEach((n) => document.addEventListener(n, stop as EventListener));

  document.addEventListener(
    'wheel',
    (e: WheelEvent) => {
      if (e.ctrlKey) e.preventDefault();
    },
    { passive: false }
  );

  document.addEventListener(
    'touchmove',
    (e: TouchEvent) => {
      if (e.touches.length > 1) e.preventDefault();
    },
    { passive: false }
  );
}

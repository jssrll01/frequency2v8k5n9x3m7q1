import { useEffect, useState } from 'react';
import { applyTheme, getTheme } from './theme';
import { HELP } from './helpers';
import type { Theme } from './theme';

const SUN = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
);
const MOON = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
  </svg>
);

export default function ThemeToggle() {
  const [t, setT] = useState<Theme>(getTheme());
  useEffect(() => {
    const h = (e: Event) => setT((e as CustomEvent<Theme>).detail);
    window.addEventListener('frequency-theme', h);
    return () => window.removeEventListener('frequency-theme', h);
  }, []);
  return (
    <button type="button" className="fq-icon-btn" aria-label={HELP.theme} title={HELP.theme} onClick={() => applyTheme(t === 'dark' ? 'light' : 'dark')}>
      {t === 'dark' ? SUN : MOON}
    </button>
  );
}

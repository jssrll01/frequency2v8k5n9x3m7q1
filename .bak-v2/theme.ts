const KEY = 'frequency-theme';
export type Theme = 'dark' | 'light';
const COLORS: Record<Theme, string> = { dark: '#0a0c13', light: '#f3f5fb' };

export function getTheme(): Theme {
  return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
}

export function applyTheme(t: Theme, save = true) {
  document.documentElement.setAttribute('data-theme', t);
  let m = document.querySelector('meta[name="theme-color"]');
  if (!m) {
    m = document.createElement('meta');
    m.setAttribute('name', 'theme-color');
    document.head.appendChild(m);
  }
  m.setAttribute('content', COLORS[t]);
  if (save) {
    try { localStorage.setItem(KEY, t); } catch (_e) { /* storage unavailable */ }
  }
  window.dispatchEvent(new CustomEvent('frequency-theme', { detail: t }));
}

export function initTheme() {
  let t: Theme | null = null;
  try {
    const s = localStorage.getItem(KEY);
    if (s === 'light' || s === 'dark') t = s;
  } catch (_e) { /* storage unavailable */ }
  if (!t) t = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  applyTheme(t, false);
}

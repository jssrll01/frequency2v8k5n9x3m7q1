import { useEffect, useState } from 'react';

export function cssVar(name: string, fallback = ''): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

export function useThemeTick(): number {
  const [n, setN] = useState(0);
  useEffect(() => {
    const f = () => setN((x) => x + 1);
    window.addEventListener('frequency-theme', f);
    return () => window.removeEventListener('frequency-theme', f);
  }, []);
  return n;
}

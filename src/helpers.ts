export interface Helper { key: string; text: string; match: string[]; field: boolean }
export const HELPERS: Helper[] = ${JSON}$;
export const HELPER_COUNT = HELPERS.length;
export const HELP: Record<string, string> = {};
for (const h of HELPERS) HELP[h.key] = h.text;

const norm = (s: string) => ' ' + s.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' ';

function describe(el: Element): string {
  const attrs = ['aria-label', 'data-testid', 'data-tool', 'name', 'placeholder', 'id', 'class', 'type'];
  const parts = attrs.map((a) => el.getAttribute(a) || '');
  parts.push((el.textContent || '').slice(0, 40));
  return norm(parts.join(' '));
}

const FIELD = ['INPUT', 'SELECT', 'TEXTAREA'];

function annotate(el: Element) {
  if (el.getAttribute('title')) return;
  const hay = describe(el);
  const isField = FIELD.includes(el.tagName);
  for (const h of HELPERS) {
    if (h.field && !isField) continue;
    if (h.match.some((m) => hay.includes(' ' + m + ' '))) {
      el.setAttribute('title', h.text);
      const txt = (el.textContent || '').trim();
      if (!el.getAttribute('aria-label') && (!txt || isField)) el.setAttribute('aria-label', h.text);
      return;
    }
  }
}

const SEL = 'button,[role="button"],[role="tab"],input,select,textarea,a[href],canvas,[class*="empty"],[class*="dropzone"]';

export function installHelpers() {
  const run = () => document.querySelectorAll(SEL).forEach(annotate);
  let t = 0;
  new MutationObserver(() => {
    cancelAnimationFrame(t);
    t = requestAnimationFrame(run);
  }).observe(document.body, { childList: true, subtree: true });
  run();
}

const MENU_ICON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="5" r="1.1"/><circle cx="12" cy="12" r="1.1"/><circle cx="12" cy="19" r="1.1"/></svg>';
const TOOLS_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h8M18 6h2M4 12h2M12 12h8M4 18h10M20 18h0"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/></svg>';
const RELOAD_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 3v6h-6"/></svg>';

type Panel = '' | 'menu' | 'tools';
const root = document.documentElement;
const KEY = 'fqPanel';

function current(): Panel {
  return (root.dataset[KEY] as Panel) || '';
}

function labelOf(el: HTMLElement): string {
  const t = (el.textContent || '').replace(/\s+/g, ' ').trim();
  return t || el.getAttribute('aria-label') || el.getAttribute('title') || 'Action';
}

function headerOpen(): HTMLElement | null {
  return document.querySelector<HTMLElement>('.track-header-open-btn');
}

function headerTheme(): HTMLElement | null {
  return Array.from(document.querySelectorAll<HTMLElement>('.top-header .fq-icon-btn'))
    .find((b) => !b.closest('.header-actions')) || null;
}

/* A button that clicks the real one (keeps all React logic intact). */
function mirror(orig: HTMLElement, label: string | null, keepOpen: boolean, cls: string): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn btn-secondary btn-sm ' + cls;
  const icon = orig.querySelector('svg');
  if (icon) b.appendChild(icon.cloneNode(true));
  const span = document.createElement('span');
  b.appendChild(span);
  const paint = () => {
    span.textContent = label || labelOf(orig);
    b.disabled = (orig as HTMLButtonElement).disabled === true;
    b.classList.toggle('fq-on', orig.classList.contains('active') || orig.getAttribute('aria-pressed') === 'true');
  };
  paint();
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    orig.click();
    window.setTimeout(() => (keepOpen ? paint() : setPanel('')), keepOpen ? 80 : 120);
  });
  return b;
}

/* Clears the service worker + file caches (library/IndexedDB is NOT touched) and reloads. */
function reloadRow(): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn btn-secondary btn-sm fq-proxy';
  b.innerHTML = RELOAD_ICON + '<span>Reload app</span>';
  b.addEventListener('click', async (e) => {
    e.stopPropagation();
    const span = b.querySelector('span');
    if (span) span.textContent = 'Reloading…';
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch (_err) { /* ignore and reload anyway */ }
    location.reload();
  });
  return b;
}

function section(title: string): HTMLElement {
  const d = document.createElement('div');
  d.className = 'fq-sec';
  d.textContent = title;
  return d;
}

function collectTimeline(): HTMLElement[] {
  const set = new Set<HTMLElement>();
  document.querySelectorAll<HTMLElement>('.selection-info-bar button').forEach((b) => set.add(b));
  document.querySelectorAll<HTMLElement>('button').forEach((b) => {
    if (b.closest('.top-header,.editor-toolbar,.modal-card,.sidebar-panel,.fq-mirror,.fq-proxy')) return;
    if (/^(hms|range\W*|all|loop)$/i.test((b.textContent || '').trim())) set.add(b);
  });
  return Array.from(set).sort((a, b) =>
    a === b ? 0 : (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
}

function hideOriginals() {
  collectTimeline().forEach((o) => {
    const bar = o.closest<HTMLElement>('.selection-info-bar') || o;
    bar.setAttribute('data-fq-hide', '1');
  });
  const open = headerOpen();
  if (open) open.setAttribute('data-fq-hide', '1');
  const theme = headerTheme();
  if (theme) theme.setAttribute('data-fq-hide', '1');
}

function syncTools() {
  const tb = document.querySelector<HTMLElement>('.editor-toolbar');
  if (!tb) return;
  tb.querySelectorAll('.fq-mirror,.fq-sec').forEach((n) => n.remove());
  const first = tb.firstElementChild;
  const add = (n: HTMLElement) => { tb.insertBefore(n, first); };

  const fileRows: HTMLElement[] = [];
  const open = headerOpen();
  if (open) fileRows.push(mirror(open, 'Open file', false, 'fq-mirror'));
  const theme = headerTheme();
  if (theme) fileRows.push(mirror(theme, 'Theme', false, 'fq-mirror'));
  if (fileRows.length) {
    add(section('File & appearance'));
    fileRows.forEach(add);
  }
  add(section('Edit tools'));

  const timeline = collectTimeline();
  if (timeline.length) {
    tb.appendChild(section('Timeline & range'));
    timeline.forEach((o) => tb.appendChild(mirror(o, null, /^(hms|all|loop)/i.test(labelOf(o)), 'fq-mirror')));
  }
  const quick = Array.from(document.querySelectorAll<HTMLElement>('.empty-actions-toolbar button'));
  if (quick.length) {
    tb.appendChild(section('Quick actions'));
    quick.forEach((o) => tb.appendChild(mirror(o, null, false, 'fq-mirror')));
  }
}

function syncMenu() {
  const acts = document.querySelector<HTMLElement>('.header-actions');
  if (!acts) return;
  acts.querySelectorAll('.fq-proxy').forEach((n) => n.remove());
  const row = reloadRow();
  const kids = Array.from(acts.children) as HTMLElement[];
  const target = kids.find((k) => /install/i.test(k.textContent || ''))
    || kids.find((k) => /export/i.test(k.textContent || ''));
  if (target) acts.insertBefore(row, target); else acts.appendChild(row);
}

function setPanel(name: Panel) {
  if (name) root.dataset[KEY] = name;
  else delete root.dataset[KEY];
  document.querySelectorAll<HTMLElement>('.fq-hbtn').forEach((b) => {
    const mine = (b.classList.contains('fq-menu-btn') ? 'menu' : 'tools') === name;
    b.setAttribute('aria-expanded', String(mine));
    b.classList.toggle('active', mine);
  });
  if (name === 'tools') syncTools();
  if (name === 'menu') syncMenu();
}

function makeButton(cls: string, label: string, html: string, panel: 'menu' | 'tools') {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'fq-hbtn ' + cls;
  b.setAttribute('aria-label', label);
  b.setAttribute('aria-haspopup', 'true');
  b.setAttribute('aria-expanded', 'false');
  b.innerHTML = html;
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    setPanel(current() === panel ? '' : panel);
  });
  return b;
}

function setup() {
  const header = document.querySelector('.top-header');
  if (!header) return;
  if (document.querySelector('.editor-toolbar') && !header.querySelector('.fq-tools-btn')) {
    header.appendChild(makeButton('fq-tools-btn', 'Tools', TOOLS_ICON + '<span class="fq-hlabel">Tools</span>', 'tools'));
  }
  if (header.querySelector('.header-actions') && !header.querySelector('.fq-menu-btn')) {
    header.appendChild(makeButton('fq-menu-btn', 'Menu', MENU_ICON, 'menu'));
  }
  root.classList.add('fq-menu-on');
  hideOriginals();
}

document.addEventListener('pointerdown', (e) => {
  if (!current()) return;
  const t = e.target as Element | null;
  if (t && t.closest('.header-actions,.editor-toolbar,.fq-hbtn')) return;
  setPanel('');
}, true);

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') setPanel('');
});

document.addEventListener('click', (e) => {
  if (!current()) return;
  const btn = (e.target as Element | null)?.closest('.header-actions button,.editor-toolbar button');
  if (!btn || btn.closest('.font-size-adjuster')) return;
  if (/^\s*(undo|redo)/i.test(btn.textContent || '')) return;
  window.setTimeout(() => setPanel(''), 120);
});

let raf = 0;
const schedule = () => {
  if (raf) return;
  raf = requestAnimationFrame(() => { raf = 0; setup(); });
};
new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
schedule();

export {};

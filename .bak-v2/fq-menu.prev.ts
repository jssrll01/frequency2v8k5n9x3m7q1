const MENU_ICON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="5" r="1.1"/><circle cx="12" cy="12" r="1.1"/><circle cx="12" cy="19" r="1.1"/></svg>';
const TOOLS_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h8M18 6h2M4 12h2M12 12h8M4 18h10M20 18h0"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/></svg>';

type Panel = '' | 'menu' | 'tools';
const root = document.documentElement;
const KEY = 'fqPanel';

function current(): Panel {
  return (root.dataset[KEY] as Panel) || '';
}

function setPanel(name: Panel) {
  if (name) root.dataset[KEY] = name;
  else delete root.dataset[KEY];
  document.querySelectorAll<HTMLElement>('.fq-hbtn').forEach((b) => {
    const mine = (b.classList.contains('fq-menu-btn') ? 'menu' : 'tools') === name;
    b.setAttribute('aria-expanded', String(mine));
    b.classList.toggle('active', mine);
  });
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

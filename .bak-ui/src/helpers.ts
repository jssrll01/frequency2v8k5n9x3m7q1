export interface Helper { key: string; text: string; match: string[]; field: boolean }

type Raw = [string, string, string, number?];

const RAW: Raw[] = [
  ['fadein', 'Fade volume up gradually', 'fade in,fadein,fade-in'],
  ['fadeout', 'Fade volume down gradually', 'fade out,fadeout'],
  ['zoomin', 'Zoom in on waveform', 'zoom in,zoomin,zoom-in'],
  ['zoomout', 'Zoom out on waveform', 'zoom out,zoomout'],
  ['play', 'Play from cursor', 'play'],
  ['pause', 'Pause playback', 'pause'],
  ['stop', 'Stop and return to start', 'stop'],
  ['record', 'Record from microphone', 'record,rec,mic,microphone'],
  ['loop', 'Repeat the selection', 'loop,repeat'],
  ['rewind', 'Jump to start', 'rewind,skip back,to start,previous,prev'],
  ['forward', 'Jump to end', 'forward,skip forward,to end,next'],
  ['undo', 'Undo last change', 'undo'],
  ['redo', 'Redo last change', 'redo'],
  ['cut', 'Cut selection to clipboard', 'cut'],
  ['copy', 'Copy selection', 'copy'],
  ['paste', 'Paste at cursor', 'paste'],
  ['delete', 'Delete selection', 'delete,erase'],
  ['trim', 'Keep only the selection', 'trim,crop'],
  ['split', 'Split at cursor', 'split'],
  ['silence', 'Replace selection with silence', 'silence,mute selection'],
  ['normalize', 'Match peak level to maximum', 'normalize,normalise'],
  ['reverse', 'Play selection backwards', 'reverse'],
  ['gain', 'Make selection louder or quieter', 'gain,amplify'],
  ['speed', 'Change playback speed', 'speed,tempo,rate'],
  ['pitch', 'Shift pitch up or down', 'pitch'],
  ['eq', 'Adjust bass, mid and treble', 'eq,equalizer,equaliser'],
  ['select', 'Select a time range', 'select,selection,range'],
  ['volume', 'Adjust output volume', 'volume'],
  ['mute', 'Mute or unmute', 'mute,unmute'],
  ['import', 'Add an audio file', 'import,upload,add file,open file,add audio'],
  ['export', 'Save audio to your device', 'export,save,render'],
  ['download', 'Download a copy', 'download'],
  ['format', 'Choose output file type', 'format,type', 1],
  ['quality', 'Higher quality means larger files', 'quality,bitrate', 1],
  ['name', 'Name shown on saved file', 'name,file name,filename,title', 1],
  ['start', 'Start time of selection', 'start,from', 1],
  ['end', 'End time of selection', 'end,to', 1],
  ['search', 'Filter files by name', 'search,filter,find', 1],
  ['library', 'Your saved audio files', 'library'],
  ['rename', 'Rename this file', 'rename'],
  ['remove', 'Remove from library', 'remove'],
  ['settings', 'Change app settings', 'settings,preferences'],
  ['theme', 'Switch light or dark mode', 'theme,dark mode,light mode'],
  ['install', 'Install the app on device', 'install'],
  ['close', 'Close this window', 'close,dismiss'],
  ['confirm', 'Apply this change', 'apply,confirm,ok'],
  ['cancel', 'Discard and go back', 'cancel,discard'],
  ['waveform', 'Tap to place the cursor', 'waveform,canvas,timeline'],
  ['libraryEmpty', 'No audio yet. Add a file.', 'empty library,library empty'],
  ['emptyEditor', 'Add audio to begin editing', 'empty,dropzone,drop zone'],
];

export const HELPERS: Helper[] = RAW.map((r) => ({
  key: r[0],
  text: r[1],
  match: r[2].split(','),
  field: !!r[3],
}));
export const HELPER_COUNT = HELPERS.length;
export const HELP: Record<string, string> = {};
for (const h of HELPERS) HELP[h.key] = h.text;

const norm = (s: string) =>
  ' ' + s.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' ';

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

const SEL =
  'button,[role="button"],[role="tab"],input,select,textarea,a[href],canvas,[class*="empty"],[class*="dropzone"]';

export function installHelpers() {
  const run = () => document.querySelectorAll(SEL).forEach(annotate);
  let t = 0;
  new MutationObserver(() => {
    cancelAnimationFrame(t);
    t = requestAnimationFrame(run);
  }).observe(document.body, { childList: true, subtree: true });
  run();
}

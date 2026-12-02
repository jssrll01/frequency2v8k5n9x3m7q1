

export function getTaipeiDateTimeCode(date: Date = new Date()): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Taipei',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });

    const parts = formatter.formatToParts(date);
    const getPart = (type: string) => parts.find((p) => p.type === type)?.value || '00';

    const year = getPart('year');
    const month = getPart('month');
    const day = getPart('day');
    const hour = getPart('hour');
    const minute = getPart('minute');
    const second = getPart('second');

    return `${year}${month}${day}_${hour}${minute}${second}`;
  } catch {

    const d = new Date(date.getTime() + 8 * 3600 * 1000);
    const Y = d.getUTCFullYear();
    const M = String(d.getUTCMonth() + 1).padStart(2, '0');
    const D = String(d.getUTCDate()).padStart(2, '0');
    const h = String(d.getUTCHours()).padStart(2, '0');
    const m = String(d.getUTCMinutes()).padStart(2, '0');
    const s = String(d.getUTCSeconds()).padStart(2, '0');
    return `${Y}${M}${D}_${h}${m}${s}`;
  }
}

export function sanitizeFileName(name: string): string {
  if (!name || !name.trim()) return 'audio';

  let base = name.trim().replace(/\.[a-zA-Z0-9]{2,5}$/, '');

  base = base.replace(/^(edited|conv|rec|gen)_+/i, '');

  base = base.replace(/_\d{8}_\d{6}$/, '');

  base = base.replace(/[/\\?%*:|"<>#~;,\s]+/g, '_');

  base = base.replace(/^_+|_+$/g, '');

  return base || 'audio';
}

export interface GenerateFileNameOptions {
  sourceFileName: string;
  isEdited: boolean;
  date?: Date;

  maxTotalLength?: number;
}

export function generateDefaultExportFileName(options: GenerateFileNameOptions): string {
  const { sourceFileName, isEdited, date = new Date(), maxTotalLength = 48 } = options;

  const processTag = isEdited ? 'edited' : 'conv';
  const timeCode = getTaipeiDateTimeCode(date);

  const cleanSource = sanitizeFileName(sourceFileName);

  const fixedOverhead = processTag.length + 1 + 1 + timeCode.length;
  const maxSourceLength = Math.max(8, maxTotalLength - fixedOverhead);

  let truncatedSource = cleanSource;
  if (truncatedSource.length > maxSourceLength) {
    truncatedSource = truncatedSource.substring(0, maxSourceLength).replace(/_+$/, '');
  }

  return `${processTag}_${truncatedSource}_${timeCode}`;
}

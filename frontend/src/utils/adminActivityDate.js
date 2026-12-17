const SQLITE_UTC = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2}(?:\.\d+)?)$/;

export function parseActivityTimestamp(value) {
  if (value === null || value === undefined || String(value).trim() === '') return null;
  const text = String(value).trim();
  const normalized = SQLITE_UTC.test(text) ? `${text.replace(' ', 'T')}Z` : text;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatActivityTime(value, language = 'id', options = {}) {
  const date = parseActivityTimestamp(value);
  if (!date) return '—';
  const locale = language === 'en' ? 'en-GB' : 'id-ID';
  return new Intl.DateTimeFormat(locale, {
    dateStyle: options.dateStyle || 'medium',
    timeStyle: options.timeStyle || 'short',
    timeZone: 'Asia/Jakarta',
    hourCycle: 'h23',
  }).format(date);
}

// Alle Datumswerte werden intern als ISO-8601-Datum "YYYY-MM-DD" (lokale Zeit des Geräts) gespeichert.
export const pad = n => String(n).padStart(2, '0');

export function toISODate(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export const todayISO = () => toISODate(new Date());

export function isISODate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

// Altes Format der Vorversion: "1.12.2026" oder "01.12.2026"
export function parseLegacyDate(s) {
  const m = /^\s*(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})\s*$/.exec(String(s));
  if (!m) return null;
  const iso = `${m[3]}-${pad(m[2])}-${pad(m[1])}`;
  return isISODate(iso) ? iso : null;
}

function utc(iso) { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d); }
export function addDays(iso, n) {
  const dt = new Date(utc(iso) + n * 86400000);
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}
export const diffDays = (a, b) => Math.round((utc(b) - utc(a)) / 86400000); // b - a
export function weekStart(iso) { // Montag
  const wd = (new Date(utc(iso)).getUTCDay() + 6) % 7;
  return addDays(iso, -wd);
}
export function formatDate(iso, style = 'short') {
  if (!isISODate(iso)) return '';
  const o = style === 'long'
    ? { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }
    : { weekday: 'short', day: '2-digit', month: '2-digit', timeZone: 'UTC' };
  return new Date(utc(iso)).toLocaleDateString('de-DE', o);
}
export const formatShort = iso => isISODate(iso) ? `${iso.slice(8)}.${iso.slice(5, 7)}.` : '';

import { t } from '../i18n.js';
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmt = (n, d = 0) => (Number.isFinite(n) ? n.toLocaleString('de-DE', { maximumFractionDigits: d }) : '–');
export function parseNum(s) {
  if (s == null) return NaN;
  const x = String(s).trim().replace(',', '.');
  if (x === '') return NaN;
  const n = Number(x);
  return Number.isFinite(n) ? n : NaN;
}
export const $ = (s, r = document) => r.querySelector(s);
export const val = id => document.getElementById(id)?.value ?? '';
export const bar = (v, max, cls = '') => `<div class="bar ${cls}"><i style="width:${max > 0 ? Math.min(100, (v / max) * 100) : 0}%"></i></div>`;
export const empty = txt => `<div class="empty">${txt}</div>`;
export const clock = sec => { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60; return (h ? h + ':' + String(m).padStart(2, '0') : String(m).padStart(2, '0')) + ':' + String(s).padStart(2, '0'); };
export const field = (id, label, v = '', attrs = '') => `<div class="fld"><label for="${id}">${label}</label><input id="${id}" value="${esc(v)}" ${attrs}></div>`;
export const numField = (id, label, v = '', extra = '') => field(id, label, v, `type="text" inputmode="decimal" autocomplete="off" ${extra}`);
export const options = (list, sel) => list.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(sel) ? ' selected' : ''}>${esc(l)}</option>`).join('');
export const mealOptions = sel => options(['breakfast', 'lunch', 'dinner', 'snack'].map(m => [m, t('meals.' + m)]), sel);
export const seg = (items, active, action) => `<div class="seg" role="tablist">${items.map(([v, l]) => `<button role="tab" aria-selected="${v === active}" class="${v === active ? 'on' : ''}" data-a="${action}" data-v="${v}">${l}</button>`).join('')}</div>`;
export const mealOfDay = () => { const h = new Date().getHours(); return h < 10 ? 'breakfast' : h < 15 ? 'lunch' : h < 20 ? 'dinner' : 'snack'; };
export const tilde = e => (e ? '~' : '');

const P = {
  home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  training: '<path d="M6 7v10M3 9.5v5M18 7v10M21 9.5v5M6 12h12"/>',
  nutrition: '<path d="M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10M17 3c-2 2-3 5-3 8h3v10"/>',
  recipes: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5M9 8h6"/>',
  progress: '<path d="M3 3v18h18M7 15l4-5 3 3 5-7"/>',
  profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>',
  up: '<path d="M6 15l6-6 6 6"/>', down: '<path d="M6 9l6 6 6-6"/>', left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>',
  pause: '<path d="M8 5v14M16 5v14"/>', play: '<path d="M7 4l13 8-13 8z"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
};
export const icon = (n, size = 20) => `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;

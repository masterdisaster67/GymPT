import { getStorage, loadState, saveState } from './storage.js';
import { t } from './i18n.js';
import { todayISO } from './dates.js';
import { esc } from './ui/util.js';
import { icon } from './ui/util.js';
import * as home from './ui/home.js';
import * as training from './ui/training.js';
import * as nutrition from './ui/nutrition.js';
import * as recipes from './ui/recipes.js';
import * as progress from './ui/progress.js';
import * as profile from './ui/profile.js';

const screens = { home, training, nutrition, recipes, progress, profile };
const TABS = ['home', 'training', 'nutrition', 'recipes', 'progress', 'profile'];
const { ls, persistent } = getStorage();
const loaded = loadState(ls);
let sheetFn = null, toastTimer = null, confirmFn = null;

export const c = {
  ls, persistent, data: loaded.data, status: loaded.status,
  ui: { tab: 'home', day: todayISO(), rest: null },
  render, go, sheet, refreshSheet, closeSheet, toast, confirm: askConfirm,
  act: (name, el, ev) => actions[name]?.(c, el, ev),
  save(rerender = true) {
    const r = saveState(ls, c.data);
    if (!r.ok) toast('Speichern fehlgeschlagen! Speicher voll? Bitte sofort eine Sicherung exportieren.', 6000);
    if (rerender) render();
    return r.ok;
  },
};
const actions = {
  closeSheet,
  ...Object.assign({}, ...Object.values(screens).map(s => s.actions || {})),
  dismiss: () => { c.status.warning = null; c.status.info = null; render(); },
};

function go(tab) {
  if (!TABS.includes(tab)) tab = 'home';
  c.ui.tab = tab; if (location.hash !== '#' + tab) history.replaceState(null, '', '#' + tab);
  window.scrollTo(0, 0); render();
}
function render() {
  const view = document.getElementById('view');
  view.innerHTML = screens[c.ui.tab].view(c);
  document.getElementById('nav').innerHTML = TABS.map(k => `<button class="${k === c.ui.tab ? 'on' : ''}" data-a="go" data-v="${k}" ${k === c.ui.tab ? 'aria-current="page"' : ''}>${icon(k, 24)}<span>${t('nav.' + k)}</span></button>`).join('');
  if (sheetFn) refreshSheet();
}
function sheet(fn) { sheetFn = fn; const s = document.getElementById('sheet'); s.hidden = false; document.body.classList.add('lock'); refreshSheet(); }
function refreshSheet() { if (!sheetFn) return; const b = document.getElementById('sheetBody'), top = b.scrollTop; b.innerHTML = sheetFn(); b.scrollTop = top; }
function closeSheet() { sheetFn = null; c.ui.add = null; document.getElementById('sheet').hidden = true; document.body.classList.remove('lock'); }
function toast(msg, ms = 3200) { const el = document.getElementById('toast'); el.textContent = msg; el.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, ms); }
function askConfirm(text, onYes, { danger = false, label = 'OK' } = {}) {
  confirmFn = onYes; const d = document.getElementById('dlg');
  d.innerHTML = `<div class="dlgbox" role="alertdialog" aria-modal="true"><p>${esc(text)}</p><div class="btnrow2"><button class="btn secondary" data-a="dlgNo">Abbrechen</button><button class="btn ${danger ? 'danger' : ''}" data-a="dlgYes">${esc(label)}</button></div></div>`; d.hidden = false;
}
actions.dlgNo = () => { confirmFn = null; document.getElementById('dlg').hidden = true; };
actions.dlgYes = () => { const f = confirmFn; actions.dlgNo(); f?.(); };

document.addEventListener('click', e => { const el = e.target.closest('[data-a]'); if (!el || el.disabled) return; if (el.tagName === 'A') e.preventDefault(); actions[el.dataset.a]?.(c, el, e); });
document.addEventListener('change', e => { const el = e.target.closest('[data-c]'); if (el) actions[el.dataset.c]?.(c, el, e); });
document.addEventListener('input', e => { const el = e.target.closest('[data-i]'); if (el) actions[el.dataset.i]?.(c, el, e); });
window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (TABS.includes(h) && h !== c.ui.tab) { c.ui.tab = h; render(); } });
setInterval(() => training.tick(c), 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (c.ui.day === undefined) c.ui.day = todayISO(); training.tick(c); } });

if (loaded.needsSave) c.save(false);
const h = location.hash.slice(1); c.ui.tab = TABS.includes(h) ? h : (c.data.activeWorkout ? 'training' : 'home');
render();

// ---- Service Worker + Update-Hinweis ----
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('./sw.js');
      const notify = w => { const b = document.getElementById('update'); b.hidden = false; b.querySelector('button').onclick = () => w.postMessage('SKIP_WAITING'); };
      if (reg.waiting && navigator.serviceWorker.controller) notify(reg.waiting);
      reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) notify(w); }); });
      let reloaded = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloaded) return; reloaded = true; location.reload(); });
      document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
    } catch (err) { console.warn('Offline-Modus nicht verfügbar:', err); }
  });
}

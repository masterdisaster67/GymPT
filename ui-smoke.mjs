// Oberflächen-Rauchtest (benötigt: npm install). Start: npm run test:ui
import { JSDOM } from 'jsdom';
import { readFileSync } from 'node:fs';
const root = new URL('../', import.meta.url).pathname;
const html = readFileSync(root + 'index.html', 'utf8').replace(/<script[\s\S]*?<\/script>/, '');
const dom = new JSDOM(html, { url: 'https://masterdisaster67.github.io/GymPT/', pretendToBeVisual: true });
const w = dom.window;
for (const k of ['window', 'document', 'location', 'history', 'navigator', 'localStorage', 'File', 'Blob', 'URL', 'HTMLElement']) {
  try { Object.defineProperty(globalThis, k, { value: w[k], configurable: true, writable: true }); } catch {}
}
globalThis.window.scrollTo = () => {};
const errors = []; w.addEventListener('error', e => errors.push(e.message)); process.on('unhandledRejection', e => errors.push('REJ ' + e));
// Altdaten der Vorversion vorbereiten -> testet Übernahme in der echten App
w.localStorage.setItem('gympt-v2', JSON.stringify({ sets: [{ split: 'Oberkörper', exercise: 'Bankdrücken', kg: 60, reps: 8, date: '1.12.2026' }], weight: 77, weights: [{ kg: 77, date: '1.12.2026' }], foodByDay: { '1.12.2026': { p: 100, c: 200, f: 50, fiber: 20 } }, recipes: [] }));
const { c } = await import(root + 'js/app.js');
const $ = s => w.document.querySelector(s), $$ = s => [...w.document.querySelectorAll(s)];
const click = sel => { const el = typeof sel === 'string' ? $(sel) : sel; if (!el) throw new Error('Nicht gefunden: ' + sel); el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); };
const setv = (id, v) => { const el = w.document.getElementById(id); if (!el) throw new Error('Feld fehlt: ' + id); el.value = v; el.dispatchEvent(new w.Event('input', { bubbles: true })); };
const log = (n, ok, extra = '') => console.log((ok ? 'OK   ' : 'FAIL ') + n + (extra ? ' – ' + extra : ''));
const text = () => $('#view').textContent;

log('Start: Home gerendert', /Dein Überblick|Hallo/.test(text()));
log('Altdaten übernommen (1 Training, 1 Gewicht)', c.data.workouts.length === 1 && c.data.body.length === 1 && c.status.source === 'migrated', c.status.info);
log('Legacy-Schlüssel unverändert', !!w.localStorage.getItem('gympt-v2') && !!w.localStorage.getItem('gympt-v3'));
for (const tab of ['training', 'nutrition', 'recipes', 'progress', 'profile', 'home']) { click(`#nav [data-v="${tab}"]`); log('Tab ' + tab, $('#view').innerHTML.length > 200 && c.ui.tab === tab); }

// Ernährung: Lebensmittel 150 g
click('#nav [data-v="nutrition"]'); click('[data-a="nuAdd"][data-meal="lunch"]');
click('[data-a="nuPickFood"][data-id="haehnchen"]'); setv('nuGrams', '150');
log('Vorschau 150 g Hähnchen = 46,5 g Protein', $('#nuPrev').textContent.includes('46,5'), $('#nuPrev').textContent);
click('[data-a="nuSaveFood"]');
const e = (c.data.meals[c.ui.day] || [])[0];
log('Eintrag gespeichert', e && e.p === 46.5 && e.kcal === 247.5, JSON.stringify(e && [e.p, e.kcal]));
log('Tagesübersicht zeigt Kalorien', /247,5|248/.test(text()));
// manuell + löschen
click('[data-a="nuAdd"][data-meal="snack"]'); click('[data-a="nuMode"][data-v="manual"]'); setv('mName', 'Test'); setv('mP', '20'); click('[data-a="nuSaveManual"]');
log('Manueller Eintrag (kcal aus Makros = 80)', c.data.meals[c.ui.day].some(x => x.name === 'Test' && x.kcal === 80 && x.estimated));
click('[data-a="nuDel"]'); click('[data-a="dlgYes"]'); log('Eintrag löschen mit Bestätigung', c.data.meals[c.ui.day].length === 1);
// Rezept ins Tagebuch
click('#nav [data-v="recipes"]'); log('4 Beispielrezepte', $$('.rcard').length === 4);
click('.rcard'); click('[data-a="rcLog"]'); setv('rcPortions', '2'); click('[data-a="nuSaveRecipe"]');
log('Rezept (2 Portionen) im heutigen Tagebuch', c.data.meals[c.ui.day].some(x => x.kind === 'recipe' && x.qty === 2));
// Training
click('#nav [data-v="training"]'); click('[data-a="startDay"]');
log('Workout läuft mit 6 Übungen', c.data.activeWorkout && c.data.activeWorkout.entries.length === 6);
log('Vorherige Leistung bei Bankdrücken angezeigt', /Letztes Mal.*60×8/.test(text()), '');
const kg = $('[data-f="kg"]'), reps = $('[data-f="reps"]');
kg.value = '62,5'; kg.dispatchEvent(new w.Event('change', { bubbles: true })); reps.value = '8'; reps.dispatchEvent(new w.Event('change', { bubbles: true }));
click('[data-a="setDone"]');
log('Satz abgehakt, Pausentimer läuft', c.data.activeWorkout.entries[0].sets[0].done && !!c.ui.rest);
click('[data-a="wkPause"]'); log('Pause', c.data.activeWorkout.runningSince === null); click('[data-a="wkResume"]'); log('Weiter', !!c.data.activeWorkout.runningSince);
click('[data-a="wkFinish"]'); click('[data-a="dlgYes"]');
const wk = c.data.workouts.find(x => x.planId); log('Training gespeichert (nur abgehakter Satz)', c.data.activeWorkout === null && wk && wk.entries.length === 1 && wk.entries[0].sets[0].kg === 62.5, JSON.stringify(wk?.entries[0].sets));
// Plan bearbeiten
click('[data-a="trSub"][data-v="plans"]'); click('[data-a="planDup"]'); log('Plan dupliziert', c.data.plans.length === 2);
click('[data-a="planOpen"]'); click('[data-a="dayExMove"][data-day="0"][data-i="1"][data-dir="-1"]');
log('Plan-Editor: Reihenfolge geändert', c.data.plans.find(p => p.id === c.ui.planEdit).days[0].exercises[0] === 'latzug');
// Eigene Übung
click('[data-a="trSub"][data-v="library"]'); click('[data-a="exNew"]'); setv('xnName', 'Dips'); click('[data-a="exSave"]'); log('Eigene Übung', c.data.exercises.length === 1);
// Fortschritt
click('#nav [data-v="progress"]'); log('Gewichtsdiagramm (1 Punkt) vorhanden', !!$('svg.chart'));
setv('b_kg', '76,2'); setv('b_waist', '81'); click('[data-a="bodySave"]'); log('Messung gespeichert', c.data.body.some(b => b.kg === 76.2 && b.waist === 81));
click('[data-a="pgTab"][data-v="training"]'); log('Trainingsstatistik (Balken + Rekorde)', !!$('svg.chart') && /Gemessen/.test(text()) && /Geschätzt/.test(text()));
click('[data-a="pgTab"][data-v="nutrition"]'); log('Ernährungsauswertung', !!$('svg.chart') && /Makroverteilung/.test(text()));
// Profil
click('#nav [data-v="profile"]'); setv('tP', '140'); click('[data-a="prSave"]'); log('Ziele speichern', c.data.settings.targets.p === 140);
setv('pAge', '5'); click('[data-a="prSave"]'); log('Ungültiges Alter abgelehnt', c.data.settings.age === 22);
// Persistenz: neu laden
const saved = JSON.parse(w.localStorage.getItem('gympt-v3')); log('Persistiert (v3)', saved.schemaVersion === 3 && saved.workouts.length === 2 && saved.settings.targets.p === 140);
// Tageswechsel
const d0 = c.ui.day; click('#nav [data-v="nutrition"]'); click('[data-a="nuDay"][data-v="-1"]'); log('Vortag: leer', /Noch nichts eingetragen/.test(text()) && c.ui.day !== d0);
log('Keine JS-Fehler', errors.length === 0, errors.join(' | '));
process.exit(0);

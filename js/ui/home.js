import { esc, fmt, bar, empty, icon } from './util.js';
import { t } from '../i18n.js';
import { todayISO, formatDate, formatShort, diffDays } from '../dates.js';
import { dayTotals } from '../nutrition.js';
import { byDate, workoutVolume, countSets, weeklyStats } from '../workout.js';
import { computeInsights } from '../insights.js';

export function nextDay(d) {
  const plan = d.plans.find(p => p.id === d.activePlanId);
  if (!plan || !plan.days.length) return null;
  const last = byDate(d.workouts).filter(w => w.planId === plan.id).pop();
  const idx = last ? plan.days.findIndex(x => x.name === last.dayName) : -1;
  return { plan, day: plan.days[(idx + 1) % plan.days.length] };
}

export function view(c) {
  const d = c.data, today = todayISO(), tg = d.settings.targets, tot = dayTotals(d.meals[today]);
  const body = [...d.body].filter(b => b.kg !== null).sort((a, b) => a.date.localeCompare(b.date));
  const lastBody = body[body.length - 1], lastW = byDate(d.workouts).pop(), nd = nextDay(d);
  const week = weeklyStats(d.workouts, today, 1)[0];
  const ins = computeInsights(d, today, new Date().getHours());
  const backupAge = d.meta.lastBackupAt ? diffDays(d.meta.lastBackupAt.slice(0, 10), today) : null;
  const needBackup = (d.workouts.length || Object.keys(d.meals).length || d.body.length) && (backupAge === null || backupAge > 14);
  return `
  <div class="eyebrow">${formatDate(today, 'long')}</div><h1>${d.settings.name ? 'Hallo, ' + esc(d.settings.name) : 'Dein Überblick'}</h1>
  ${c.status.warning ? `<div class="note warn">${esc(c.status.warning)} <button class="link" data-a="dismiss">Ausblenden</button></div>` : ''}${c.status.info ? `<div class="note">${esc(c.status.info)} <button class="link" data-a="dismiss">Ausblenden</button></div>` : ''}
  ${!c.persistent ? '<div class="note warn">Der Browser-Speicher ist deaktiviert (z. B. privater Modus). Daten gehen beim Schließen verloren.</div>' : ''}
  ${needBackup ? `<div class="note warn"><b>Datensicherung empfohlen.</b> ${backupAge === null ? 'Du hast noch nie eine Sicherung exportiert.' : `Letzte Sicherung vor ${backupAge} Tagen.`} <a href="#profile" data-a="go" data-v="profile">Jetzt sichern</a></div>` : ''}
  <div class="card"><div class="row"><h3>Heute gegessen</h3><button class="link" data-a="go" data-v="nutrition">Öffnen ${icon('right', 14)}</button></div>
    <div class="big">${fmt(tot.kcal)} <small>/ ${fmt(tg.kcal)} kcal</small></div>${bar(tot.kcal, tg.kcal)}
    <div class="row sm mt"><span>Protein ${fmt(tot.p)} / ${fmt(tg.p)} g</span><span>${tg.kcal - tot.kcal >= 0 ? 'noch ' + fmt(tg.kcal - tot.kcal) + ' kcal' : fmt(tot.kcal - tg.kcal) + ' kcal drüber'}</span></div>${bar(tot.p, tg.p, 'alt')}
    <button class="btn full mt" data-a="homeAddFood">${icon('plus', 18)} Mahlzeit eintragen</button></div>
  <div class="card"><h3>Nächstes Training</h3>
    ${nd ? `<div class="row"><div><b>${esc(nd.day.name)}</b><div class="sm muted">${esc(nd.plan.name)} · ${nd.day.exercises.length} Übungen</div></div><button class="btn" data-a="startDay" data-plan="${esc(nd.plan.id)}" data-day="${esc(nd.day.id)}">Starten</button></div>` : empty('Lege unter „Training“ einen Plan an.')}
    <button class="btn secondary full mt" data-a="startFree">Freies Training starten</button></div>
  <div class="grid2">
    <div class="card stat"><span>Diese Woche</span><strong>${week.sessions}</strong><span>Trainings · ${week.sets} Sätze</span></div>
    <div class="card stat"><span>Körpergewicht</span><strong>${lastBody ? fmt(lastBody.kg, 1) + ' kg' : '–'}</strong><span>${lastBody ? formatShort(lastBody.date) : 'Noch kein Eintrag'}</span></div>
  </div>
  ${lastW ? `<div class="card"><h3>Letztes Training</h3><div class="row"><div><b>${esc(lastW.dayName || 'Training')}</b><div class="sm muted">${formatDate(lastW.date)} · ${countSets(lastW)} Sätze · ${fmt(workoutVolume(lastW))} kg Volumen</div></div></div></div>` : ''}
  ${ins.length ? `<div class="card"><h3>Hinweise aus deinen Daten</h3>${ins.map(i => `<div class="note ${i.tone === 'warn' ? 'warn' : ''}">${esc(i.text)}</div>`).join('')}</div>` : ''}
  <div class="card"><div class="row"><h3>Körpergewicht</h3></div><button class="btn secondary full" data-a="go" data-v="progress">Gewicht / Maße eintragen</button></div>`;
}
export const actions = {
  go: (c, el) => c.go(el.dataset.v),
  homeAddFood: c => { c.ui.day = todayISO(); c.go('nutrition'); c.act('nuAdd', { dataset: { meal: '' } }); },
};

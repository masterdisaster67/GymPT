import { esc, fmt, empty, icon, numField, field, val, parseNum, seg, options, bar } from './util.js';
import { t } from '../i18n.js';
import { MUSCLES, allExercises } from '../data.js';
import { todayISO, addDays, formatShort, formatDate, weekStart } from '../dates.js';
import { dayTotals, macroSplit } from '../nutrition.js';
import { weeklyStats, muscleSets, exerciseHistory, exerciseRecords, avgSessionsPerWeek } from '../workout.js';
import { lineChart, barChart } from '../charts.js';
import { uid } from '../id.js';

const KEYS = ['kg', 'fat', 'chest', 'waist', 'hip', 'arm', 'thigh', 'calf'];
const noData = 'Noch keine Daten – sobald du etwas einträgst, erscheint hier dein echter Verlauf.';

function bodyView(c) {
  const d = c.data, metric = c.ui.metric || 'kg', rows = [...d.body].sort((a, b) => a.date.localeCompare(b.date));
  const pts = rows.filter(r => r[metric] !== null).map(r => ({ label: formatShort(r.date), value: r[metric] }));
  const latest = k => [...rows].reverse().find(r => r[k] !== null);
  const diff = pts.length > 1 ? pts[pts.length - 1].value - pts[0].value : null;
  return `<div class="card"><div class="fld"><label for="metric">Verlauf anzeigen</label><select id="metric" data-c="metric">${options(KEYS.map(k => [k, t('measures.' + k)]), metric)}</select></div>
    ${pts.length ? lineChart(pts, { unit: metric === 'kg' ? 'kg' : metric === 'fat' ? '%' : 'cm', label: t('measures.' + metric) }) + (diff !== null ? `<div class="sm muted">Veränderung seit erstem Eintrag: ${diff > 0 ? '+' : ''}${fmt(diff, 1)}</div>` : '') : `<div class="empty">${noData}</div>`}</div>
  <div class="card"><h3>Neue Messung</h3>${field('bDate', 'Datum', todayISO(), 'type="date"')}<div class="two">${KEYS.map(k => numField('b_' + k, t('measures.' + k), '')).join('')}</div>
    <div class="sm muted">Nur ausfüllen, was du gemessen hast. Eine Messung am selben Tag wird ergänzt.</div><button class="btn full mt" data-a="bodySave">Speichern</button></div>
  <div class="card"><h3>Letzte Werte</h3>${KEYS.map(k => { const l = latest(k); return l ? `<div class="li"><span class="grow">${t('measures.' + k)}</span><b>${fmt(l[k], 1)}</b><span class="sm muted">${formatShort(l.date)}</span></div>` : ''; }).join('') || empty('Noch keine Messungen.')}</div>
  <div class="card"><h3>Einträge</h3>${[...rows].reverse().slice(0, 30).map(r => `<div class="li"><div class="grow"><b>${formatDate(r.date)}</b><div class="sm muted">${KEYS.filter(k => r[k] !== null).map(k => t('measures.' + k).replace(/ \(.*\)/, '') + ' ' + fmt(r[k], 1)).join(' · ')}</div></div><button class="icbtn" aria-label="Eintrag löschen" data-a="bodyDel" data-id="${r.id}">${icon('trash', 18)}</button></div>`).join('') || empty('Noch keine Einträge.')}</div>`;
}
function trainingView(c) {
  const d = c.data, today = todayISO(), w = d.workouts;
  if (!w.length) return `<div class="card">${empty(noData)}</div>`;
  const weeks = weeklyStats(w, today, 8), ex = allExercises(d), usedIds = [...new Set(w.flatMap(x => x.entries.map(e => e.exerciseId)))];
  const names = Object.fromEntries(w.flatMap(x => x.entries.map(e => [e.exerciseId, e.name])));
  const sel = usedIds.includes(c.ui.pgEx) ? c.ui.pgEx : usedIds[0];
  const hist = exerciseHistory(w, sel), rec = exerciseRecords(w, sel);
  const ms = muscleSets(w, addDays(today, -27), today), msMax = Math.max(1, ...Object.values(ms));
  const recs = usedIds.map(id => ({ id, name: names[id], r: exerciseRecords(w, id) }));
  return `<div class="card"><h3>Trainingsvolumen pro Woche</h3>${barChart(weeks.map(x => ({ label: formatShort(x.weekStart), value: x.volume })), { unit: 'kg', label: 'Wochenvolumen in kg' }) || `<div class="empty">${noData}</div>`}
    <div class="sm muted">Volumen = Summe aus Gewicht × Wiederholungen. Ø ${fmt(avgSessionsPerWeek(w, today, 4), 1)} Trainings pro Woche (letzte 4 Wochen).</div></div>
  <div class="card"><h3>Kraftentwicklung</h3><div class="fld"><label for="pgEx">Übung</label><select id="pgEx" data-c="pgEx">${options(usedIds.map(i => [i, names[i]]), sel)}</select></div>
    ${hist.some(h => h.e1rm > 0) ? lineChart(hist.filter(h => h.e1rm > 0).map(h => ({ label: formatShort(h.date), value: h.e1rm })), { unit: 'kg', label: 'Geschätztes 1RM' }) + '<div class="sm muted">Geschätztes 1RM nach Epley (Gewicht × (1 + Wdh. ÷ 30)), nur bis 12 Wiederholungen. Das ist eine Schätzung, kein gemessener Wert.</div>' : '<div class="empty">Für ein geschätztes 1RM braucht es Sätze mit 1–12 Wiederholungen.</div>'}
    ${rec.maxWeight ? `<div class="li"><span class="grow">Höchstes Gewicht (gemessen)</span><b>${fmt(rec.maxWeight.kg, 1)} kg × ${rec.maxWeight.reps}</b></div>` : ''}</div>
  <div class="card"><h3>Persönliche Rekorde</h3>${recs.map(({ name, r }) => `<div class="li col"><b>${esc(name)}</b><div class="sm"><span class="tag real">Gemessen</span> ${fmt(r.maxWeight.kg, 1)} kg × ${r.maxWeight.reps} (${formatShort(r.maxWeight.date)}) · bester Satz ${fmt(r.bestSetVolume.volume)} kg Volumen</div>${r.bestE1rm ? `<div class="sm"><span class="tag est">Geschätzt</span> 1RM ca. ${fmt(r.bestE1rm.value, 1)} kg</div>` : ''}</div>`).join('')}</div>
  <div class="card"><h3>Sätze je Muskelgruppe (letzte 4 Wochen)</h3>${MUSCLES.filter(m => ms[m]).map(m => `<div class="mrow"><div class="row"><span>${t('muscles.' + m)}</span><b>${ms[m]}</b></div>${bar(ms[m], msMax)}</div>`).join('') || empty('Für ältere Trainings ohne Muskelgruppe liegen keine Angaben vor.')}</div>`;
}
function nutritionView(c) {
  const d = c.data, today = todayISO(), tg = d.settings.targets;
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13)), logged = days.filter(x => (d.meals[x] || []).length);
  if (!logged.length) return `<div class="card">${empty(noData)}</div>`;
  const tot = x => dayTotals(d.meals[x]);
  const last7 = days.slice(7).filter(x => (d.meals[x] || []).length), avg = k => last7.length ? last7.reduce((a, x) => a + tot(x)[k], 0) / last7.length : 0;
  const avgT = { p: avg('p'), c: avg('c'), f: avg('f') }, split = macroSplit(avgT);
  return `<div class="card"><h3>Kalorien (14 Tage)</h3>${barChart(days.map(x => ({ label: formatShort(x), value: tot(x).kcal })), { unit: 'kcal', target: tg.kcal, label: 'Kalorienverlauf' })}</div>
  <div class="card"><h3>Protein (14 Tage)</h3>${barChart(days.map(x => ({ label: formatShort(x), value: tot(x).p })), { unit: 'g', target: tg.p, label: 'Proteinverlauf' })}</div>
  <div class="card"><h3>Ø der letzten 7 Tage</h3><div class="sm muted">Berechnet aus ${last7.length} Tag(en) mit Einträgen. Tage ohne Eintrag zählen nicht mit.</div>
    ${last7.length ? ['kcal', 'p', 'c', 'f', 'fiber'].map(k => `<div class="li"><span class="grow">${t('nutrients.' + k)}</span><b>${fmt(avg(k))} ${k === 'kcal' ? 'kcal' : 'g'}</b><span class="sm muted">Ziel ${fmt(tg[k])}</span></div>`).join('') : empty('In den letzten 7 Tagen gibt es keine Einträge.')}
    ${split ? `<h3 class="mt">Makroverteilung (Kalorienanteile)</h3><div class="macrobar" role="img" aria-label="Protein ${Math.round(split.p)} Prozent, Kohlenhydrate ${Math.round(split.c)} Prozent, Fett ${Math.round(split.f)} Prozent"><i class="mp" style="width:${split.p}%"></i><i class="mc" style="width:${split.c}%"></i><i class="mf" style="width:${split.f}%"></i></div>
    <div class="sm"><span class="dot mp"></span>Protein ${Math.round(split.p)} % &nbsp;<span class="dot mc"></span>KH ${Math.round(split.c)} % &nbsp;<span class="dot mf"></span>Fett ${Math.round(split.f)} %</div>` : ''}</div>`;
}
export function view(c) {
  const tab = c.ui.pgTab || 'body';
  return `<div class="eyebrow">Deine Entwicklung</div><h1>Fortschritt</h1>${seg([['body', 'Körper'], ['training', 'Training'], ['nutrition', 'Ernährung']], tab, 'pgTab')}${{ body: bodyView, training: trainingView, nutrition: nutritionView }[tab](c)}`;
}
export const actions = {
  pgTab: (c, el) => { c.ui.pgTab = el.dataset.v; c.render(); },
  metric: (c, el) => { c.ui.metric = el.value; c.render(); },
  pgEx: (c, el) => { c.ui.pgEx = el.value; c.render(); },
  bodySave: c => {
    const date = val('bDate'), entry = { id: uid(), date };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return c.toast('Bitte ein Datum wählen.');
    let any = false;
    for (const k of KEYS) { const raw = val('b_' + k).trim(), n = parseNum(raw); if (raw === '') { entry[k] = null; continue; }
      const max = k === 'fat' ? 80 : 500, min = k === 'kg' ? 20 : k === 'fat' ? 2 : 10;
      if (!(n >= min && n <= max)) return c.toast(`${t('measures.' + k)}: bitte einen Wert zwischen ${min} und ${max} eingeben.`);
      entry[k] = n; any = true; }
    if (!any) return c.toast('Bitte mindestens einen Wert eintragen.');
    const ex = c.data.body.find(b => b.date === date);
    if (ex) KEYS.forEach(k => { if (entry[k] !== null) ex[k] = entry[k]; }); else c.data.body.push(entry);
    c.save(); c.toast('Gespeichert');
  },
  bodyDel: (c, el) => c.confirm('Diesen Eintrag löschen?', () => { c.data.body = c.data.body.filter(b => b.id !== el.dataset.id); c.save(); }, { danger: true, label: 'Löschen' }),
};

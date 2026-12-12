import { esc, fmt, empty, icon, numField, field, val, parseNum, seg, options, clock } from './util.js';
import { t } from '../i18n.js';
import { MUSCLES, allExercises, byId } from '../data.js';
import { todayISO, formatDate, toISODate } from '../dates.js';
import { byDate, e1RM, lastPerformance, workoutVolume, countSets, countReps } from '../workout.js';
import { uid } from '../id.js';

export const elapsedSec = aw => (aw.accMs + (aw.runningSince ? Date.now() - aw.runningSince : 0)) / 1000;
const exMap = c => byId(allExercises(c.data));
const clone = o => JSON.parse(JSON.stringify(o));

function newEntry(c, ex) {
  const last = lastPerformance(c.data.workouts, ex.id, c.data.activeWorkout?.editingId);
  const sets = Array.from({ length: ex.sets || 3 }, (_, i) => { const s = last ? (last.sets[i] || last.sets[last.sets.length - 1]) : null; return { kg: s ? s.kg : null, reps: s ? s.reps : null, done: false }; });
  return { exerciseId: ex.id, name: ex.name, muscle: ex.muscle, target: `${ex.sets} × ${ex.reps[0]}–${ex.reps[1]}`, sets };
}
function begin(c, ids, dayName, planId) {
  if (c.data.activeWorkout) return c.toast('Es läuft bereits ein Training.');
  const m = exMap(c);
  c.data.activeWorkout = { id: uid(), date: todayISO(), startedAt: new Date().toISOString(), durationSec: 0, dayName, planId, note: '', accMs: 0, runningSince: Date.now(), editingId: null, entries: ids.map(i => m[i]).filter(Boolean).map(e => newEntry(c, e)) };
  c.ui.tab = 'training'; c.save(); c.go('training');
}

export function view(c) {
  if (c.data.activeWorkout) return workoutView(c);
  const sub = c.ui.trSub || 'start';
  return `<div class="eyebrow">Training</div><h1>${{ start: 'Workout starten', plans: 'Trainingspläne', library: 'Übungen', history: 'Verlauf' }[sub]}</h1>
  ${seg([['start', 'Start'], ['plans', 'Pläne'], ['library', 'Übungen'], ['history', 'Verlauf']], sub, 'trSub')}${{ start: startView, plans: plansView, library: libraryView, history: historyView }[sub](c)}`;
}
function startView(c) {
  const plan = c.data.plans.find(p => p.id === c.data.activePlanId), m = exMap(c);
  return `${plan ? `<div class="sm muted">Aktiver Plan: <b>${esc(plan.name)}</b></div>${plan.days.map(day => `<div class="card"><div class="row"><div><b>${esc(day.name)}</b><div class="sm muted">${day.exercises.map(i => esc(m[i]?.name || '?')).join(', ') || 'Keine Übungen'}</div></div><button class="btn" data-a="startDay" data-plan="${esc(plan.id)}" data-day="${esc(day.id)}">Start</button></div></div>`).join('')}` : empty('Kein aktiver Plan. Lege unter „Pläne“ einen an.')}
  <button class="btn secondary full" data-a="startFree">Freies Training (ohne Plan)</button>`;
}
function plansView(c) {
  const d = c.data;
  if (c.ui.planEdit) return planEditor(c);
  return `<button class="btn full" data-a="planNew">${icon('plus', 18)} Neuen Plan erstellen</button><div class="stack mt">${d.plans.map(p => `<div class="card"><div class="row"><div><b>${esc(p.name)}</b><div class="sm muted">${p.days.length} Trainingstage</div></div>${p.id === d.activePlanId ? '<span class="pill">Aktiv</span>' : `<button class="btn secondary sm" data-a="planActive" data-id="${esc(p.id)}">Aktiv setzen</button>`}</div>
    <div class="btnrow2 mt"><button class="btn secondary" data-a="planOpen" data-id="${esc(p.id)}">Bearbeiten</button><button class="btn secondary" data-a="planDup" data-id="${esc(p.id)}">Duplizieren</button><button class="btn danger" data-a="planDel" data-id="${esc(p.id)}" aria-label="Plan löschen">${icon('trash', 18)}</button></div></div>`).join('') || empty('Noch keine Pläne.')}</div>`;
}
function planEditor(c) {
  const p = c.data.plans.find(x => x.id === c.ui.planEdit), m = exMap(c);
  if (!p) { c.ui.planEdit = null; return ''; }
  return `<button class="link" data-a="planBack">${icon('left', 14)} Alle Pläne</button>${field('plName', 'Planname', p.name, 'maxlength="80" data-c="planName"')}
  ${p.days.map((day, di) => `<div class="card"><div class="row">${field('dn' + di, 'Trainingstag', day.name, `maxlength="80" data-c="dayName" data-day="${di}"`)}<button class="icbtn" aria-label="Tag löschen" data-a="dayDel" data-day="${di}">${icon('trash', 18)}</button></div>
    ${day.exercises.map((id, ei) => `<div class="li"><span class="grow">${esc(m[id]?.name || 'Gelöschte Übung')}</span><button class="icbtn" aria-label="Nach oben" data-a="dayExMove" data-day="${di}" data-i="${ei}" data-dir="-1" ${ei === 0 ? 'disabled' : ''}>${icon('up', 18)}</button><button class="icbtn" aria-label="Nach unten" data-a="dayExMove" data-day="${di}" data-i="${ei}" data-dir="1" ${ei === day.exercises.length - 1 ? 'disabled' : ''}>${icon('down', 18)}</button><button class="icbtn" aria-label="Entfernen" data-a="dayExDel" data-day="${di}" data-i="${ei}">${icon('x', 18)}</button></div>`).join('')}
    <button class="btn secondary full mt" data-a="dayExAdd" data-day="${di}">${icon('plus', 18)} Übung hinzufügen</button></div>`).join('')}
  <button class="btn secondary full" data-a="dayAdd">${icon('plus', 18)} Trainingstag hinzufügen</button>`;
}
function libraryView(c) {
  const mu = c.ui.libMuscle || '', list = allExercises(c.data).filter(e => !mu || e.muscle === mu);
  return `<div class="fld"><label for="libMuscle">Muskelgruppe</label><select id="libMuscle" data-c="libMuscle">${options([['', 'Alle'], ...MUSCLES.map(m => [m, t('muscles.' + m)])], mu)}</select></div>
  <button class="btn full" data-a="exNew">${icon('plus', 18)} Eigene Übung anlegen</button><div class="mt">${list.map(e => `<button class="li btnrow" data-a="exInfo" data-id="${esc(e.id)}"><div class="grow"><b>${esc(e.name)}</b>${e.builtin ? '' : ' <span class="pill">eigene</span>'}<div class="sm muted">${t('muscles.' + e.muscle)} · ${esc(e.type)} · ${esc(e.equipment || '–')}</div></div>${icon('right', 16)}</button>`).join('')}</div>`;
}
function historyView(c) {
  const list = byDate(c.data.workouts).reverse();
  return list.length ? list.map(w => `<button class="card btnrow" data-a="histOpen" data-id="${esc(w.id)}"><div class="grow"><b>${esc(w.dayName || 'Training')}</b><div class="sm muted">${formatDate(w.date)} · ${w.durationSec ? Math.round(w.durationSec / 60) + ' Min. · ' : ''}${countSets(w)} Sätze · ${fmt(workoutVolume(w))} kg Volumen</div></div>${icon('right', 16)}</button>`).join('') : empty('Noch keine Trainings gespeichert. Starte dein erstes Workout!');
}

function workoutView(c) {
  const aw = c.data.activeWorkout, running = !!aw.runningSince, rest = c.ui.rest;
  return `<div class="eyebrow">${aw.editingId ? 'Training bearbeiten' : 'Training läuft'}</div><h1>${esc(aw.dayName || 'Freies Training')}</h1>
  <div class="card wk"><div class="row"><div><div class="sm muted">Dauer</div><div class="big" data-timer="work">${clock(elapsedSec(aw))}</div></div>
    <button class="btn secondary" data-a="${running ? 'wkPause' : 'wkResume'}">${icon(running ? 'pause' : 'play', 18)} ${running ? 'Pause' : 'Weiter'}</button></div></div>
  <div class="card"><div class="row"><h3>Satzpause</h3>${rest ? `<b class="big sm2" data-timer="rest">${clock((rest.endsAt - Date.now()) / 1000)}</b>` : ''}</div>
    <div class="btnrow2">${[60, 90, 120, 180].map(s => `<button class="btn secondary" data-a="restStart" data-s="${s}">${s >= 120 ? s / 60 + ' Min' : s + ' s'}</button>`).join('')}${rest ? `<button class="btn danger" data-a="restStop" aria-label="Pause beenden">${icon('x', 18)}</button>` : ''}</div></div>
  ${aw.entries.map((e, ei) => { const last = lastPerformance(c.data.workouts, e.exerciseId, aw.editingId);
    return `<div class="card ent"><div class="row"><div><b>${esc(e.name)}</b><div class="sm muted">${e.muscle ? t('muscles.' + e.muscle) + ' · ' : ''}Ziel ${esc(e.target || '–')}</div></div><button class="icbtn" aria-label="Übung entfernen" data-a="exDel" data-e="${ei}">${icon('trash', 18)}</button></div>
    <div class="sm prev">${last ? `Letztes Mal (${formatDate(last.date)}): ${last.sets.map(s => `${fmt(s.kg, 1)}×${s.reps}`).join(', ')}` : 'Noch keine vorherige Leistung.'}</div>
    <div class="setrow head"><span>Satz</span><span>kg</span><span>Wdh.</span><span></span><span></span></div>
    ${e.sets.map((s, si) => `<div class="setrow ${s.done ? 'done' : ''}"><span class="sn">${si + 1}</span>
      <input data-c="setField" data-e="${ei}" data-s="${si}" data-f="kg" type="text" inputmode="decimal" value="${s.kg ?? ''}" aria-label="Gewicht Satz ${si + 1}" placeholder="kg">
      <input data-c="setField" data-e="${ei}" data-s="${si}" data-f="reps" type="text" inputmode="numeric" value="${s.reps ?? ''}" aria-label="Wiederholungen Satz ${si + 1}" placeholder="Wdh.">
      <button class="chk ${s.done ? 'on' : ''}" data-a="setDone" data-e="${ei}" data-s="${si}" aria-label="Satz ${s.done ? 'zurücksetzen' : 'abhaken'}" aria-pressed="${s.done}">${icon('check', 18)}</button>
      <button class="icbtn" data-a="setDel" data-e="${ei}" data-s="${si}" aria-label="Satz löschen">${icon('x', 18)}</button></div>`).join('')}
    <button class="btn secondary full mt" data-a="setAdd" data-e="${ei}">${icon('plus', 18)} Satz hinzufügen</button></div>`; }).join('')}
  <button class="btn secondary full" data-a="wkAddEx">${icon('plus', 18)} Übung hinzufügen</button>
  <div class="fld mt"><label for="wkNote">Trainingsnotiz</label><textarea id="wkNote" rows="3" data-c="wkNote" placeholder="Wie lief es? Besonderheiten…">${esc(aw.note)}</textarea></div>
  <button class="btn full" data-a="wkFinish">Training beenden & speichern</button><button class="btn danger full mt" data-a="wkDiscard">Training verwerfen</button>`;
}
export function tick(c) {
  const aw = c.data.activeWorkout; if (!aw || c.ui.tab !== 'training') return;
  const w = document.querySelector('[data-timer="work"]'); if (w) w.textContent = clock(elapsedSec(aw));
  if (c.ui.rest) { const left = (c.ui.rest.endsAt - Date.now()) / 1000;
    if (left <= 0) { c.ui.rest = null; c.toast('Pause vorbei – nächster Satz!'); try { navigator.vibrate?.(300); } catch { /* optional */ } c.render(); }
    else { const r = document.querySelector('[data-timer="rest"]'); if (r) r.textContent = clock(left); } }
}

function pickSheet(c) {
  const p = c.ui.pick, list = allExercises(c.data).filter(e => !p.muscle || e.muscle === p.muscle);
  return `<div class="shead"><h2>Übung wählen</h2><button class="icbtn" aria-label="Schließen" data-a="closeSheet">${icon('x')}</button></div>
  <div class="fld"><select data-c="pickMuscle" aria-label="Muskelgruppe">${options([['', 'Alle Muskelgruppen'], ...MUSCLES.map(m => [m, t('muscles.' + m)])], p.muscle)}</select></div>
  <input class="search" placeholder="Übung suchen…" data-i="filter" data-target="exlist" aria-label="Suchen"><div id="exlist" class="pick">${list.map(e => `<button class="li btnrow" data-a="pickEx" data-id="${esc(e.id)}"><div class="grow"><b>${esc(e.name)}</b><div class="sm muted">${t('muscles.' + e.muscle)} · ${esc(e.equipment || '–')}</div></div>${icon('plus', 16)}</button>`).join('')}</div>`;
}
const openPick = (c, mode, extra = {}) => { c.ui.pick = { mode, muscle: '', ...extra }; c.sheet(() => pickSheet(c)); };
const plan = c => c.data.plans.find(p => p.id === c.ui.planEdit);

export const actions = {
  trSub: (c, el) => { c.ui.trSub = el.dataset.v; c.ui.planEdit = null; c.render(); },
  startDay: (c, el) => { const p = c.data.plans.find(x => x.id === el.dataset.plan), d = p?.days.find(x => x.id === el.dataset.day); if (d) begin(c, d.exercises, d.name, p.id); },
  startFree: c => begin(c, [], 'Freies Training', null),
  wkPause: c => { const a = c.data.activeWorkout; a.accMs += Date.now() - a.runningSince; a.runningSince = null; c.save(); },
  wkResume: c => { c.data.activeWorkout.runningSince = Date.now(); c.save(); },
  restStart: (c, el) => { c.ui.rest = { endsAt: Date.now() + Number(el.dataset.s) * 1000 }; c.render(); },
  restStop: c => { c.ui.rest = null; c.render(); },
  setField: (c, el) => {
    const s = c.data.activeWorkout.entries[+el.dataset.e].sets[+el.dataset.s], n = parseNum(el.value);
    if (el.dataset.f === 'kg') s.kg = Number.isFinite(n) && n >= 0 && n <= 1000 ? n : null; else s.reps = Number.isFinite(n) && n >= 1 && n <= 1000 ? Math.round(n) : null;
    if (s.done && (s.kg === null || !s.reps)) { s.done = false; const row = el.closest('.setrow'); row?.classList.remove('done'); row?.querySelector('.chk')?.classList.remove('on'); }
    c.save(false); // bewusst ohne Neuaufbau, damit ein folgender Tipp auf ✓ nicht verloren geht
  },
  setDone: (c, el) => {
    const s = c.data.activeWorkout.entries[+el.dataset.e].sets[+el.dataset.s];
    if (!s.done && (s.kg === null || !s.reps)) return c.toast('Bitte Gewicht (0 für Körpergewicht) und Wiederholungen eintragen.');
    s.done = !s.done; if (s.done) c.ui.rest = { endsAt: Date.now() + c.data.settings.restSec * 1000 };
    c.save();
  },
  setAdd: (c, el) => { const e = c.data.activeWorkout.entries[+el.dataset.e], l = e.sets[e.sets.length - 1]; e.sets.push({ kg: l?.kg ?? null, reps: l?.reps ?? null, done: false }); c.save(); },
  setDel: (c, el) => { c.data.activeWorkout.entries[+el.dataset.e].sets.splice(+el.dataset.s, 1); c.save(); },
  exDel: (c, el) => c.confirm('Übung aus diesem Training entfernen?', () => { c.data.activeWorkout.entries.splice(+el.dataset.e, 1); c.save(); }),
  wkAddEx: c => openPick(c, 'workout'),
  wkNote: (c, el) => { c.data.activeWorkout.note = el.value.slice(0, 2000); c.save(false); },
  wkDiscard: c => c.confirm('Dieses Training wirklich verwerfen? Alle Eingaben gehen verloren.', () => { c.data.activeWorkout = null; c.ui.rest = null; c.save(); }, { danger: true, label: 'Verwerfen' }),
  wkFinish: c => {
    const aw = c.data.activeWorkout;
    const entries = aw.entries.map(e => ({ exerciseId: e.exerciseId, name: e.name, muscle: e.muscle, sets: e.sets.filter(s => s.done && s.kg !== null && s.reps >= 1).map(s => ({ kg: s.kg, reps: s.reps })) })).filter(e => e.sets.length);
    if (!entries.length) return c.toast('Hake mindestens einen Satz ab (✓), oder verwirf das Training.');
    const open = aw.entries.reduce((a, e) => a + e.sets.filter(s => !s.done).length, 0);
    c.confirm(`Training speichern?${open ? ` ${open} nicht abgehakte(r) Satz/Sätze werden nicht gespeichert.` : ''}`, () => {
      const dur = Math.round(elapsedSec(aw)), done = { id: aw.editingId || aw.id, date: aw.date, startedAt: aw.startedAt, durationSec: dur, dayName: aw.dayName, planId: aw.planId, note: aw.note, entries };
      const i = c.data.workouts.findIndex(w => w.id === done.id);
      if (i >= 0) c.data.workouts[i] = done; else c.data.workouts.push(done);
      c.data.activeWorkout = null; c.ui.rest = null; c.ui.trSub = 'history'; c.save(); c.toast('Training gespeichert');
    }, { label: 'Speichern' });
  },
  histOpen: (c, el) => { const w = c.data.workouts.find(x => x.id === el.dataset.id); if (!w) return;
    c.sheet(() => `<div class="shead"><h2>${esc(w.dayName || 'Training')}</h2><button class="icbtn" aria-label="Schließen" data-a="closeSheet">${icon('x')}</button></div>
    <div class="sm muted">${formatDate(w.date, 'long')} · ${w.durationSec ? Math.round(w.durationSec / 60) + ' Min.' : 'Dauer unbekannt'} · ${countSets(w)} Sätze · ${countReps(w)} Wdh. · ${fmt(workoutVolume(w))} kg Volumen</div>
    ${w.entries.map(e => `<div class="li col"><b>${esc(e.name)}</b><div class="sm">${e.sets.map(s => `${fmt(s.kg, 1)} kg × ${s.reps}${e1RM(s.kg, s.reps) ? ` <span class="muted">(~1RM ${fmt(e1RM(s.kg, s.reps), 1)})</span>` : ''}`).join('<br>')}</div></div>`).join('')}
    ${w.note ? `<div class="note">${esc(w.note)}</div>` : ''}<div class="btnrow2 mt"><button class="btn secondary" data-a="wkEdit" data-id="${esc(w.id)}">Bearbeiten</button><button class="btn danger" data-a="histDel" data-id="${esc(w.id)}">Löschen</button></div>`); },
  histDel: (c, el) => c.confirm('Dieses Training endgültig löschen?', () => { c.data.workouts = c.data.workouts.filter(w => w.id !== el.dataset.id); c.closeSheet(); c.save(); }, { danger: true, label: 'Löschen' }),
  wkEdit: (c, el) => {
    if (c.data.activeWorkout) return c.toast('Beende zuerst das laufende Training.');
    const w = clone(c.data.workouts.find(x => x.id === el.dataset.id)), m = exMap(c);
    c.data.activeWorkout = { ...w, id: uid(), editingId: w.id, accMs: w.durationSec * 1000, runningSince: null, entries: w.entries.map(e => ({ ...e, target: m[e.exerciseId] ? `${m[e.exerciseId].sets} × ${m[e.exerciseId].reps[0]}–${m[e.exerciseId].reps[1]}` : '', sets: e.sets.map(s => ({ ...s, done: true })) })) };
    c.closeSheet(); c.save();
  },
  pickMuscle: (c, el) => { c.ui.pick.muscle = el.value; c.refreshSheet(); },
  pickEx: (c, el) => {
    const ex = exMap(c)[el.dataset.id], p = c.ui.pick; if (!ex) return;
    if (p.mode === 'workout') c.data.activeWorkout.entries.push(newEntry(c, ex)); else plan(c).days[p.day].exercises.push(ex.id);
    c.closeSheet(); c.save();
  },
  libMuscle: (c, el) => { c.ui.libMuscle = el.value; c.render(); },
  exInfo: (c, el) => { const e = exMap(c)[el.dataset.id]; if (!e) return;
    c.sheet(() => `<div class="shead"><h2>${esc(e.name)}</h2><button class="icbtn" aria-label="Schließen" data-a="closeSheet">${icon('x')}</button></div>
    <div class="sm muted">${t('muscles.' + e.muscle)} · ${esc(e.type)} · ${esc(e.equipment || '–')}</div><p>${esc(e.desc || 'Keine Beschreibung.')}</p><div class="card inner">Standard: ${e.sets} Sätze × ${e.reps[0]}–${e.reps[1]} Wiederholungen</div>
    ${e.media && /^https:\/\//.test(e.media) ? `<a class="btn secondary full" href="${esc(e.media)}" target="_blank" rel="noopener noreferrer">Video / Bild ansehen</a>` : ''}
    ${e.builtin ? '' : `<button class="btn danger full mt" data-a="exDelCustom" data-id="${esc(e.id)}">Übung löschen</button>`}`); },
  exNew: c => c.sheet(() => `<div class="shead"><h2>Eigene Übung</h2><button class="icbtn" aria-label="Schließen" data-a="closeSheet">${icon('x')}</button></div>
    ${field('xnName', 'Name', '', 'maxlength="80"')}<div class="two"><div class="fld"><label for="xnMuscle">Muskelgruppe</label><select id="xnMuscle">${options(MUSCLES.map(m => [m, t('muscles.' + m)]), 'brust')}</select></div>
    <div class="fld"><label for="xnType">Trainingsart</label><select id="xnType">${options([['Grundübung', 'Grundübung'], ['Isolation', 'Isolation'], ['Cardio', 'Cardio / Sonstiges']], 'Isolation')}</select></div>
    ${field('xnEquip', 'Gerät', '', 'maxlength="60"')}${numField('xnSets', 'Standard-Sätze', '3')}${numField('xnMin', 'Wdh. von', '8')}${numField('xnMax', 'Wdh. bis', '12')}</div>
    <div class="fld"><label for="xnDesc">Beschreibung</label><textarea id="xnDesc" rows="3" maxlength="500"></textarea></div>${field('xnMedia', 'Link zu Video/Bild (optional, https://…)', '', 'type="url" inputmode="url"')}
    <button class="btn full" data-a="exSave">Übung speichern</button>`),
  exSave: c => {
    const name = val('xnName').trim(), sets = parseNum(val('xnSets')), min = parseNum(val('xnMin')), max = parseNum(val('xnMax')), media = val('xnMedia').trim();
    if (!name) return c.toast('Bitte einen Namen eingeben.');
    if (!(sets >= 1 && sets <= 20 && min >= 1 && max >= min && max <= 200)) return c.toast('Bitte gültige Sätze und Wiederholungsbereiche eintragen.');
    if (media && !/^https:\/\//.test(media)) return c.toast('Der Link muss mit https:// beginnen.');
    c.data.exercises.push({ id: uid(), name, muscle: val('xnMuscle'), type: val('xnType'), equipment: val('xnEquip').trim(), desc: val('xnDesc').trim(), sets: Math.round(sets), reps: [Math.round(min), Math.round(max)], media: media || null, builtin: false });
    c.closeSheet(); c.save(); c.toast('Übung gespeichert');
  },
  exDelCustom: (c, el) => c.confirm('Eigene Übung löschen? Alte Trainings bleiben erhalten.', () => { c.data.exercises = c.data.exercises.filter(e => e.id !== el.dataset.id); c.closeSheet(); c.save(); }, { danger: true, label: 'Löschen' }),
  planNew: c => { const p = { id: uid(), name: 'Neuer Plan', days: [{ id: uid(), name: 'Tag 1', exercises: [] }] }; c.data.plans.push(p); if (!c.data.activePlanId) c.data.activePlanId = p.id; c.ui.planEdit = p.id; c.save(); },
  planOpen: (c, el) => { c.ui.planEdit = el.dataset.id; c.render(); },
  planBack: c => { c.ui.planEdit = null; c.render(); },
  planActive: (c, el) => { c.data.activePlanId = el.dataset.id; c.save(); },
  planDup: (c, el) => { const p = clone(c.data.plans.find(x => x.id === el.dataset.id)); p.id = uid(); p.name += ' (Kopie)'; p.days.forEach(d => { d.id = uid(); }); c.data.plans.push(p); c.save(); c.toast('Plan dupliziert'); },
  planDel: (c, el) => c.confirm('Diesen Trainingsplan löschen? Gespeicherte Trainings bleiben erhalten.', () => { c.data.plans = c.data.plans.filter(p => p.id !== el.dataset.id); if (c.data.activePlanId === el.dataset.id) c.data.activePlanId = c.data.plans[0]?.id ?? null; c.save(); }, { danger: true, label: 'Löschen' }),
  planName: (c, el) => { plan(c).name = el.value.trim().slice(0, 80) || 'Plan'; c.save(false); },
  dayName: (c, el) => { plan(c).days[+el.dataset.day].name = el.value.trim().slice(0, 80) || 'Tag'; c.save(false); },
  dayAdd: c => { const p = plan(c); p.days.push({ id: uid(), name: `Tag ${p.days.length + 1}`, exercises: [] }); c.save(); },
  dayDel: (c, el) => c.confirm('Diesen Trainingstag löschen?', () => { plan(c).days.splice(+el.dataset.day, 1); c.save(); }, { danger: true, label: 'Löschen' }),
  dayExAdd: (c, el) => openPick(c, 'day', { day: +el.dataset.day }),
  dayExDel: (c, el) => { plan(c).days[+el.dataset.day].exercises.splice(+el.dataset.i, 1); c.save(); },
  dayExMove: (c, el) => { const l = plan(c).days[+el.dataset.day].exercises, i = +el.dataset.i, j = i + Number(el.dataset.dir); if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; c.save(); },
};

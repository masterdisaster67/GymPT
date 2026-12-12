import { esc, fmt, icon, numField, field, val, parseNum, options } from './util.js';
import { t } from '../i18n.js';
import { exportJSON, exportFileName, parseImport, backupBeforeReplace, saveState, KEY } from '../storage.js';
import { sanitize } from '../migrate.js';
import { kcalFromMacros } from '../nutrition.js';
import { formatDate } from '../dates.js';

export const APP_VERSION = '3.0.0';
export function view(c) {
  const s = c.data.settings, tg = s.targets, lb = c.data.meta.lastBackupAt;
  return `<div class="eyebrow">Einstellungen</div><h1>Profil</h1>
  <div class="card"><h3>Persönliche Angaben</h3>${field('pName', 'Name (optional)', s.name, 'maxlength="60"')}<div class="two">${numField('pAge', 'Alter', s.age)}${numField('pHeight', 'Größe (cm)', s.heightCm)}
    <div class="fld"><label for="pSex">Geschlecht</label><select id="pSex">${options([['m', 'Männlich'], ['w', 'Weiblich'], ['d', 'Divers']], s.sex)}</select></div>
    <div class="fld"><label for="pAct">Alltagsaktivität</label><select id="pAct">${options(Object.keys({ low: 1, medium: 1, high: 1 }).map(k => [k, t('activity.' + k)]), s.activity)}</select></div>
    <div class="fld"><label for="pLevel">Trainingserfahrung</label><select id="pLevel">${options(['', 'beginner', 'advanced', 'expert'].map(k => [k, t('level.' + k)]), s.level)}</select></div>
    <div class="fld"><label for="pGoal">Trainingsziel</label><select id="pGoal">${options(Object.keys({ fitness: 1, muscle: 1, fatloss: 1, strength: 1 }).map(k => [k, t('goals.' + k)]), s.goal)}</select></div>
    ${numField('pDays', 'Trainingstage pro Woche', s.daysPerWeek)}${numField('pRest', 'Standard-Satzpause (Sek.)', s.restSec)}</div><div class="sm muted">Gewichtseinheit: kg. Das Gewicht trägst du unter „Fortschritt“ ein.</div></div>
  <div class="card"><h3>Tagesziele</h3><div class="note">Das sind Schätzwerte, keine medizinische oder ernährungswissenschaftliche Empfehlung. Passe sie an deine Entwicklung an und frage bei Bedarf eine Fachperson.</div>
    <div class="two mt">${numField('tKcal', 'Kalorien (kcal)', tg.kcal)}${numField('tP', 'Protein (g)', tg.p)}${numField('tC', 'Kohlenhydrate (g)', tg.c)}${numField('tF', 'Fett (g)', tg.f)}${numField('tFib', 'Ballaststoffe (g)', tg.fiber)}</div>
    <div class="sm muted">Aus den Makros ergeben sich ${fmt(kcalFromMacros(tg))} kcal.</div><button class="btn secondary full mt" data-a="prKcalFromMacros">Kalorien aus Makros berechnen</button>
    <button class="btn full mt" data-a="prSave">Speichern</button></div>
  <div class="card"><h3>Datensicherung</h3><div class="sm muted">Deine Daten liegen nur auf diesem Gerät. ${lb ? 'Letzte Sicherung: ' + formatDate(lb.slice(0, 10), 'long') + '.' : 'Es wurde noch keine Sicherung exportiert.'}</div>
    <button class="btn full mt" data-a="prExport">${icon('down', 18)} Sicherung exportieren (JSON)</button>
    <label class="btn secondary full mt filebtn">Sicherung importieren<input type="file" accept="application/json,.json" data-c="prImport" hidden></label>
    <div class="sm muted mt">Beim Import wird der aktuelle Stand vorher automatisch zusätzlich gesichert und du musst bestätigen.</div></div>
  <div class="card"><h3>App</h3><div class="li"><span class="grow">Version</span><b>${APP_VERSION}</b></div><button class="btn secondary full mt" data-a="prUpdate">Nach Updates suchen</button>
    <button class="btn danger full mt" data-a="prReset">Alle Daten löschen</button></div>
  <div class="sm muted">GymPT ersetzt keine ärztliche oder ernährungsberatende Beratung. Nährwerte und Rechenwerte sind Schätzungen.</div>`;
}
const read = id => parseNum(val(id));
export const actions = {
  prSave: c => {
    const v = { age: read('pAge'), h: read('pHeight'), d: read('pDays'), r: read('pRest'), kcal: read('tKcal'), p: read('tP'), c: read('tC'), f: read('tF'), fi: read('tFib') };
    if (!(v.age >= 10 && v.age <= 100 && v.h >= 100 && v.h <= 250 && v.d >= 1 && v.d <= 7 && v.r >= 10 && v.r <= 900)) return c.toast('Bitte Alter (10–100), Größe (100–250), Trainingstage (1–7) und Pause (10–900 s) prüfen.');
    if (![v.kcal, v.p, v.c, v.f, v.fi].every(x => x >= 0 && x <= 20000)) return c.toast('Ziele müssen Zahlen zwischen 0 und 20.000 sein.');
    Object.assign(c.data.settings, { name: val('pName').trim().slice(0, 60), age: v.age, heightCm: v.h, sex: val('pSex'), activity: val('pAct'), level: val('pLevel'), goal: val('pGoal'), daysPerWeek: Math.round(v.d), restSec: Math.round(v.r), targets: { kcal: v.kcal, p: v.p, c: v.c, f: v.f, fiber: v.fi } });
    c.save(); c.toast('Gespeichert');
  },
  prKcalFromMacros: c => { const k = kcalFromMacros({ p: read('tP') || 0, c: read('tC') || 0, f: read('tF') || 0 }); document.getElementById('tKcal').value = Math.round(k); },
  prExport: async c => {
    const text = exportJSON(c.data), name = exportFileName(), file = new File([text], name, { type: 'application/json' });
    try {
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: 'GymPT-Sicherung' });
      else { const url = URL.createObjectURL(file), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000); }
      c.data.meta.lastBackupAt = new Date().toISOString(); c.save(); c.toast('Sicherung erstellt');
    } catch (e) { if (e?.name !== 'AbortError') c.toast('Export fehlgeschlagen.'); }
  },
  prImport: async (c, el) => {
    const f = el.files?.[0]; if (!f) return;
    const res = parseImport(await f.text()); el.value = '';
    if (!res.ok) return c.toast(res.error);
    const s = res.summary;
    c.confirm(`Sicherung gefunden: ${s.workouts} Trainings, ${s.mealDays} Ernährungstage, ${s.body} Körpermessungen, ${s.plans} Pläne${s.legacy ? ' (alte Version, wird umgewandelt)' : ''}. Der aktuelle Stand auf diesem Gerät wird ERSETZT (vorher automatisch separat gesichert). Fortfahren?`, () => {
      backupBeforeReplace(c.ls); c.data = res.data; c.save(); c.toast('Import abgeschlossen');
    }, { danger: true, label: 'Ersetzen' });
  },
  prUpdate: async c => { try { const r = await navigator.serviceWorker?.getRegistration(); if (!r) return c.toast('Offline-Modus ist hier nicht aktiv.'); await r.update(); c.toast('Prüfung abgeschlossen. Falls ein Update bereitsteht, erscheint ein Hinweis.'); } catch { c.toast('Update-Prüfung nicht möglich (offline?).'); } },
  prReset: c => c.confirm('Wirklich ALLE Daten auf diesem Gerät löschen? Exportiere vorher eine Sicherung. Ein automatisches Backup bleibt bis zur nächsten Speicherung erhalten.', () => { backupBeforeReplace(c.ls); c.data = sanitize(null); c.save(); c.toast('Alle Daten gelöscht'); }, { danger: true, label: 'Alles löschen' }),
};

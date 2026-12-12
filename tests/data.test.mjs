import test from 'node:test';
import assert from 'node:assert/strict';
import { defaults, sanitize, migrate, migrateLegacy, SCHEMA_VERSION } from '../js/migrate.js';
import { loadState, saveState, parseImport, exportJSON, memoryStorage, KEY, BACKUP_KEY, LEGACY_KEY } from '../js/storage.js';

const legacy = {
  sets: [
    { split: 'Oberkörper', exercise: 'Bankdrücken', kg: 60, reps: 8, date: '1.12.2026' },
    { split: 'Oberkörper', exercise: 'Bankdrücken', kg: 62.5, reps: 6, date: '01.12.2026' },
    { split: 'Oberkörper', exercise: 'Latzug', kg: 50, reps: 10, date: '1.12.2026' },
    { split: 'Unterkörper', exercise: 'Kniebeugen', kg: 80, reps: 5, date: '3.12.2026' },
    { split: 'Unterkörper', exercise: 'Kniebeugen', kg: -5, reps: 5, date: '3.12.2026' },
    { split: 'x', exercise: 'Kaputt', kg: 'abc', reps: 5, date: 'kein datum' },
  ],
  weight: 77, weights: [{ kg: 77, date: '1.12.2026' }, { kg: 76.4, date: '1.12.2026' }, { kg: 76, date: '8.12.2026' }],
  foodByDay: { '1.12.2026': { p: 100, c: 200, f: 50, fiber: 20 }, '2.12.2026': { p: 0, c: 0, f: 0, fiber: 0 } },
  recipes: [{ name: 'Protein-Skyr-Bowl', date: '1.12.2026' }],
};
test('Migration der alten Version', () => {
  const d = migrate(legacy);
  assert.equal(d.schemaVersion, SCHEMA_VERSION); assert.equal(d.meta.migratedFrom, 'gympt-v2');
  assert.equal(d.workouts.length, 2); // Ungültige Sätze verworfen, gleicher Tag+Split = 1 Training
  const ok = d.workouts.find(w => w.date === '2026-12-01'); assert.equal(ok.entries.length, 2);
  assert.equal(ok.entries.find(e => e.exerciseId === 'bankdruecken').sets.length, 2);
  assert.equal(d.workouts.find(w => w.date === '2026-12-03').entries[0].sets.length, 1);
  assert.deepEqual(d.body.map(b => [b.date, b.kg]), [['2026-12-01', 76.4], ['2026-12-08', 76]]);
  assert.equal(d.meals['2026-12-01'][0].kcal, 100 * 4 + 200 * 4 + 50 * 9); assert.ok(d.meals['2026-12-01'][0].estimated); assert.equal(d.meals['2026-12-02'], undefined);
});
test('sanitize verwirft Müll und behält Gültiges', () => {
  assert.deepEqual(sanitize(null).workouts, []); assert.equal(sanitize('x').schemaVersion, 3);
  const d = sanitize({ schemaVersion: 3, settings: { age: 'abc', targets: { kcal: -5, p: 130 } }, workouts: [{ id: 'x', date: 'kaputt', entries: [] }, { id: 'y', date: '2026-12-01', entries: [{ exerciseId: 'a', name: 'A', sets: [{ kg: 50, reps: 5 }, { kg: 'x', reps: 5 }, { kg: 10, reps: 0 }] }] }],
    meals: { '2026-12-01': [{ name: '<b>x</b>', kcal: 100, p: -3 }], 'kein-datum': [{}] }, body: [{ date: '2026-12-01' }, { date: '2026-12-02', kg: 77 }], plans: [] });
  assert.equal(d.settings.age, 22); assert.equal(d.settings.targets.kcal, 0); assert.equal(d.settings.targets.p, 130);
  assert.equal(d.workouts.length, 1); assert.equal(d.workouts[0].entries[0].sets.length, 1);
  assert.equal(Object.keys(d.meals).length, 1); assert.equal(d.meals['2026-12-01'][0].p, 0); assert.equal(d.body.length, 1); assert.equal(d.plans.length, 0);
});
test('Speichern/Laden Rundlauf und Backup', () => {
  const ls = memoryStorage(); const d = defaults(); d.settings.name = 'Max';
  assert.ok(saveState(ls, d).ok); const l = loadState(ls); assert.equal(l.status.source, 'v3'); assert.equal(l.data.settings.name, 'Max');
  d.settings.name = 'Tom'; saveState(ls, d); assert.equal(JSON.parse(ls.getItem(BACKUP_KEY)).settings.name, 'Max');
});
test('Beschädigte Daten werden NICHT stillschweigend überschrieben', () => {
  const ls = memoryStorage(); const d = defaults(); d.settings.name = 'Max'; saveState(ls, d); d.settings.name = 'Tom'; saveState(ls, d);
  ls.setItem(KEY, '{kaputt');
  const l = loadState(ls); assert.equal(l.status.source, 'backup'); assert.ok(l.status.warning); assert.equal(l.data.settings.name, 'Max');
  assert.ok(ls.getItem(`${KEY}-corrupt-x`) === null && true);
  ls.setItem(KEY, 'nope'); ls.removeItem(BACKUP_KEY);
  const l2 = loadState(ls); assert.equal(l2.status.source, 'fresh'); assert.ok(l2.status.warning);
});
test('Alte Version wird übernommen, Original bleibt', () => {
  const ls = memoryStorage(); ls.setItem(LEGACY_KEY, JSON.stringify(legacy));
  const l = loadState(ls); assert.equal(l.status.source, 'migrated'); assert.ok(l.needsSave); assert.equal(l.data.workouts.length, 2);
  assert.equal(ls.getItem(LEGACY_KEY), JSON.stringify(legacy));
  ls.setItem(LEGACY_KEY, '{kaputt'); ls.removeItem(KEY); assert.ok(loadState(ls).status.warning);
});
test('Speicherfehler wird gemeldet statt verschluckt', () => {
  const ls = { getItem: () => null, setItem: () => { throw new Error('QuotaExceeded'); } };
  assert.equal(saveState(ls, defaults()).ok, false);
});
test('Export -> Import Rundlauf und Importprüfung', () => {
  const d = migrate(legacy), txt = exportJSON(d), r = parseImport(txt);
  assert.ok(r.ok); assert.equal(r.summary.workouts, 2); assert.deepEqual(r.data.body.map(b => b.kg), d.body.map(b => b.kg));
  const old = parseImport(JSON.stringify(legacy)); assert.ok(old.ok); assert.ok(old.summary.legacy);
  assert.equal(parseImport('keinjson').ok, false); assert.equal(parseImport('{"foo":1}').ok, false); assert.equal(parseImport('[1,2]').ok, false);
  assert.equal(parseImport(JSON.stringify({ schemaVersion: 99 })).ok, false); assert.equal(parseImport('').ok, false);
  const evil = parseImport(JSON.stringify({ schemaVersion: 3, workouts: [{ id: '1', date: '2026-12-01', dayName: '<img src=x onerror=alert(1)>', entries: [{ exerciseId: 'a', name: 'A', sets: [{ kg: 1, reps: 1 }] }] }] }));
  assert.ok(evil.ok); assert.equal(typeof evil.data.workouts[0].dayName, 'string'); // wird in der UI immer per esc() ausgegeben
});

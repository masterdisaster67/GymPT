import test from 'node:test';
import assert from 'node:assert/strict';
import { isISODate, parseLegacyDate, addDays, weekStart, diffDays, toISODate } from '../js/dates.js';
import { scaleFood, sumNutrients, recipePerPortion, entryFromFood, entryFromRecipe, entryManual, macroSplit, remaining, kcalFromMacros } from '../js/nutrition.js';
import { FOODS, RECIPES, EXERCISES, byId, DEFAULT_PLAN, LEGACY_EXERCISE_IDS } from '../js/data.js';
import { e1RM, exerciseRecords, exerciseHistory, weeklyStats, muscleSets, workoutVolume } from '../js/workout.js';
import { computeInsights } from '../js/insights.js';
import { lineChart, barChart } from '../js/charts.js';

test('Datum: ISO-Prüfung, Altformat, Tagesrechnung', () => {
  assert.ok(isISODate('2026-12-12')); assert.ok(!isISODate('2026-02-30')); assert.ok(!isISODate('12.12.2026'));
  assert.equal(parseLegacyDate('1.12.2026'), '2026-12-01'); assert.equal(parseLegacyDate('01.12.2026'), '2026-12-01'); assert.equal(parseLegacyDate('31.2.2026'), null);
  assert.equal(addDays('2026-12-31', 1), '2027-01-01'); assert.equal(addDays('2028-03-01', -1), '2028-02-29');
  assert.equal(weekStart('2026-12-12'), '2026-12-07'); assert.equal(weekStart('2026-12-07'), '2026-12-07'); assert.equal(diffDays('2026-12-01', '2026-12-12'), 11);
  assert.equal(toISODate(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
});
test('Mengenumrechnung: 100 g = 20 g Protein -> 150 g = 30 g', () => {
  const f = { per: 100, kcal: 150, p: 20, c: 10, f: 5, fiber: 2 };
  const s = scaleFood(f, 150); assert.equal(s.p, 30); assert.equal(s.kcal, 225); assert.equal(s.fiber, 3);
  assert.equal(scaleFood(f, 0).p, 0);
});
test('Lebensmitteldaten: Kalorien passen grob zu den Makros', () => {
  for (const f of FOODS) {
    const k = kcalFromMacros(f), tol = Math.max(10, k * 0.12);
    assert.ok(Math.abs(f.kcal - k) <= tol, `${f.name}: ${f.kcal} vs ${k}`);
    assert.ok(f.estimated, `${f.name} muss als Schätzwert markiert sein`);
  }
  assert.equal(new Set(FOODS.map(f => f.id)).size, FOODS.length);
});
test('Rezepte: Werte entstehen aus den Zutaten', () => {
  const fm = byId(FOODS);
  for (const r of RECIPES) {
    const manual = sumNutrients(r.ingredients.map(i => scaleFood(fm[i.foodId], i.grams)));
    const { per, missing } = recipePerPortion(r, fm);
    assert.deepEqual(missing, []); assert.ok(Math.abs(per.kcal - manual.kcal / r.portions) < 1e-9);
    assert.ok(per.kcal > 100 && per.kcal < 1200, r.title);
  }
  const r2 = { ...RECIPES[0], portions: 2 }; assert.ok(Math.abs(recipePerPortion(r2, fm).per.p * 2 - recipePerPortion(RECIPES[0], fm).per.p) < 1e-9);
  const skyr = recipePerPortion(RECIPES[0], fm).per; assert.ok(Math.abs(skyr.p - (33 + 6.75 + 0.8 + 0.03)) < 0.01);
});
test('Tagebuch-Einträge', () => {
  const fm = byId(FOODS), e = entryFromFood(fm.haehnchen, 200, 'lunch');
  assert.equal(e.p, 62); assert.equal(e.kcal, 330); assert.ok(e.estimated);
  const r = entryFromRecipe(RECIPES[1], 2, 'dinner', fm); assert.equal(r.kind, 'recipe');
  const m = entryManual('X', { p: 10, c: 10, f: 10, fiber: 0, kcal: NaN }, 'snack'); assert.equal(m.kcal, 170); assert.ok(m.estimated);
  const m2 = entryManual('Y', { p: 10, c: 0, f: 0, fiber: 0, kcal: 500 }, 'snack'); assert.equal(m2.kcal, 500); assert.ok(!m2.estimated);
  assert.equal(remaining({ kcal: 2300, p: 125, c: 0, f: 0, fiber: 0 }, { kcal: 300, p: 25, c: 0, f: 0, fiber: 0 }).kcal, 2000);
  assert.equal(macroSplit({ p: 0, c: 0, f: 0 }), null); const sp = macroSplit({ p: 25, c: 25, f: 10 }); assert.ok(Math.abs(sp.p + sp.c + sp.f - 100) < 1e-9);
  assert.equal(kcalFromMacros({ p: 125, c: 305, f: 65 }), 2305);
});
test('Übungen & Plan konsistent', () => {
  const ids = new Set(EXERCISES.map(e => e.id)); assert.equal(ids.size, EXERCISES.length);
  for (const d of DEFAULT_PLAN.days) for (const id of d.exercises) assert.ok(ids.has(id), id);
  for (const id of Object.values(LEGACY_EXERCISE_IDS)) assert.ok(ids.has(id), id);
  for (const m of ['brust', 'ruecken', 'schultern', 'bizeps', 'trizeps', 'bauch', 'quadrizeps', 'beinbeuger', 'gesaess', 'waden', 'unterarme']) assert.ok(EXERCISES.some(e => e.muscle === m), m);
});
const W = (id, date, ex, sets, name = 'Bankdrücken', muscle = 'brust') => ({ id, date, startedAt: date + 'T10:00:00Z', durationSec: 3000, dayName: 'OK', planId: null, note: '', entries: [{ exerciseId: ex, name, muscle, sets }] });
test('1RM und Rekorde (gemessen vs. geschätzt)', () => {
  assert.equal(e1RM(100, 1), 100); assert.equal(e1RM(100, 10), 133.3); assert.equal(e1RM(100, 13), 0); assert.equal(e1RM(0, 5), 0); assert.equal(e1RM(50, 0), 0);
  const w = [W('a', '2026-12-01', 'b', [{ kg: 80, reps: 5 }, { kg: 70, reps: 12 }]), W('b', '2026-12-08', 'b', [{ kg: 80, reps: 6 }, { kg: 60, reps: 20 }])];
  const r = exerciseRecords(w, 'b');
  assert.deepEqual([r.maxWeight.kg, r.maxWeight.reps, r.maxWeight.date], [80, 6, '2026-12-08']);
  assert.equal(r.bestSetVolume.volume, 1200); assert.equal(r.bestE1rm.value, 98); assert.equal(r.bestE1rm.kg, 70); // 70*(1+12/30) – höher als 80 kg × 6 (=96): geschätzt != gemessen
  assert.equal(exerciseHistory(w, 'b').length, 2); assert.equal(workoutVolume(w[0]), 400 + 840);
});
test('Wochenstatistik und Muskelgruppen', () => {
  const w = [W('a', '2026-12-08', 'b', [{ kg: 50, reps: 10 }]), W('b', '2026-12-10', 'b', [{ kg: 50, reps: 10 }, { kg: 50, reps: 10 }]), W('c', '2026-11-30', 'b', [{ kg: 10, reps: 10 }])];
  const rows = weeklyStats(w, '2026-12-12', 3); assert.equal(rows.length, 3);
  assert.deepEqual([rows[2].weekStart, rows[2].sessions, rows[2].sets, rows[2].volume], ['2026-12-07', 2, 3, 1500]); assert.equal(rows[1].volume, 100);
  assert.equal(muscleSets(w, '2026-12-01', '2026-12-12').brust, 3);
});
test('Hinweise basieren auf Daten (leer = keine)', () => {
  const d = { settings: { targets: { kcal: 2300, p: 125, c: 305, f: 65, fiber: 32 } }, workouts: [], meals: {} };
  assert.deepEqual(computeInsights(d, '2026-12-12', 20), []);
  d.meals['2026-12-12'] = [{ kcal: 500, p: 30, c: 50, f: 10, fiber: 3 }];
  assert.match(computeInsights(d, '2026-12-12', 20)[0].text, /95 g Protein/);
  assert.deepEqual(computeInsights(d, '2026-12-12', 10), []);
  d.workouts = [W('a', '2026-11-01', 'b', [{ kg: 50, reps: 10 }])];
  assert.ok(computeInsights(d, '2026-12-12', 10).some(i => i.id === 'pause'));
});
test('Diagramme: leer = nichts, mit Daten = SVG', () => {
  assert.equal(lineChart([], {}), ''); assert.equal(barChart([{ label: 'a', value: 0 }], {}), '');
  assert.match(lineChart([{ label: 'a', value: 77 }, { label: 'b', value: 76.5 }], { unit: 'kg' }), /<svg[\s\S]*<path/);
  assert.match(lineChart([{ label: 'a', value: 77 }], {}), /<circle/); assert.match(barChart([{ label: 'a', value: 5 }], { target: 8 }), /<rect/);
});

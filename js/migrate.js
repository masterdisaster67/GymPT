// Datenmodell (Schema 3), Validierung/Bereinigung und Migration älterer Versionen.
import { uid } from './id.js';
import { isISODate, parseLegacyDate } from './dates.js';
import { DEFAULT_PLAN, LEGACY_EXERCISE_IDS, MUSCLES, MEALS } from './data.js';
import { kcalFromMacros, round1 } from './nutrition.js';

export const SCHEMA_VERSION = 3;
const clone = o => JSON.parse(JSON.stringify(o));
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const arr = v => (Array.isArray(v) ? v : []);
const num = (v, min, max, def) => {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
};
const str = (v, max = 200, def = '') => (typeof v === 'string' ? v.slice(0, max) : def);
// Strikt: Werte außerhalb des Bereichs gelten als ungültig (statt auf die Grenze „geklemmt“ zu werden).
const strict = (v, min, max) => { const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v; return typeof n === 'number' && Number.isFinite(n) && n >= min && n <= max ? n : null; };
const optNum = (v, max) => (v === null || v === undefined || v === '' ? null : num(v, 0, max, null));

export const defaultSettings = () => ({
  name: '', age: 22, sex: 'm', heightCm: 184, activity: 'low', level: '', goal: 'fitness', daysPerWeek: 3,
  split: 'Oberkörper / Unterkörper', unit: 'kg', restSec: 90,
  targets: { kcal: 2300, p: 125, c: 305, f: 65, fiber: 32 },
});
export function defaults() {
  return {
    schemaVersion: SCHEMA_VERSION, settings: defaultSettings(), exercises: [], foods: [], recipes: [],
    plans: [clone(DEFAULT_PLAN)], activePlanId: DEFAULT_PLAN.id, workouts: [], meals: {}, body: [], activeWorkout: null,
    meta: { createdAt: new Date().toISOString(), lastBackupAt: null, migratedFrom: null },
  };
}

function cleanWorkout(w, active = false) {
  if (!isObj(w) || !isISODate(w.date)) return null;
  const entries = arr(w.entries).filter(isObj).map(e => ({
    exerciseId: str(e.exerciseId, 80), name: str(e.name, 80), muscle: MUSCLES.includes(e.muscle) ? e.muscle : null,
    ...(active ? { target: str(e.target, 40) } : {}),
    sets: arr(e.sets).filter(isObj).map(s => active
      ? { kg: optNum(s.kg, 1000), reps: s.reps == null || s.reps === '' ? null : Math.round(num(s.reps, 0, 1000, 0)) || null, done: !!s.done }
      : { kg: strict(s.kg, 0, 1000), reps: Math.round(strict(s.reps, 1, 1000) ?? 0) }).filter(s => active || (s.kg !== null && s.reps >= 1)),
  })).filter(e => e.exerciseId && e.name && (active || e.sets.length));
  return {
    id: str(w.id, 40) || uid(), date: w.date, startedAt: str(w.startedAt, 40) || `${w.date}T12:00:00.000Z`,
    durationSec: Math.round(num(w.durationSec, 0, 86400, 0)), dayName: str(w.dayName, 80), planId: typeof w.planId === 'string' ? w.planId : null,
    note: str(w.note, 2000), entries,
    ...(active ? { accMs: num(w.accMs, 0, 864e5, 0), runningSince: num(w.runningSince, 0, 1e15, null), editingId: typeof w.editingId === 'string' ? w.editingId : null } : {}),
  };
}

// Macht aus beliebigen (auch fehlerhaften) Daten ein gültiges Schema-3-Objekt. Ungültige Teile werden verworfen.
export function sanitize(raw) {
  const d = defaults();
  if (!isObj(raw)) return d;
  const s = isObj(raw.settings) ? raw.settings : {}, ds = d.settings, t = isObj(s.targets) ? s.targets : {};
  d.settings = {
    name: str(s.name, 60), age: num(s.age, 10, 100, ds.age), sex: ['m', 'w', 'd'].includes(s.sex) ? s.sex : ds.sex,
    heightCm: num(s.heightCm, 100, 250, ds.heightCm), activity: ['low', 'medium', 'high'].includes(s.activity) ? s.activity : ds.activity,
    level: ['', 'beginner', 'advanced', 'expert'].includes(s.level) ? s.level : '', goal: str(s.goal, 30, ds.goal),
    daysPerWeek: Math.round(num(s.daysPerWeek, 1, 7, ds.daysPerWeek)), split: str(s.split, 60, ds.split), unit: 'kg',
    restSec: Math.round(num(s.restSec, 10, 900, ds.restSec)),
    targets: Object.fromEntries(Object.keys(ds.targets).map(k => [k, num(t[k], 0, 20000, ds.targets[k])])),
  };
  d.exercises = arr(raw.exercises).filter(isObj).map(e => ({
    id: str(e.id, 80) || uid(), name: str(e.name, 80).trim(), muscle: MUSCLES.includes(e.muscle) ? e.muscle : 'brust',
    type: str(e.type, 30, 'Isolation'), equipment: str(e.equipment, 60), desc: str(e.desc, 500), sets: Math.round(num(e.sets, 1, 20, 3)),
    reps: Array.isArray(e.reps) ? [Math.round(num(e.reps[0], 1, 200, 8)), Math.round(num(e.reps[1], 1, 200, 12))] : [8, 12],
    media: typeof e.media === 'string' ? e.media.slice(0, 300) : null, builtin: false,
  })).filter(e => e.name);
  d.foods = arr(raw.foods).filter(isObj).map(f => ({
    id: str(f.id, 80) || uid(), name: str(f.name, 80).trim(), per: 100, portion: num(f.portion, 1, 5000, 100),
    kcal: num(f.kcal, 0, 1000, 0), p: num(f.p, 0, 100, 0), c: num(f.c, 0, 100, 0), f: num(f.f, 0, 100, 0), fiber: num(f.fiber, 0, 100, 0),
    estimated: !!f.estimated, builtin: false,
  })).filter(f => f.name);
  d.recipes = arr(raw.recipes).filter(isObj).map(r => ({
    id: str(r.id, 80) || uid(), title: str(r.title, 80).trim(), category: MEALS.includes(r.category) ? r.category : 'lunch',
    portions: num(r.portions, 1, 50, 1), image: null, builtin: false,
    ingredients: arr(r.ingredients).filter(isObj).map(i => ({ foodId: str(i.foodId, 80), grams: num(i.grams, 0, 10000, 0) })).filter(i => i.foodId && i.grams > 0),
    steps: arr(r.steps).filter(x => typeof x === 'string').map(x => x.slice(0, 500)),
  })).filter(r => r.title);
  const plans = arr(raw.plans).filter(isObj).map(p => ({
    id: str(p.id, 80) || uid(), name: str(p.name, 80, 'Plan') || 'Plan',
    days: arr(p.days).filter(isObj).map(day => ({ id: str(day.id, 80) || uid(), name: str(day.name, 80, 'Tag') || 'Tag',
      exercises: arr(day.exercises).filter(x => typeof x === 'string').slice(0, 40) })),
  }));
  d.plans = plans.length ? plans : (Array.isArray(raw.plans) ? [] : d.plans);
  d.activePlanId = d.plans.some(p => p.id === raw.activePlanId) ? raw.activePlanId : (d.plans[0]?.id ?? null);
  d.workouts = arr(raw.workouts).map(w => cleanWorkout(w)).filter(w => w && w.entries.length);
  for (const [date, list] of Object.entries(isObj(raw.meals) ? raw.meals : {})) {
    if (!isISODate(date)) continue;
    const entries = arr(list).filter(isObj).map(e => ({
      id: str(e.id, 40) || uid(), meal: MEALS.includes(e.meal) ? e.meal : 'snack', kind: ['food', 'recipe', 'manual'].includes(e.kind) ? e.kind : 'manual',
      name: str(e.name, 100, 'Eintrag'), refId: typeof e.refId === 'string' ? e.refId : null, qty: num(e.qty, 0, 100000, null),
      kcal: num(e.kcal, 0, 100000, 0), p: num(e.p, 0, 10000, 0), c: num(e.c, 0, 10000, 0), f: num(e.f, 0, 10000, 0), fiber: num(e.fiber, 0, 10000, 0),
      estimated: !!e.estimated,
    }));
    if (entries.length) d.meals[date] = entries;
  }
  const bodyKeys = ['kg', 'fat', 'chest', 'waist', 'hip', 'arm', 'thigh', 'calf'];
  d.body = arr(raw.body).filter(b => isObj(b) && isISODate(b.date)).map(b => ({
    id: str(b.id, 40) || uid(), date: b.date, ...Object.fromEntries(bodyKeys.map(k => [k, optNum(b[k], k === 'fat' ? 80 : 500)])),
  })).filter(b => bodyKeys.some(k => b[k] !== null));
  d.activeWorkout = isObj(raw.activeWorkout) ? cleanWorkout(raw.activeWorkout, true) : null;
  const m = isObj(raw.meta) ? raw.meta : {};
  d.meta = { createdAt: str(m.createdAt, 40) || d.meta.createdAt, lastBackupAt: str(m.lastBackupAt, 40) || null, migratedFrom: str(m.migratedFrom, 20) || null };
  return d;
}

// Altes Format (Schlüssel "gympt-v2"): { sets:[{split,exercise,kg,reps,date}], weights:[{kg,date}], foodByDay:{datum:{p,c,f,fiber}} }
export function migrateLegacy(p) {
  const d = defaults(); d.meta.migratedFrom = 'gympt-v2';
  const groups = new Map();
  for (const s of arr(p.sets)) {
    if (!isObj(s)) continue;
    const date = parseLegacyDate(s.date), kg = strict(s.kg, 0, 1000), reps = Math.round(strict(s.reps, 1, 1000) ?? 0);
    if (!date || kg === null || reps < 1) continue;
    const split = str(s.split, 40, 'Training') || 'Training', name = str(s.exercise, 80);
    if (!name) continue;
    const key = `${date}|${split}`;
    let w = groups.get(key);
    if (!w) { w = { id: uid(), date, startedAt: `${date}T12:00:00.000Z`, durationSec: 0, dayName: split, planId: null, note: 'Aus der alten GymPT-Version übernommen (Dauer unbekannt).', entries: [] }; groups.set(key, w); }
    const id = LEGACY_EXERCISE_IDS[name] || 'legacy-' + name.toLowerCase().replace(/[^a-z0-9äöüß]+/g, '-');
    let e = w.entries.find(x => x.exerciseId === id);
    if (!e) { e = { exerciseId: id, name, muscle: null, sets: [] }; w.entries.push(e); }
    e.sets.push({ kg, reps });
  }
  d.workouts = [...groups.values()];
  const fb = isObj(p.foodByDay) ? p.foodByDay : {};
  for (const [key, v] of Object.entries(fb)) {
    const date = parseLegacyDate(key) || (isISODate(key) ? key : null);
    if (!date || !isObj(v)) continue;
    const x = { p: num(v.p, 0, 10000, 0), c: num(v.c, 0, 10000, 0), f: num(v.f, 0, 10000, 0), fiber: num(v.fiber, 0, 10000, 0) };
    if (!(x.p || x.c || x.f || x.fiber)) continue;
    d.meals[date] = [{ id: uid(), meal: 'snack', kind: 'manual', name: 'Übernommene Tageswerte (alte Version)', refId: null, qty: null, ...x, kcal: round1(kcalFromMacros(x)), estimated: true }];
  }
  const byDay = new Map();
  for (const wgt of arr(p.weights)) {
    const date = isObj(wgt) ? parseLegacyDate(wgt.date) : null, kg = isObj(wgt) ? strict(wgt.kg, 20, 500) : null;
    if (date && kg !== null) byDay.set(date, kg);
  }
  d.body = [...byDay].map(([date, kg]) => ({ id: uid(), date, kg }));
  return sanitize(d);
}
export function migrate(raw) {
  if (!isObj(raw)) return raw;
  if (raw.schemaVersion >= 3) return raw;
  if ('sets' in raw || 'weights' in raw || 'foodByDay' in raw || 'weight' in raw) return migrateLegacy(raw);
  return raw;
}
export const looksLikeGymPT = raw => isObj(raw) && (raw.schemaVersion >= 3 || 'sets' in raw || 'weights' in raw || 'foodByDay' in raw);

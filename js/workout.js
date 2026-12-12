import { addDays, weekStart } from './dates.js';
export const round1 = n => Math.round(n * 10) / 10;

// Geschätztes 1RM nach Epley: kg * (1 + Wdh/30). Nur bis 12 Wdh. sinnvoll, darüber 0 (= nicht schätzbar).
export function e1RM(kg, reps) {
  if (!(kg > 0) || !(reps >= 1)) return 0;
  if (reps === 1) return kg;
  if (reps > 12) return 0;
  return round1(kg * (1 + reps / 30));
}
export const setVolume = s => (s.kg || 0) * (s.reps || 0);
export const workoutVolume = w => w.entries.reduce((a, e) => a + e.sets.reduce((b, s) => b + setVolume(s), 0), 0);
export const countSets = w => w.entries.reduce((a, e) => a + e.sets.length, 0);
export const countReps = w => w.entries.reduce((a, e) => a + e.sets.reduce((b, s) => b + s.reps, 0), 0);
export const byDate = list => [...list].sort((a, b) => (a.startedAt || a.date).localeCompare(b.startedAt || b.date));

// Chronologischer Verlauf einer Übung: je Training Top-Satz, bestes e1RM, Volumen
export function exerciseHistory(workouts, exId) {
  const out = [];
  for (const w of byDate(workouts)) {
    const sets = w.entries.filter(e => e.exerciseId === exId).flatMap(e => e.sets);
    if (!sets.length) continue;
    const top = sets.reduce((m, s) => (s.kg > m.kg || (s.kg === m.kg && s.reps > m.reps) ? s : m));
    out.push({ date: w.date, workoutId: w.id, sets, top, e1rm: Math.max(0, ...sets.map(s => e1RM(s.kg, s.reps))), volume: sets.reduce((a, s) => a + setVolume(s), 0) });
  }
  return out;
}
// TATSÄCHLICHE Rekorde (gemessen) und GESCHÄTZTE Werte (e1RM) werden getrennt geführt.
export function exerciseRecords(workouts, exId) {
  let maxWeight = null, bestSetVolume = null, bestE1rm = null;
  for (const h of exerciseHistory(workouts, exId)) {
    for (const s of h.sets) {
      if (!maxWeight || s.kg > maxWeight.kg || (s.kg === maxWeight.kg && s.reps > maxWeight.reps)) maxWeight = { kg: s.kg, reps: s.reps, date: h.date };
      const v = setVolume(s);
      if (!bestSetVolume || v > bestSetVolume.volume) bestSetVolume = { volume: v, kg: s.kg, reps: s.reps, date: h.date };
      const e = e1RM(s.kg, s.reps);
      if (e > 0 && (!bestE1rm || e > bestE1rm.value)) bestE1rm = { value: e, kg: s.kg, reps: s.reps, date: h.date };
    }
  }
  return { maxWeight, bestSetVolume, bestE1rm };
}
export function lastPerformance(workouts, exId, excludeId = null) {
  const h = exerciseHistory(workouts.filter(w => w.id !== excludeId), exId);
  return h.length ? h[h.length - 1] : null;
}
// Wochenstatistik (Wochen beginnen Montags) der letzten `weeks` Wochen bis inkl. Woche von `todayIso`
export function weeklyStats(workouts, todayIso, weeks = 8) {
  const start = addDays(weekStart(todayIso), -(weeks - 1) * 7);
  const rows = Array.from({ length: weeks }, (_, i) => ({ weekStart: addDays(start, i * 7), volume: 0, sets: 0, sessions: 0 }));
  for (const w of workouts) {
    const ws = weekStart(w.date);
    const r = rows.find(x => x.weekStart === ws);
    if (!r) continue;
    r.volume += workoutVolume(w); r.sets += countSets(w); r.sessions += 1;
  }
  return rows;
}
// Anzahl Sätze je Muskelgruppe im Zeitraum [fromIso, toIso]
export function muscleSets(workouts, fromIso, toIso) {
  const out = {};
  for (const w of workouts) {
    if (w.date < fromIso || w.date > toIso) continue;
    for (const e of w.entries) if (e.muscle) out[e.muscle] = (out[e.muscle] || 0) + e.sets.length;
  }
  return out;
}
export function avgSessionsPerWeek(workouts, todayIso, weeks = 4) {
  const rows = weeklyStats(workouts, todayIso, weeks);
  return rows.reduce((a, r) => a + r.sessions, 0) / weeks;
}

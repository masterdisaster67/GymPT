// Regelbasierte Hinweise – ausschließlich aus gespeicherten Nutzerdaten berechnet (keine Zufallstexte, keine externe KI).
import { addDays, weekStart } from './dates.js';
import { dayTotals } from './nutrition.js';
import { weeklyStats, exerciseHistory, byDate } from './workout.js';

export function computeInsights(data, today, hour = 12) {
  const out = []; const w = data.workouts; const tg = data.settings.targets;
  if (w.length) {
    const last = byDate(w)[w.length - 1].date;
    const gap = Math.round((Date.parse(today) - Date.parse(last)) / 86400000);
    if (gap >= 7) out.push({ id: 'pause', tone: 'info', text: `Dein letztes Training liegt ${gap} Tage zurück. Starte mit etwas weniger Gewicht wieder ein.` });
    const rows = weeklyStats(w, today, 3); // [vorvorige, vorige, aktuelle Woche]
    const prev = rows[1].volume, prev2 = rows[0].volume;
    if (prev2 > 0 && prev / prev2 > 1.3) out.push({ id: 'volup', tone: 'warn', text: `Dein Trainingsvolumen ist letzte Woche um ${Math.round((prev / prev2 - 1) * 100)} % gestiegen. Achte auf Erholung und Schlaf.` });
    if (prev2 > 0 && prev / prev2 < 0.6) out.push({ id: 'voldown', tone: 'info', text: `Dein Trainingsvolumen ist letzte Woche um ${Math.round((1 - prev / prev2) * 100)} % gesunken.` });
    // Stagnation: ≥ 4 Trainings, beste e1RM der letzten 2 nicht über der bisherigen Bestmarke
    const ids = [...new Set(w.flatMap(x => x.entries.map(e => e.exerciseId)))];
    for (const id of ids) {
      const h = exerciseHistory(w, id);
      if (h.length < 4) continue;
      const older = Math.max(...h.slice(0, -2).map(x => x.e1rm)); const recent = Math.max(...h.slice(-2).map(x => x.e1rm));
      if (older > 0 && recent <= older) {
        const name = w.flatMap(x => x.entries).find(e => e.exerciseId === id)?.name || id;
        out.push({ id: 'stag-' + id, tone: 'info', text: `Bei „${name}“ gab es in den letzten 2 Einheiten keine Steigerung des geschätzten 1RM. Mehr Wiederholungen oder +1–2 kg könnten helfen.` });
        break;
      }
    }
  }
  const t = dayTotals(data.meals[today]);
  if ((data.meals[today] || []).length && hour >= 17 && tg.p > 0 && t.p < tg.p * 0.6)
    out.push({ id: 'protein', tone: 'info', text: `Heute fehlen noch ca. ${Math.round(tg.p - t.p)} g Protein bis zu deinem Ziel.` });
  const days = Object.keys(data.meals).filter(d => d < today && d >= addDays(today, -7) && data.meals[d].length);
  if (days.length >= 3 && tg.fiber > 0) {
    const avg = days.reduce((a, d) => a + dayTotals(data.meals[d]).fiber, 0) / days.length;
    if (avg < tg.fiber * 0.7) out.push({ id: 'fiber', tone: 'info', text: `Im Schnitt hast du zuletzt ${Math.round(avg)} g Ballaststoffe gegessen (Ziel ${tg.fiber} g). Hülsenfrüchte, Haferflocken und Gemüse helfen.` });
  }
  return out.slice(0, 3);
}

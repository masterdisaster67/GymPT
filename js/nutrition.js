import { uid } from './id.js';
export const NUTRIENTS = ['kcal', 'p', 'c', 'f', 'fiber'];
export const round1 = n => Math.round(n * 10) / 10;
export const emptyNutrients = () => ({ kcal: 0, p: 0, c: 0, f: 0, fiber: 0 });

// Rechnet die Werte eines Lebensmittels (Angaben pro `per` g) auf eine Menge in Gramm um.
export function scaleFood(food, grams) {
  const k = grams / (food.per || 100);
  const out = {};
  NUTRIENTS.forEach(n => { out[n] = (Number(food[n]) || 0) * k; });
  return out;
}
export function sumNutrients(list) {
  const t = emptyNutrients();
  for (const x of list) NUTRIENTS.forEach(n => { t[n] += Number(x[n]) || 0; });
  return t;
}
// Atwater-Faktoren: 4 kcal/g Protein und Kohlenhydrate, 9 kcal/g Fett
export const kcalFromMacros = n => n.p * 4 + n.c * 4 + n.f * 9;

export function recipeTotals(recipe, foodsById) {
  const parts = []; const missing = []; let estimated = false;
  for (const ing of recipe.ingredients || []) {
    const f = foodsById[ing.foodId];
    if (!f) { missing.push(ing.foodId); continue; }
    if (f.estimated) estimated = true;
    parts.push(scaleFood(f, ing.grams));
  }
  return { totals: sumNutrients(parts), missing, estimated };
}
export function recipePerPortion(recipe, foodsById) {
  const { totals, missing, estimated } = recipeTotals(recipe, foodsById);
  const n = Math.max(1, Number(recipe.portions) || 1);
  const per = {}; NUTRIENTS.forEach(k => { per[k] = totals[k] / n; });
  return { per, missing, estimated };
}

const rounded = n => { const o = {}; NUTRIENTS.forEach(k => { o[k] = round1(n[k]); }); return o; };
export function entryFromFood(food, grams, meal) {
  return { id: uid(), meal, kind: 'food', name: food.name, refId: food.id, qty: grams, ...rounded(scaleFood(food, grams)), estimated: !!food.estimated };
}
export function entryFromRecipe(recipe, portions, meal, foodsById) {
  const { per, estimated } = recipePerPortion(recipe, foodsById);
  const s = {}; NUTRIENTS.forEach(k => { s[k] = per[k] * portions; });
  return { id: uid(), meal, kind: 'recipe', name: recipe.title, refId: recipe.id, qty: portions, ...rounded(s), estimated };
}
export function entryManual(name, values, meal) {
  const v = { p: values.p || 0, c: values.c || 0, f: values.f || 0, fiber: values.fiber || 0 };
  const hasKcal = Number.isFinite(values.kcal) && values.kcal >= 0;
  return { id: uid(), meal, kind: 'manual', name: name || 'Eigener Eintrag', refId: null, qty: null,
    ...rounded({ ...v, kcal: hasKcal ? values.kcal : kcalFromMacros(v) }), estimated: !hasKcal };
}
export const dayTotals = entries => sumNutrients(entries || []);

// Anteil der Kalorien aus Protein/Kohlenhydraten/Fett (in %, aus den Makros berechnet)
export function macroSplit(t) {
  const kp = t.p * 4, kc = t.c * 4, kf = t.f * 9, sum = kp + kc + kf;
  if (sum <= 0) return null;
  return { p: kp / sum * 100, c: kc / sum * 100, f: kf / sum * 100 };
}
export function remaining(targets, totals) {
  const o = {}; NUTRIENTS.forEach(k => { o[k] = (targets[k] || 0) - (totals[k] || 0); });
  return o;
}

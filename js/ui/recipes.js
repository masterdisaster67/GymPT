import { esc, fmt, empty, icon, numField, field, val, parseNum, seg, options, mealOfDay, tilde } from './util.js';
import { t } from '../i18n.js';
import { allFoods, allRecipes, byId } from '../data.js';
import { recipePerPortion, recipeTotals } from '../nutrition.js';
import { recipeLogForm } from './nutrition.js';
import { uid } from '../id.js';

const g1 = n => fmt(n, 1);
export function view(c) {
  const fm = byId(allFoods(c.data)), cat = c.ui.rcCat || 'all';
  const list = allRecipes(c.data).filter(r => cat === 'all' || r.category === cat);
  return `<div class="eyebrow">Rezeptbibliothek</div><h1>Rezepte</h1>
  ${seg([['all', 'Alle'], ...['breakfast', 'lunch', 'dinner', 'snack'].map(m => [m, t('meals.' + m)])], cat, 'rcCat')}
  <button class="btn full" data-a="rcNew">${icon('plus', 18)} Eigenes Rezept erstellen</button>
  <div class="stack mt">${list.length ? list.map(r => { const { per, estimated, missing } = recipePerPortion(r, fm);
    return `<button class="card rcard" data-a="rcOpen" data-id="${esc(r.id)}"><div class="ph" aria-hidden="true">${icon('recipes', 26)}</div><div class="grow"><b>${esc(r.title)}</b>
    <div class="sm muted">${t('meals.' + r.category)} · ${fmt(r.portions)} Portion(en)</div><div class="sm">${tilde(estimated)}${fmt(per.kcal)} kcal · P ${g1(per.p)} · KH ${g1(per.c)} · F ${g1(per.f)} · Bst ${g1(per.fiber)} <span class="muted">pro Portion</span></div>${missing.length ? '<div class="sm warnt">Einige Zutaten fehlen in der Lebensmittelliste.</div>' : ''}</div></button>`; }).join('') : empty('Keine Rezepte in dieser Kategorie.')}</div>
  <div class="sm muted mt">Nährwerte werden aus den Zutaten berechnet. „~“ = auf Richtwerten beruhend. Bei den Beispielrezepten sind fehlende Mengen als Annahme ergänzt.</div>`;
}
function detail(c, id) {
  const r = allRecipes(c.data).find(x => x.id === id), fm = byId(allFoods(c.data)), { per } = recipePerPortion(r, fm), { estimated } = recipeTotals(r, fm);
  return `<div class="shead"><h2>${esc(r.title)}</h2><button class="icbtn" aria-label="Schließen" data-a="closeSheet">${icon('x')}</button></div>
  <div class="ph big" aria-hidden="true">${icon('recipes', 40)}</div>
  <div class="card inner"><b>${tilde(estimated)}${fmt(per.kcal)} kcal</b> pro Portion<div class="sm">P ${g1(per.p)} g · KH ${g1(per.c)} g · F ${g1(per.f)} g · Ballaststoffe ${g1(per.fiber)} g</div></div>
  <h3>Zutaten (${fmt(r.portions)} Portion(en))</h3>${r.ingredients.map(i => `<div class="li"><span class="grow">${esc(fm[i.foodId]?.name || 'Unbekanntes Lebensmittel')}</span><b>${fmt(i.grams, 1)} g</b></div>`).join('')}
  <h3 class="mt">Zubereitung</h3><ol class="steps">${r.steps.map(s => `<li>${esc(s)}</li>`).join('') || '<li class="muted">Keine Schritte hinterlegt.</li>'}</ol>
  <button class="btn full mt" data-a="rcLog" data-id="${esc(r.id)}">Zum Ernährungstagebuch hinzufügen</button>
  ${r.builtin ? '' : `<button class="btn danger full mt" data-a="rcDel" data-id="${esc(r.id)}">Rezept löschen</button>`}`;
}
function editor(c) {
  const d = c.ui.rcDraft, foods = allFoods(c.data);
  return `<div class="shead"><h2>Eigenes Rezept</h2><button class="icbtn" aria-label="Schließen" data-a="closeSheet">${icon('x')}</button></div>
  ${field('rdTitle', 'Titel', d.title, 'maxlength="80"')}<div class="two"><div class="fld"><label for="rdCat">Kategorie</label><select id="rdCat">${options(['breakfast', 'lunch', 'dinner', 'snack'].map(m => [m, t('meals.' + m)]), d.category)}</select></div>${numField('rdPortions', 'Portionen', d.portions)}</div>
  <h3>Zutaten</h3>${d.ingredients.map((i, n) => `<div class="ingrow"><select data-ing-food="${n}" aria-label="Lebensmittel">${options(foods.map(f => [f.id, f.name]), i.foodId)}</select><input data-ing-g="${n}" type="text" inputmode="decimal" value="${esc(i.grams)}" aria-label="Gramm" placeholder="g"><button class="icbtn" aria-label="Zutat entfernen" data-a="rcIngDel" data-n="${n}">${icon('trash', 18)}</button></div>`).join('')}
  <button class="btn secondary full" data-a="rcIngAdd">${icon('plus', 18)} Zutat</button>
  <div class="fld mt"><label for="rdSteps">Zubereitung (ein Schritt pro Zeile)</label><textarea id="rdSteps" rows="4">${esc(d.steps)}</textarea></div>
  <button class="btn full" data-a="rcSave">Rezept speichern</button>`;
}
function syncDraft(c) {
  const d = c.ui.rcDraft; if (!d || !document.getElementById('rdTitle')) return;
  d.title = val('rdTitle'); d.category = val('rdCat'); d.portions = val('rdPortions'); d.steps = val('rdSteps');
  document.querySelectorAll('[data-ing-food]').forEach(s => { d.ingredients[+s.dataset.ingFood].foodId = s.value; });
  document.querySelectorAll('[data-ing-g]').forEach(s => { d.ingredients[+s.dataset.ingG].grams = s.value; });
}
export const actions = {
  rcCat: (c, el) => { c.ui.rcCat = el.dataset.v; c.render(); },
  rcOpen: (c, el) => c.sheet(() => detail(c, el.dataset.id)),
  rcLog: (c, el) => { c.ui.add = null; const r = allRecipes(c.data).find(x => x.id === el.dataset.id); c.sheet(() => recipeLogForm(c, r, mealOfDay(), 1)); },
  rcNew: c => { c.ui.rcDraft = { title: '', category: 'lunch', portions: '1', ingredients: [{ foodId: 'haehnchen', grams: '' }], steps: '' }; c.sheet(() => editor(c)); },
  rcIngAdd: c => { syncDraft(c); c.ui.rcDraft.ingredients.push({ foodId: allFoods(c.data)[0].id, grams: '' }); c.refreshSheet(); },
  rcIngDel: (c, el) => { syncDraft(c); c.ui.rcDraft.ingredients.splice(+el.dataset.n, 1); c.refreshSheet(); },
  rcSave: c => {
    syncDraft(c); const d = c.ui.rcDraft, portions = parseNum(d.portions);
    const ingredients = d.ingredients.map(i => ({ foodId: i.foodId, grams: parseNum(i.grams) })).filter(i => i.grams > 0);
    if (!d.title.trim()) return c.toast('Bitte einen Titel eingeben.');
    if (!(portions >= 1 && portions <= 50)) return c.toast('Portionen: 1 bis 50.');
    if (!ingredients.length) return c.toast('Bitte mindestens eine Zutat mit Menge eintragen.');
    c.data.recipes.push({ id: uid(), title: d.title.trim(), category: d.category, portions, image: null, builtin: false, ingredients, steps: d.steps.split('\n').map(s => s.trim()).filter(Boolean) });
    c.closeSheet(); c.save(); c.toast('Rezept gespeichert');
  },
  rcDel: (c, el) => c.confirm('Dieses Rezept löschen? Bereits eingetragene Mahlzeiten bleiben erhalten.', () => { c.data.recipes = c.data.recipes.filter(r => r.id !== el.dataset.id); c.closeSheet(); c.save(); }),
};

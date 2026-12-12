import { esc, fmt, bar, empty, icon, numField, field, val, parseNum, mealOptions, mealOfDay, tilde, $ } from './util.js';
import { t } from '../i18n.js';
import { todayISO, addDays, formatDate } from '../dates.js';
import { dayTotals, scaleFood, entryFromFood, entryFromRecipe, entryManual, kcalFromMacros, remaining, round1, NUTRIENTS } from '../nutrition.js';
import { allFoods, allRecipes, byId } from '../data.js';
import { uid } from '../id.js';

const MEALS = ['breakfast', 'lunch', 'dinner', 'snack'];
const g1 = n => fmt(n, 1);

export function view(c) {
  const d = c.data, day = c.ui.day, entries = d.meals[day] || [], tg = d.settings.targets, tot = dayTotals(entries), rem = remaining(tg, tot);
  const isToday = day === todayISO();
  const rows = [['p', 'Protein'], ['c', 'Kohlenhydrate'], ['f', 'Fett'], ['fiber', 'Ballaststoffe']].map(([k, l]) => `
    <div class="mrow"><div class="row"><b>${l}</b><span>${g1(tot[k])} / ${fmt(tg[k])} g</span></div>${bar(tot[k], tg[k], k === 'p' ? 'alt' : '')}
    <div class="sm muted">${rem[k] > 0 ? 'noch ' + g1(rem[k]) + ' g' : rem[k] === 0 ? 'Ziel erreicht' : g1(-rem[k]) + ' g über dem Ziel'}</div></div>`).join('');
  return `<div class="eyebrow">Ernährungstagebuch</div>
  <div class="daynav"><button class="icbtn" aria-label="Vorheriger Tag" data-a="nuDay" data-v="-1">${icon('left')}</button>
    <div><h1>${isToday ? 'Heute' : formatDate(day)}</h1><div class="sm muted">${formatDate(day, 'long')}</div></div>
    <button class="icbtn" aria-label="Nächster Tag" data-a="nuDay" data-v="1">${icon('right')}</button></div>
  ${!isToday ? '<button class="btn secondary full" data-a="nuDay" data-v="0">Zurück zu heute</button>' : ''}
  <div class="card"><div class="row"><h3>Kalorien</h3><span class="sm muted">laut Protokoll</span></div>
    <div class="big">${fmt(tot.kcal)} <small>/ ${fmt(tg.kcal)} kcal</small></div>${bar(tot.kcal, tg.kcal)}
    <div class="sm muted mt">${rem.kcal >= 0 ? 'Verbleibend: ' + fmt(rem.kcal) + ' kcal' : fmt(-rem.kcal) + ' kcal über dem Ziel'}</div></div>
  <div class="card">${rows}</div>
  ${MEALS.map(m => { const list = entries.filter(e => e.meal === m); const s = dayTotals(list);
    return `<div class="card"><div class="row"><h3>${t('meals.' + m)}</h3><span class="sm muted">${fmt(s.kcal)} kcal</span></div>
    ${list.length ? list.map(e => `<div class="li"><div class="grow"><b>${esc(e.name)}</b><div class="sm muted">${e.kind === 'food' ? fmt(e.qty, 1) + ' g · ' : e.kind === 'recipe' ? fmt(e.qty, 2) + ' Portion(en) · ' : ''}${tilde(e.estimated)}${fmt(e.kcal)} kcal · P ${g1(e.p)} · KH ${g1(e.c)} · F ${g1(e.f)}</div></div>
      <button class="icbtn" aria-label="Bearbeiten" data-a="nuEdit" data-id="${e.id}">${icon('edit', 18)}</button><button class="icbtn" aria-label="Entfernen" data-a="nuDel" data-id="${e.id}">${icon('trash', 18)}</button></div>`).join('') : '<div class="sm muted">Noch nichts eingetragen.</div>'}
    <button class="btn secondary full mt" data-a="nuAdd" data-meal="${m}">${icon('plus', 18)} Hinzufügen</button></div>`; }).join('')}
  <div class="sm muted">„~“ kennzeichnet geschätzte Werte (Richtwerte aus der Lebensmittelliste oder aus Makros berechnete Kalorien). Alle Werte sind Orientierung, keine garantierten Angaben.</div>`;
}

function addSheet(c) {
  const a = c.ui.add, foods = allFoods(c.data), fm = byId(foods);
  const tabs = `<div class="seg">${[['food', 'Lebensmittel'], ['recipe', 'Rezept'], ['manual', 'Manuell']].map(([v, l]) => `<button class="${a.mode === v ? 'on' : ''}" data-a="nuMode" data-v="${v}">${l}</button>`).join('')}</div>`;
  let body = '';
  if (a.mode === 'food' && !a.foodId) {
    body = `<input class="search" placeholder="Lebensmittel suchen…" data-i="filter" data-target="foodlist" aria-label="Suchen"><div id="foodlist" class="pick">${foods.map(f => `<button class="li btnrow" data-a="nuPickFood" data-id="${esc(f.id)}"><div class="grow"><b>${esc(f.name)}</b><div class="sm muted">${tilde(f.estimated)}${fmt(f.kcal)} kcal · P ${g1(f.p)} pro 100 g</div></div>${icon('right', 16)}</button>`).join('')}</div>
    <button class="btn secondary full mt" data-a="nuNewFood">${icon('plus', 18)} Eigenes Lebensmittel anlegen</button>`;
  } else if (a.mode === 'food') {
    const f = fm[a.foodId], g = a.grams ?? f.portion ?? 100, s = scaleFood(f, g);
    body = `<button class="link" data-a="nuBackFood">${icon('left', 14)} Zurück</button><h3>${esc(f.name)}</h3><div class="sm muted">Pro 100 g: ${tilde(f.estimated)}${fmt(f.kcal)} kcal · P ${g1(f.p)} · KH ${g1(f.c)} · F ${g1(f.f)} · Bst ${g1(f.fiber)}</div>
    ${numField('nuGrams', 'Menge (g)', g, 'data-i="foodPreview" data-id="' + esc(f.id) + '"')}<div class="fld"><label for="nuMeal">Mahlzeit</label><select id="nuMeal">${mealOptions(a.meal)}</select></div>
    <div class="card inner" id="nuPrev">${preview(s)}</div><button class="btn full" data-a="nuSaveFood" data-id="${esc(f.id)}">Zum Tagebuch hinzufügen</button>`;
  } else if (a.mode === 'recipe') {
    const rs = allRecipes(c.data);
    body = a.recipeId ? '' : `<div class="pick">${rs.map(r => `<button class="li btnrow" data-a="nuPickRecipe" data-id="${esc(r.id)}"><div class="grow"><b>${esc(r.title)}</b><div class="sm muted">${t('meals.' + r.category)}</div></div>${icon('right', 16)}</button>`).join('')}</div>`;
    if (a.recipeId) { const r = rs.find(x => x.id === a.recipeId); body = recipeLogForm(c, r, a.meal, a.portions ?? 1); }
  } else {
    body = `${field('mName', 'Bezeichnung', '', 'maxlength="80" placeholder="z. B. Mittagessen auswärts"')}<div class="two">${numField('mKcal', 'Kalorien (optional)')}${numField('mP', 'Protein (g)')}${numField('mC', 'Kohlenhydrate (g)')}${numField('mF', 'Fett (g)')}${numField('mFib', 'Ballaststoffe (g)')}</div>
    <div class="fld"><label for="nuMeal">Mahlzeit</label><select id="nuMeal">${mealOptions(a.meal)}</select></div><div class="sm muted">Ohne Kalorienangabe werden sie aus den Makros berechnet (4/4/9 kcal pro g) und als Schätzung markiert.</div>
    <button class="btn full mt" data-a="nuSaveManual">Hinzufügen</button>`;
  }
  return `<div class="shead"><h2>Eintrag hinzufügen</h2><button class="icbtn" aria-label="Schließen" data-a="closeSheet">${icon('x')}</button></div>${tabs}${body}`;
}
export function recipeLogForm(c, r, meal, portions) {
  const fm = byId(allFoods(c.data)), s = entryFromRecipe(r, portions, meal, fm);
  return `<button class="link" data-a="${c.ui.add ? 'nuBackRecipe' : 'closeSheet'}">${icon('left', 14)} Zurück</button><h3>${esc(r.title)}</h3>
  ${numField('rcPortions', 'Portionen', portions, 'data-i="recipePreview" data-id="' + esc(r.id) + '"')}<div class="fld"><label for="nuMeal">Mahlzeit</label><select id="nuMeal">${mealOptions(meal)}</select></div>
  <div class="card inner" id="nuPrev">${preview(s)}</div><button class="btn full" data-a="nuSaveRecipe" data-id="${esc(r.id)}">Zum Tagebuch hinzufügen</button>`;
}
const preview = s => `<div class="row"><b>${tilde(s.estimated)}${fmt(s.kcal)} kcal</b><span class="sm">P ${g1(s.p)} · KH ${g1(s.c)} · F ${g1(s.f)} · Bst ${g1(s.fiber)}</span></div>`;

function readManual() { return { kcal: parseNum(val('mKcal')), p: parseNum(val('mP')) || 0, c: parseNum(val('mC')) || 0, f: parseNum(val('mF')) || 0, fiber: parseNum(val('mFib')) || 0 }; }
const valid = o => Object.values(o).every(v => Number.isNaN(v) || (v >= 0 && v < 100000));

export const actions = {
  nuDay: (c, el) => { const v = Number(el.dataset.v); c.ui.day = v === 0 ? todayISO() : addDays(c.ui.day, v); c.render(); },
  nuAdd: (c, el) => { c.ui.add = { mode: 'food', meal: el.dataset.meal || mealOfDay(), foodId: null, recipeId: null }; c.sheet(() => addSheet(c)); },
  nuMode: (c, el) => { c.ui.add.mode = el.dataset.v; c.ui.add.foodId = null; c.ui.add.recipeId = null; c.refreshSheet(); },
  nuPickFood: (c, el) => { c.ui.add.foodId = el.dataset.id; c.ui.add.grams = null; c.refreshSheet(); },
  nuBackFood: c => { c.ui.add.foodId = null; c.refreshSheet(); },
  nuPickRecipe: (c, el) => { c.ui.add.recipeId = el.dataset.id; c.ui.add.portions = 1; c.refreshSheet(); },
  nuBackRecipe: c => { c.ui.add.recipeId = null; c.refreshSheet(); },
  foodPreview: (c, el) => { const f = byId(allFoods(c.data))[el.dataset.id], g = parseNum(el.value); $('#nuPrev').innerHTML = Number.isFinite(g) && g >= 0 ? preview(scaleFood(f, g)) : '<span class="sm muted">Bitte eine Menge eingeben.</span>'; },
  recipePreview: (c, el) => { const r = allRecipes(c.data).find(x => x.id === el.dataset.id), p = parseNum(el.value); $('#nuPrev').innerHTML = Number.isFinite(p) && p > 0 ? preview(entryFromRecipe(r, p, 'snack', byId(allFoods(c.data)))) : '<span class="sm muted">Bitte Portionen eingeben.</span>'; },
  filter: (c, el) => { const q = el.value.toLowerCase(); document.getElementById(el.dataset.target).querySelectorAll('.li').forEach(x => { x.hidden = !x.textContent.toLowerCase().includes(q); }); },
  nuSaveFood: (c, el) => {
    const f = byId(allFoods(c.data))[el.dataset.id], g = parseNum(val('nuGrams'));
    if (!(g > 0 && g <= 10000)) return c.toast('Bitte eine Menge zwischen 0 und 10.000 g eingeben.');
    const e = entryFromFood(f, g, val('nuMeal')); (c.data.meals[c.ui.day] ||= []).push(e); c.closeSheet(); c.save(); c.toast('Hinzugefügt');
  },
  nuSaveRecipe: (c, el) => {
    const r = allRecipes(c.data).find(x => x.id === el.dataset.id), p = parseNum(val('rcPortions'));
    if (!(p > 0 && p <= 50)) return c.toast('Bitte Portionen zwischen 0 und 50 eingeben.');
    (c.data.meals[c.ui.add ? c.ui.day : todayISO()] ||= []).push(entryFromRecipe(r, p, val('nuMeal'), byId(allFoods(c.data)))); c.closeSheet(); c.save(); c.toast('Hinzugefügt');
  },
  nuSaveManual: c => {
    const v = readManual();
    if (!valid(v)) return c.toast('Bitte nur gültige Zahlen ab 0 eingeben.');
    if (!(v.kcal > 0 || v.p || v.c || v.f || v.fiber)) return c.toast('Bitte mindestens einen Wert eintragen.');
    (c.data.meals[c.ui.day] ||= []).push(entryManual(val('mName').trim(), v, val('nuMeal'))); c.closeSheet(); c.save(); c.toast('Hinzugefügt');
  },
  nuNewFood: c => c.sheet(() => `<div class="shead"><h2>Eigenes Lebensmittel</h2><button class="icbtn" data-a="closeSheet" aria-label="Schließen">${icon('x')}</button></div>
    ${field('fnName', 'Name', '', 'maxlength="80"')}<div class="sm muted">Nährwerte pro 100 g (siehe Verpackung):</div><div class="two">${numField('fnKcal', 'Kalorien (optional)')}${numField('fnP', 'Protein (g)')}${numField('fnC', 'Kohlenhydrate (g)')}${numField('fnF', 'Fett (g)')}${numField('fnFib', 'Ballaststoffe (g)')}${numField('fnPortion', 'Übliche Portion (g)', '100')}</div>
    <button class="btn full mt" data-a="nuSaveNewFood">Speichern</button>`),
  nuSaveNewFood: c => {
    const name = val('fnName').trim(), n = { p: parseNum(val('fnP')) || 0, c: parseNum(val('fnC')) || 0, f: parseNum(val('fnF')) || 0, fiber: parseNum(val('fnFib')) || 0 }, k = parseNum(val('fnKcal')), portion = parseNum(val('fnPortion')) || 100;
    if (!name) return c.toast('Bitte einen Namen eingeben.');
    if (![n.p, n.c, n.f, n.fiber].every(x => x >= 0 && x <= 100) || (Number.isFinite(k) && (k < 0 || k > 1000))) return c.toast('Werte pro 100 g müssen zwischen 0 und 100 g (Kalorien bis 1000) liegen.');
    const id = uid(); c.data.foods.push({ id, name, per: 100, portion, kcal: Number.isFinite(k) ? k : round1(kcalFromMacros(n)), ...n, estimated: !Number.isFinite(k), builtin: false });
    c.save(false); c.ui.add = { mode: 'food', meal: mealOfDay(), foodId: id, recipeId: null }; c.sheet(() => addSheet(c)); c.toast('Lebensmittel gespeichert');
  },
  nuDel: (c, el) => c.confirm('Diesen Eintrag entfernen?', () => { const l = c.data.meals[c.ui.day] || []; c.data.meals[c.ui.day] = l.filter(e => e.id !== el.dataset.id); if (!c.data.meals[c.ui.day].length) delete c.data.meals[c.ui.day]; c.save(); }),
  nuEdit: (c, el) => {
    const e = (c.data.meals[c.ui.day] || []).find(x => x.id === el.dataset.id); if (!e) return;
    const head = `<div class="shead"><h2>${esc(e.name)}</h2><button class="icbtn" data-a="closeSheet" aria-label="Schließen">${icon('x')}</button></div>`;
    const meal = `<div class="fld"><label for="nuMeal">Mahlzeit</label><select id="nuMeal">${mealOptions(e.meal)}</select></div>`;
    const resolvable = e.kind === 'food' ? allFoods(c.data).some(f => f.id === e.refId) : e.kind === 'recipe' ? allRecipes(c.data).some(r => r.id === e.refId) : false;
    c.sheet(() => head + (resolvable ? numField('edQty', e.kind === 'food' ? 'Menge (g)' : 'Portionen', e.qty) : `<div class="two">${numField('edKcal', 'Kalorien', e.kcal)}${numField('edP', 'Protein (g)', e.p)}${numField('edC', 'Kohlenhydrate (g)', e.c)}${numField('edF', 'Fett (g)', e.f)}${numField('edFib', 'Ballaststoffe (g)', e.fiber)}</div>`) + meal + `<button class="btn full mt" data-a="nuSaveEdit" data-id="${e.id}" data-res="${resolvable ? 1 : 0}">Speichern</button>`);
  },
  nuSaveEdit: (c, el) => {
    const list = c.data.meals[c.ui.day] || [], i = list.findIndex(x => x.id === el.dataset.id); if (i < 0) return; const e = list[i];
    if (el.dataset.res === '1') {
      const q = parseNum(val('edQty')); if (!(q > 0 && q <= 10000)) return c.toast('Bitte eine gültige Menge eingeben.');
      const n = e.kind === 'food' ? entryFromFood(allFoods(c.data).find(f => f.id === e.refId), q, val('nuMeal')) : entryFromRecipe(allRecipes(c.data).find(r => r.id === e.refId), q, val('nuMeal'), byId(allFoods(c.data)));
      list[i] = { ...n, id: e.id };
    } else {
      const v = { kcal: parseNum(val('edKcal')), p: parseNum(val('edP')) || 0, c: parseNum(val('edC')) || 0, f: parseNum(val('edF')) || 0, fiber: parseNum(val('edFib')) || 0 };
      if (!valid(v)) return c.toast('Bitte nur gültige Zahlen ab 0 eingeben.');
      list[i] = { ...entryManual(e.name, v, val('nuMeal')), id: e.id, kind: e.kind, refId: e.refId, qty: e.qty };
    }
    c.closeSheet(); c.save();
  },
};

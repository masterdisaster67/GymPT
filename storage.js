// Speicherung in localStorage mit Sicherheitsnetzen: Backup vor jedem Schreiben, Schutz vor beschädigten Daten,
// Übernahme der alten Version (gympt-v2), Import/Export. `ls` ist austauschbar (für Tests).
import { defaults, sanitize, migrate, looksLikeGymPT, SCHEMA_VERSION } from './migrate.js';
import { todayISO } from './dates.js';

export const KEY = 'gympt-v3', BACKUP_KEY = 'gympt-v3-backup', LEGACY_KEY = 'gympt-v2', PRE_IMPORT_KEY = 'gympt-pre-import';
const parse = s => { try { return JSON.parse(s); } catch { return undefined; } };

export function memoryStorage() {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); } };
}
export function getStorage() {
  try { const s = window.localStorage; s.setItem('gympt-test', '1'); s.removeItem('gympt-test'); return { ls: s, persistent: true }; }
  catch { return { ls: memoryStorage(), persistent: false }; }
}

export function loadState(ls) {
  let raw;
  try { raw = ls.getItem(KEY); } catch { return { data: defaults(), status: { source: 'fresh', warning: 'Der Browser-Speicher ist nicht lesbar. Änderungen gehen beim Schließen verloren.' } }; }
  if (raw) {
    const p = parse(raw);
    if (p && typeof p === 'object') return { data: sanitize(migrate(p)), status: { source: 'v3' } };
    try { ls.setItem(`${KEY}-corrupt-${Date.now()}`, raw); } catch { /* Rohdaten konnten nicht gesichert werden */ }
    const b = ls.getItem(BACKUP_KEY), bp = b ? parse(b) : undefined;
    if (bp && typeof bp === 'object') return { data: sanitize(migrate(bp)), status: { source: 'backup', warning: 'Deine Daten waren beschädigt. Es wurde die automatische Sicherung der vorletzten Speicherung geladen. Die beschädigten Rohdaten wurden zusätzlich aufbewahrt.' } };
    return { data: defaults(), status: { source: 'fresh', warning: 'Deine gespeicherten Daten waren beschädigt und konnten nicht gelesen werden. Die Rohdaten wurden aufbewahrt.' } };
  }
  const legacyRaw = ls.getItem(LEGACY_KEY);
  if (legacyRaw) {
    const lp = parse(legacyRaw);
    if (lp && typeof lp === 'object') {
      const data = sanitize(migrate(lp));
      return { data, status: { source: 'migrated', info: `Daten der alten GymPT-Version übernommen (${data.workouts.length} Trainings, ${data.body.length} Gewichtseinträge). Die Originaldaten bleiben unverändert erhalten.` }, needsSave: true };
    }
    return { data: defaults(), status: { source: 'fresh', warning: 'Die Daten der alten Version waren nicht lesbar und wurden nicht verändert.' } };
  }
  return { data: defaults(), status: { source: 'fresh' } };
}

export function saveState(ls, data) {
  try {
    const json = JSON.stringify(data);
    let prev = null; try { prev = ls.getItem(KEY); } catch { /* ignorieren */ }
    if (prev && prev !== json) { try { ls.setItem(BACKUP_KEY, prev); } catch { /* Backup optional */ } }
    ls.setItem(KEY, json);
    return { ok: true };
  } catch (error) { return { ok: false, error }; }
}

export function exportJSON(data) {
  return JSON.stringify({ app: 'GymPT', exportedAt: new Date().toISOString(), ...data }, null, 2);
}
export const exportFileName = () => `gympt-sicherung-${todayISO()}.json`;

// Prüft eine Importdatei. Es wird NICHTS gespeichert – erst nach Bestätigung durch den Nutzer.
export function parseImport(text) {
  if (typeof text !== 'string' || text.length > 20e6) return { ok: false, error: 'Die Datei ist leer oder zu groß.' };
  const raw = parse(text);
  if (raw === undefined) return { ok: false, error: 'Die Datei ist kein gültiges JSON.' };
  if (!looksLikeGymPT(raw)) return { ok: false, error: 'Die Datei sieht nicht nach einer GymPT-Sicherung aus.' };
  if (raw.schemaVersion > SCHEMA_VERSION) return { ok: false, error: 'Die Sicherung stammt von einer neueren GymPT-Version. Bitte zuerst die App aktualisieren.' };
  const data = sanitize(migrate(raw));
  return { ok: true, data, summary: { workouts: data.workouts.length, mealDays: Object.keys(data.meals).length, body: data.body.length, plans: data.plans.length, legacy: !(raw.schemaVersion >= 3) } };
}
// Vor dem Ersetzen wird der aktuelle Stand zusätzlich separat gesichert.
export function backupBeforeReplace(ls) {
  try { const cur = ls.getItem(KEY); if (cur) ls.setItem(PRE_IMPORT_KEY, cur); return true; } catch { return false; }
}

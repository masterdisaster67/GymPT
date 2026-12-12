import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = p => readFileSync(join(root, p), 'utf8');
const walk = d => readdirSync(join(root, d)).flatMap(f => (statSync(join(root, d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));

test('Manifest: Pflichtfelder und vorhandene Icons', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.equal(m.display, 'standalone'); assert.ok(m.start_url.startsWith('./')); assert.ok(m.scope.startsWith('./'));
  for (const i of m.icons) assert.ok(existsSync(join(root, i.src)), i.src);
  assert.ok(m.icons.some(i => i.purpose === 'maskable') && m.icons.some(i => i.sizes === '512x512'));
});
test('index.html: relative Pfade (GitHub-Pages-Unterordner /GymPT/) und vorhandene Dateien', () => {
  const h = read('index.html');
  for (const m of h.matchAll(/(?:href|src)="([^"#]+)"/g)) { assert.ok(!m[1].startsWith('/'), 'absoluter Pfad: ' + m[1]); assert.ok(existsSync(join(root, m[1])), m[1]); }
  assert.match(h, /apple-touch-icon/); assert.match(h, /viewport-fit=cover/); assert.match(h, /lang="de"/);
  const ids = [...h.matchAll(/id="([^"]+)"/g)].map(m => m[1]); assert.equal(new Set(ids).size, ids.length, 'doppelte IDs');
  for (const id of ['view', 'nav', 'sheet', 'sheetBody', 'dlg', 'toast', 'update']) assert.ok(ids.includes(id), id);
});
test('Alle JS-Importe zeigen auf existierende Dateien und Exporte', () => {
  for (const f of walk('js')) {
    const src = read(f);
    for (const m of src.matchAll(/import\s+(?:\{([^}]*)\}|\*\s+as\s+\w+|\w+)\s+from\s+'([^']+)'/g)) {
      const target = resolve(root, dirname(f), m[2]); assert.ok(existsSync(target), `${f}: ${m[2]}`);
      if (m[1]) for (const name of m[1].split(',').map(s => s.trim().split(/\s+as\s+/)[0]).filter(Boolean))
        assert.ok(new RegExp(`export\\s+(?:const|function|async function|class)\\s+${name.replace(/\$/g, '\\$')}(?![\\w$])|export\\s*\\{[^}]*\\b${name}\\b`).test(readFileSync(target, 'utf8')), `${f}: ${name} fehlt in ${m[2]}`);
    }
  }
});
test('Service Worker: Precache-Liste vollständig und vorhanden', () => {
  const sw = read('sw.js'), list = [...sw.match(/const PRECACHE = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  for (const p of list) if (p !== './') assert.ok(existsSync(join(root, p)), p);
  for (const f of [...walk('js'), ...walk('css')]) assert.ok(list.includes('./' + f.replace(/\\/g, '/')), `${f} fehlt im Precache`);
  assert.match(sw, /response\.ok/); assert.match(sw, /SKIP_WAITING/); assert.match(sw, /cache: 'reload'/);
  assert.equal(sw.match(/const VERSION = '([^']+)'/)[1], JSON.parse(read('package.json')).version);
});
test('data-a / data-c / data-i verweisen auf vorhandene Aktionen', async () => {
  const names = new Set(['closeSheet', 'dlgNo', 'dlgYes', 'dismiss']);
  for (const f of walk('js/ui')) { const mod = await import(join(root, f)); Object.keys(mod.actions || {}).forEach(k => names.add(k)); }
  for (const f of walk('js')) {
    const src = read(f);
    for (const m of src.matchAll(/data-(?:a|c|i)="([A-Za-z]+)"/g)) assert.ok(names.has(m[1]), `${f}: Aktion „${m[1]}“ nicht definiert`);
    for (const m of src.matchAll(/c\.act\('([A-Za-z]+)'/g)) assert.ok(names.has(m[1]), `${f}: act ${m[1]}`);
    for (const m of src.matchAll(/data-a="\$\{[^}]*'([A-Za-z]+)'[^}]*'([A-Za-z]+)'[^}]*\}"/g)) { assert.ok(names.has(m[1]) && names.has(m[2]), `${f}: ${m[1]}/${m[2]}`); }
  }
  for (const k of ['wkPause', 'wkResume', 'nuBackRecipe']) assert.ok(names.has(k), k);
});

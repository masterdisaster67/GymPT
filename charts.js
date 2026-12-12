// Einfache SVG-Diagramme ohne Bibliothek (funktionieren offline). Zeigen nur echte Datenpunkte.
const f = (n, d = 1) => Number(n).toLocaleString('de-DE', { maximumFractionDigits: d });
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function lineChart(points, { unit = '', decimals = 1, label = 'Liniendiagramm', w = 320, h = 170 } = {}) {
  const pts = points.filter(p => Number.isFinite(p.value));
  if (!pts.length) return '';
  const pad = { l: 40, r: 12, t: 12, b: 26 };
  const vs = pts.map(p => p.value);
  let min = Math.min(...vs), max = Math.max(...vs);
  if (min === max) { min -= 1; max += 1; }
  const sp = max - min; min -= sp * 0.1; max += sp * 0.1;
  const iw = w - pad.l - pad.r;
  const x = i => pad.l + (pts.length === 1 ? iw / 2 : (i * iw) / (pts.length - 1));
  const y = v => pad.t + (h - pad.t - pad.b) * (1 - (v - min) / (max - min));
  const grid = [0, 1, 2].map(k => { const v = min + ((max - min) * k) / 2; return `<line class="gl" x1="${pad.l}" x2="${w - pad.r}" y1="${y(v)}" y2="${y(v)}"/><text class="ax" x="${pad.l - 6}" y="${y(v) + 4}" text-anchor="end">${f(v, decimals)}</text>`; }).join('');
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join('');
  const dots = pts.map((p, i) => `<circle class="dot" cx="${x(i).toFixed(1)}" cy="${y(p.value).toFixed(1)}" r="3.5"><title>${esc(p.label)}: ${f(p.value, decimals)} ${esc(unit)}</title></circle>`).join('');
  const first = pts[0], last = pts[pts.length - 1];
  const xl = pts.length > 1 ? `<text class="ax" x="${pad.l}" y="${h - 6}">${esc(first.label)}</text><text class="ax" x="${w - pad.r}" y="${h - 6}" text-anchor="end">${esc(last.label)}</text>` : `<text class="ax" x="${x(0)}" y="${h - 6}" text-anchor="middle">${esc(first.label)}</text>`;
  const aria = `${label}: ${pts.length} Messwerte, zuletzt ${f(last.value, decimals)} ${unit}`;
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(aria)}">${grid}${pts.length > 1 ? `<path class="ln" d="${path}"/>` : ''}${dots}${xl}</svg>`;
}

export function barChart(bars, { unit = '', target = null, decimals = 0, label = 'Balkendiagramm', w = 320, h = 170 } = {}) {
  if (!bars.length || !bars.some(b => b.value > 0)) return '';
  const pad = { l: 40, r: 8, t: 12, b: 26 };
  const max = Math.max(...bars.map(b => b.value), target || 0) * 1.1;
  const iw = w - pad.l - pad.r, bw = iw / bars.length;
  const y = v => pad.t + (h - pad.t - pad.b) * (1 - v / max);
  const step = Math.ceil(bars.length / 6);
  const rects = bars.map((b, i) => `<rect class="br" x="${(pad.l + i * bw + bw * 0.15).toFixed(1)}" y="${y(b.value).toFixed(1)}" width="${(bw * 0.7).toFixed(1)}" height="${Math.max(0, h - pad.b - y(b.value)).toFixed(1)}" rx="3"><title>${esc(b.label)}: ${f(b.value, decimals)} ${esc(unit)}</title></rect>${i % step === 0 ? `<text class="ax" x="${(pad.l + i * bw + bw / 2).toFixed(1)}" y="${h - 8}" text-anchor="middle">${esc(b.label)}</text>` : ''}`).join('');
  const tl = target ? `<line class="tl" x1="${pad.l}" x2="${w - pad.r}" y1="${y(target)}" y2="${y(target)}"/><text class="ax" x="${w - pad.r}" y="${y(target) - 4}" text-anchor="end">Ziel ${f(target, 0)}</text>` : '';
  const axis = `<line class="gl" x1="${pad.l}" x2="${w - pad.r}" y1="${h - pad.b}" y2="${h - pad.b}"/><text class="ax" x="${pad.l - 6}" y="${y(max / 1.1) + 4}" text-anchor="end">${f(max / 1.1, decimals)}</text><text class="ax" x="${pad.l - 6}" y="${h - pad.b + 4}" text-anchor="end">0</text>`;
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">${axis}${rects}${tl}</svg>`;
}

import { num, short, pct, dec, dm, dmy, DOW, esc } from '../fmt.js';
import { chip } from '../ui.js';
import { range, dow, ymOf, daysIn, addDays, period } from '../calc.js';
import { SRC_L, PLAT, M } from '../defs.js';
import { picon } from '../picons.js';
export const PREV = { week: 'tuần trước', month: 'tháng trước', quarter: 'quý trước', year: 'năm trước', custom: 'kỳ trước' };
export const est = '<span class="chip">Ước tính</span>';
export const cmp = (a, b) => a == null || !(b > 0) ? null : a / b - 1;
// inv: chỉ số càng thấp càng tốt
export function delta(a, b, label = '', inv = false) { const r = cmp(a, b); if (r == null) return ''; const z = Math.abs(r) < 0.005, good = inv ? r <= 0 : r >= 0; return `<span class="delta"><b class="${z ? '' : good ? 'up' : 'down'}">${z ? '' : r < 0 ? '−' : '+'}${pct(Math.abs(r), 0)}</b>${label ? ' ' + esc(label) : ''}</span>`; }
export const plat = (p, t) => `<span class="pl">${picon(p)}${esc(t ?? PLAT[p]?.name ?? p)}</span>`;
export const sq = (S, o) => `<i class="sq" style="background:${esc(S.D.out[o]?.color || '#888')}"></i>`;
export const fmtM = (k, v) => v == null ? '–' : k === 'rating' ? dec(v, 1) : k === 'watch_h' ? num(v) : Math.abs(v) >= 1e6 ? short(v) : num(v);
export const cnt = v => v == null ? '–' : Math.abs(v) >= 1e4 ? short(v) : num(v);
export const srcChip = s => s && s !== 'auto' ? chip(SRC_L[s]) : s ? chip(SRC_L.auto, 'info') : '';
export const goalFmt = (id, v) => v == null ? '–' : id === 'rating' ? dec(v, 1) : id === 'rev_m' ? short(v) : num(v);
export function buckets(kind, P) {
  const len = range(P.from, P.to).length; if (kind === 'week' || len <= 31) return range(P.from, P.to).map(x => ({ label: kind === 'week' ? DOW[dow(x)] + ' ' + dm(x) : String(+x.slice(8)), name: `${DOW[dow(x)]} ${dmy(x)}`, a: x, b: x }));
  if (len <= 120) { const r = []; for (let a = P.from; a <= P.to;) { const e = addDays(a, 6 - dow(a)), b = e > P.to ? P.to : e; r.push({ label: dm(a), name: `${dm(a)} – ${dmy(b)}`, a, b }); a = addDays(b, 1); } return r; }
  const r = []; for (let a = P.from; a <= P.to;) { const m = ymOf(a), e = m + '-' + daysIn(m), b = e > P.to ? P.to : e; r.push({ label: 'T' + +m.slice(5), name: `Tháng ${+m.slice(5)}/${m.slice(0, 4)}`, a, b }); a = addDays(b, 1); } return r;
}
export const kpiState = (hi, a, g) => a == null || g == null ? '' : hi > 0 ? (a >= g ? 'good' : a < g * 0.9 ? 'bad' : '') : a <= g ? 'good' : a > g * 1.1 ? 'bad' : '';
export const goalPct = (hi, a, g) => a == null || !(g > 0) ? null : hi > 0 ? a / g : a > 0 ? g / a : null;
export { period, M };

// Toàn bộ công thức. Mỗi chỉ số chỉ được tính ở đây.
import { M, PLAT, SRC, SOURCES } from './defs.js';
export const n = v => (typeof v === 'number' && isFinite(v) ? v : 0);
// ===== Ngày tháng (chuỗi YYYY-MM-DD, không phụ thuộc múi giờ máy) =====
export const toD = s => new Date(s + 'T00:00:00Z');
export const iso = d => d.toISOString().slice(0, 10);
export const addDays = (s, k) => { const d = toD(s); d.setUTCDate(d.getUTCDate() + k); return iso(d); };
export const dow = s => (toD(s).getUTCDay() + 6) % 7; // 0 = Thứ 2
export const ymOf = s => s.slice(0, 7);
export const daysIn = ym => { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); };
export const range = (a, b) => { const r = []; for (let d = a; d <= b; d = addDays(d, 1)) r.push(d); return r; };
export const todayVN = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);
export const addMonths = (s, k) => {
  const [y, m, d] = s.split('-').map(Number), t = new Date(Date.UTC(y, m - 1 + k, 1)), ym = iso(t).slice(0, 7);
  return ym + '-' + String(Math.min(d, daysIn(ym))).padStart(2, '0');
};
export function period(kind, d) {
  const ym = ymOf(d), y = d.slice(0, 4), m = +d.slice(5, 7);
  if (kind === 'day') return { from: d, to: d };
  if (kind === 'week') { const a = addDays(d, -dow(d)); return { from: a, to: addDays(a, 6) }; }
  if (kind === 'month') return { from: ym + '-01', to: ym + '-' + daysIn(ym) };
  if (kind === 'quarter') { const q = Math.floor((m - 1) / 3) * 3 + 1, e = y + '-' + String(q + 2).padStart(2, '0'); return { from: y + '-' + String(q).padStart(2, '0') + '-01', to: e + '-' + daysIn(e) }; }
  return { from: y + '-01-01', to: y + '-12-31' };
}
export function shift(kind, d, k) {
  if (kind === 'day') return addDays(d, k);
  if (kind === 'week') return addDays(d, 7 * k);
  return addMonths(d, k * ({ month: 1, quarter: 3, year: 12 })[kind]);
}
// Ngày tương ứng ở kỳ trước / cùng kỳ năm trước
export const prevDate = (kind, d) => kind === 'day' || kind === 'week' ? addDays(d, -7) : addMonths(d, -({ month: 1, quarter: 3, year: 12 })[kind]);
export const lastYear = (kind, d) => kind === 'day' || kind === 'week' ? addDays(d, -364) : addMonths(d, -12);

export const div = (a, b) => (a != null && b > 0 ? a / b : null);
export const nDays = (a, b) => Math.round((toD(b) - toD(a)) / 864e5) + 1;
export const monday = d => addDays(d, -dow(d));
// Ngày kinh doanh đổi lúc 05:00
export const bizToday = () => new Date(Date.now() + 2 * 36e5).toISOString().slice(0, 10);
export function utm({ source, medium, outlet, camp, ym }) {
  const s = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return { utm_source: s(source), utm_medium: s(medium), utm_campaign: [s(outlet), s(camp), String(ym || '').replace('-', '')].filter(Boolean).join('_') };
}
export function cleanUrl(u) { // chuẩn hoá link, bỏ tham số theo dõi
  let x; try { x = new URL(/^https?:\/\//i.test(u) ? u : 'https://' + u); } catch { return null; }
  if (!/^https?:$/.test(x.protocol) || !x.hostname.includes('.')) return null;
  for (const k of [...x.searchParams.keys()]) if (/^(utm_|fbclid|gclid|igsh|igshid|_t$|_r$|mibextid|si$|ref$|share)/i.test(k)) x.searchParams.delete(k);
  x.hash = ''; x.hostname = x.hostname.replace(/^(m|web)\.(facebook|tiktok|youtube)/, 'www.$2'); return x.toString();
}
export const urlKey = u => (cleanUrl(u) || '').replace(/^https?:\/\/(www\.)?/, '').replace(/\/(?=$|\?)/, '').replace(/^[^/]+/, h => h.toLowerCase());

// Mục tiêu doanh thu ngày: cùng cách phân bổ với app Doanh thu
export function revTargets(out, t, ym) {
  const f = (1 + n(out.svc_rate)) * (1 + n(out.vat_eff)), total = n(t?.dt) > 0 ? t.dt : n(t?.net) * f; if (!(total > 0)) return null;
  const s = total / (n(t.dt) > 0 ? t.dt : t.net * f), wd = n(t.wd) * f * s, we = n(t.we) * f * s, days = range(ym + '-01', ym + '-' + daysIn(ym)), c = days.map(d => n(out.coef?.[dow(d)]) || 1), wk = d => dow(d) < 4;
  const sum = q => days.reduce((a, d, i) => a + (q(d) ? c[i] : 0), 0), A = sum(() => 1), W = sum(wk), E = sum(d => !wk(d)), split = wd > 0 && we > 0, rest = split ? total - wd - we : total, o = {};
  days.forEach((d, i) => { o[d] = c[i] * (rest / A + (split ? (wk(d) ? wd / W : we / E) : 0)); });
  const ov = Object.entries(t.ov || {}).filter(([d, v]) => o[d] !== undefined && n(v) > 0);
  if (ov.length) { const fixed = ov.reduce((a, [, v]) => a + v, 0), ks = new Set(ov.map(x => x[0])), left = days.filter(d => !ks.has(d)), L = left.reduce((a, d) => a + o[d], 0); left.forEach(d => { o[d] = L > 0 ? o[d] * Math.max(0, total - fixed) / L : 0; }); ov.forEach(([d, v]) => { o[d] = v; }); }
  return o;
}
const RANK = { auto: 3, import: 2, manual: 1 }, median = v => { const s = [...v].sort((a, b) => a - b), k = s.length; return k ? (k % 2 ? s[(k - 1) / 2] : (s[k / 2 - 1] + s[k / 2]) / 2) : null; };
export const MIN = { posts: 5, impr: 1000, book: 10 }; // mẫu nhỏ hơn thì không kết luận

export class Data {
  constructor(r) {
    this.r = r; this.outs = r.outlets.filter(o => o.active); this.out = Object.fromEntries(r.outlets.map(o => [o.id, o])); this.ids = this.outs.map(o => o.id);
    this.ch = r.channels.filter(c => c.active); this.chById = Object.fromEntries(r.channels.map(c => [c.id, c]));
    this.cd = {}; for (const x of r.channelDaily) (this.cd[x.channel_id] ||= []).push(x);
    this.bills = new Map(r.bills.map(b => [b.booking_id, +b.amount])); this.items = Object.fromEntries(r.budgets.map(b => [b.o + '|' + b.y + '|' + b.item, b]));
    this.rev = new Map(r.revenue.days.map(x => [x.o + '|' + x.d, x])); this.fac = Object.fromEntries(r.revenue.outlets.map(o => [o.id, (1 + n(o.svc_rate)) * (1 + n(o.vat_eff))]));
    this.hasRev = r.revenue.outlets.length > 0; this.revOut = Object.fromEntries(r.revenue.outlets.map(o => [o.id, o])); this.revT = new Map(r.revenue.targets.map(t => [t.o + '|' + t.ym, t.data])); this._rt = {};
    const sn = {}; for (const s of r.snapshots) (sn[s.post_id] ||= []).push(s);
    this.posts = r.posts.map(p => { const s = (sn[p.id] || []).sort((a, b) => a.d < b.d ? -1 : 1), l = s.at(-1), m = l?.data || {}; const eng = ['likes', 'comments', 'shares', 'saves'].some(k => m[k] != null) ? n(m.likes) + n(m.comments) + n(m.shares) + n(m.saves) : null; return { ...p, snaps: s, m, eng, asof: l?.d, age: l ? nDays(p.d, l.d) - 1 : null, platform: this.chById[p.channel_id]?.platform, er: div(eng, m.views) }; });
    this._ix = new Map();
  }
  // Kênh của một nhóm outlet. Kênh chung chỉ được tính khi chọn đủ các outlet của nó
  channels(os, platform) { return this.ch.filter(c => (!platform || c.platform === platform) && c.outlets.every(o => os.includes(o)) && c.state !== 'none'); }
  // Một chỉ số của một kênh trong khoảng ngày. ref là kỳ đang xem: số nhập theo tuần của kỳ so sánh được quy về cùng số tuần với ref
  val(c, key, a, b, ref) {
    if (key === 'follow_new') { // tăng ròng = mới − bỏ; thiếu một vế thì cuối kỳ − đầu kỳ
      const x = this.val(c, 'follow_add', a, b, ref), y = this.val(c, 'follow_lost', a, b, ref); if (x && y) return { v: x.v - y.v, src: x.src };
      const e = this.val(c, 'followers', a, b), s = this.val(c, 'followers', '2000-01-01', addDays(a, -1)); return e && s ? { v: e.v - s.v, src: e.src } : null;
    }
    const day = new Map(), wk = new Map();
    for (const r of this.cd[c.id] || []) { const v = r.data[key]; if (v == null) continue; const at = r.span === 'week' ? addDays(r.d, 3) : r.d; if (at < a || at > b) continue; const m = r.span === 'week' ? wk : day, p = m.get(r.d); if (!p || RANK[r.src] > RANK[p.src]) m.set(r.d, { v, src: r.src, d: r.d }); }
    const covered = new Set([...day.keys()].map(monday)), rows = [...day.values(), ...[...wk.values()].filter(x => !covered.has(x.d))].sort((x, y) => x.d < y.d ? -1 : 1); if (!rows.length) return null;
    const src = rows.reduce((s, x) => RANK[x.src] < RANK[s] ? x.src : s, 'auto'), kind = M[key][1];
    if (kind === 'last') return { v: rows.at(-1).v, src };
    if (kind === 'uniq') return rows.length === 1 && (nDays(a, b) <= 7) ? { v: rows[0].v, src } : null; // không cộng người xem giữa các ngày
    const dv = [...day.values()].reduce((s, x) => s + x.v, 0), v = rows.reduce((s, x) => s + x.v, 0), w = rows.length - day.size, k = ref && w ? this.val(c, key, ref.from, ref.to)?.w : 0;
    return { v: k ? dv + (v - dv) * k / w : v, src, w };
  }
  sum(os, key, a, b, platform, ref) { let s = null; for (const c of this.channels(os, platform)) { const x = this.val(c, key, a, b, ref); if (x) s = n(s) + x.v; } return s; }
  rating(o, platform, a, b) { const c = this.ch.find(c => c.platform === platform && c.outlets.length === 1 && c.outlets[0] === o); return c ? this.val(c, 'rating', a, b)?.v ?? null : null; }
  item(o, d, item) { return this.items[o + '|' + d.slice(0, 4) + '|' + item] || null; }
  // Các khoản chi: quảng cáo từ nền tảng, cộng khoản nhập tay. Quảng cáo đã có số từ nền tảng trong tháng thì khoản nhập tay cùng loại bị loại
  spend(os, a, b) {
    const L = [], has = new Set(this.r.ads.filter(x => n(x.data.spend) > 0).map(x => x.o + '|' + x.platform + '|' + ymOf(x.d)));
    for (const x of this.r.ads) if (os.includes(x.o) && x.d >= a && x.d <= b && n(x.data.spend) > 0) { const it = x.item || this.out[x.o].ads_item; L.push({ o: x.o, d: x.d, source: x.platform, kind: 'ads', item: it, amount: x.data.spend, tax: 0, long: !!this.item(x.o, x.d, it)?.longterm, ads: 1 }); }
    for (const x of this.r.costs) if (os.includes(x.o) && x.d >= a && x.d <= b) L.push({ ...x, amount: +x.amount, tax: +x.tax, long: !!this.item(x.o, x.d, x.item)?.longterm, dup: x.kind === 'ads' && has.has(x.o + '|' + x.source + '|' + ymOf(x.d)) });
    return L;
  }
  bookings(os, a, b) { return this.r.bookings.filter(x => os.includes(x.o) && x.d >= a && x.d <= b); }
  ta(o, d) { const x = this.rev.get(o + '|' + d); return x && x.pax > 0 ? x.net / x.pax : null; }
  bookRev(x) { // doanh thu thuần của một đặt bàn: bill thật, không có thì khách đến × TA cùng ngày
    const bill = this.bills.get(x.id); if (bill) return this.fac[x.o] ? { v: bill / this.fac[x.o], est: false } : null;
    if (!(x.came > 0)) return null; const t = this.ta(x.o, x.d); return t == null ? null : { v: t * x.came, est: true };
  }
  guests(bs, today = bizToday()) {
    const g = { n: 0, pax: 0, came: 0, pastPax: 0, rev: null, est: false, wait: 0, noRev: 0 };
    for (const x of bs) { g.n++; g.pax += x.pax; g.came += n(x.came); if (x.d < today) { g.pastPax += x.pax; if (x.came == null) g.wait++; } const r = this.bookRev(x); if (r) { g.rev = n(g.rev) + r.v; if (r.est) g.est = true; } else if (x.came > 0) g.noRev++; }
    g.show = div(bs.reduce((s, x) => s + (x.d < today ? n(x.came) : 0), 0), g.pastPax); return g;
  }
  // Toàn bộ chỉ số của một nhóm outlet trong khoảng ngày
  kpi(os, a, b, ref) {
    const bs = this.bookings(os, a, b), mk = this.guests(bs.filter(x => SRC[x.source]?.mkt)), all = this.guests(bs), unk = bs.filter(x => x.source === 'unknown').reduce((s, x) => s + x.pax, 0), L = this.spend(os, a, b).filter(x => !x.dup);
    const cost = L.length ? L.reduce((s, x) => s + x.amount, 0) : null, acq = L.length ? L.reduce((s, x) => s + (x.long ? 0 : x.amount), 0) : null, S = k => this.sum(os, k, a, b, null, ref), has = bs.length > 0;
    const parts = ['eng', 'msgs', 'calls', 'dirs', 'web'].map(S), impr = S('impr'), acts = [S('calls'), S('dirs'), S('web')], views = S('views');
    return { views, impr, see: views == null && impr == null ? null : n(views) + n(impr), interest: parts.every(x => x == null) ? null : parts.reduce((s, x) => s + n(x), 0), eng: parts[0], actRate: acts.every(x => x == null) ? null : div(acts.reduce((s, x) => s + n(x), 0), impr),
      books: has ? mk.n : null, pax: has ? mk.pax : null, came: has ? mk.came : null, show: mk.show, wait: all.wait, rev: mk.rev, revEst: mk.est, noRev: mk.noRev, allPax: all.pax, unknown: div(unk, all.pax),
      cost, acq, tax: L.reduce((s, x) => s + x.tax, 0), cpb: has ? div(acq, mk.n) : null, cpg: has ? div(acq, mk.came) : null, roas: div(mk.rev, cost), follow: S('follow_new'), reviews: S('reviews_new'), replied: S('replied'),
      posts: this.postsIn(os, a, b).length, rating: os.length === 1 ? this.rating(os[0], 'google', a, b) : null };
  }
  bySource(os, a, b) {
    const L = this.spend(os, a, b).filter(x => !x.dup), bs = this.bookings(os, a, b);
    return SOURCES.map(s => { const g = this.guests(bs.filter(x => x.source === s.id)), c = L.filter(x => x.source === s.id && !x.long); const cost = c.length ? c.reduce((t, x) => t + x.amount, 0) : null; return { ...s, ...g, cost, cpb: div(cost, g.n), cpg: div(cost, g.came), roas: div(g.rev, cost) }; }).filter(x => x.n || x.cost);
  }
  postsIn(os, a, b) { return this.posts.filter(p => p.d >= a && p.d <= b && (p.o ? os.includes(p.o) : this.chById[p.channel_id]?.outlets.every(o => os.includes(o)))); }
  // Chỉ số nội dung: lượt xem ÷ trung vị các bài cùng kênh, cùng định dạng, trong 90 ngày, ở độ tuổi tương đương
  index(p) {
    if (this._ix.has(p.id)) return this._ix.get(p.id); let out = null;
    const at = (q, age) => { let best = null; for (const s of q.snaps) { if (s.data.views == null) continue; const g = nDays(q.d, s.d) - 1; if (age >= 28 ? g >= 28 : g >= 3 && g / age >= 2 / 3 && g / age <= 1.5) if (!best || Math.abs(g - age) < Math.abs(best.g - age)) best = { g, v: s.data.views }; } return best?.v ?? null; };
    if (p.m.views != null && p.age >= 3) { const v = this.posts.filter(q => q.id !== p.id && q.channel_id === p.channel_id && q.format === p.format && Math.abs(nDays(q.d, p.d) - 1) <= 90).map(q => at(q, p.age)).filter(x => x != null); if (v.length >= MIN.posts) out = div(p.m.views, median(v)); }
    this._ix.set(p.id, out); return out;
  }
  ads(os, a, b) {
    const g = {}; for (const x of this.r.ads) if (os.includes(x.o) && x.d >= a && x.d <= b) { const k = g[x.o + '|' + x.platform + '|' + x.campaign] ||= { o: x.o, platform: x.platform, campaign: x.campaign, spend: 0, impr: 0, clicks: 0, results: 0, reach: null, fq: [] }; for (const q of ['spend', 'impr', 'clicks', 'results']) k[q] += n(x.data[q]); if (x.data.freq > 0) k.fq.push(x.data.freq); }
    return Object.values(g).map(k => ({ ...k, ctr: div(k.clicks, k.impr), cpc: div(k.spend, k.clicks), cpm: k.impr > 0 ? k.spend / k.impr * 1000 : null, cpr: div(k.spend, k.results), freq: k.fq.length ? k.fq.reduce((s, v) => s + v, 0) / k.fq.length : null })).sort((x, y) => y.spend - x.spend);
  }
  tired(o, platform, campaign, b) { const w = [3, 2, 1, 0].map(i => { const e = addDays(b, -7 * i); return this.ads([o], addDays(e, -6), e).find(x => x.platform === platform && x.campaign === campaign); }); return w.every(x => x && x.impr >= MIN.impr && x.freq) && [1, 2, 3].every(i => w[i].freq > w[i - 1].freq && w[i].ctr < w[i - 1].ctr); }
  // Mục tiêu và ngân sách
  tg(o, ym) { return this.r.targets.find(t => t.o === o && t.ym === ym); }
  budget(os, a, b) { // chỉ cộng tháng trọn vẹn trong khoảng; cả năm thì dùng số năm nếu có tháng chưa chia
    const ms = []; for (let m = ymOf(a); m <= ymOf(b); m = ymOf(addMonths(m + '-01', 1))) ms.push(m);
    if (a.slice(8) !== '01' || +b.slice(8) !== daysIn(ymOf(b))) return null; let s = 0;
    for (const o of os) { const v = ms.map(m => this.tg(o, m)?.data.budget); if (v.every(x => x != null)) s += v.reduce((p, x) => p + x, 0); else if (ms.length === 12 && a.slice(5) === '01-01' && this.tg(o, a.slice(0, 4))?.data.budget != null) s += this.tg(o, a.slice(0, 4)).data.budget; else return null; }
    return s;
  }
  goal(o, id, a, b) { // mục tiêu của kỳ, null nếu kỳ không phải số tháng trọn vẹn
    const t = this.tg(o, a.slice(0, 4))?.data[id]; if (t == null) return null; if (!/_(m|y)$/.test(id)) return t;
    if (a.slice(8) !== '01' || +b.slice(8) !== daysIn(ymOf(b)) || a.slice(0, 4) !== b.slice(0, 4)) return null; const k = +b.slice(5, 7) - +a.slice(5, 7) + 1; return id.endsWith('_m') ? t * k : t * k / 12;
  }
  actual(o, id, a, b, k = this.kpi([o], a, b)) { return id === 'kol_y' ? new Set(this.r.costs.filter(x => x.o === o && x.kind === 'kol' && x.creator_id && x.d >= a && x.d <= b).map(x => x.creator_id)).size || null : { rating: k.rating, reviews_m: k.reviews, came_m: k.came, rev_m: k.rev, cpg: k.cpg, posts_m: k.posts || null, follow_y: k.follow }[id]; }
  revTarget(o, d) { const ym = ymOf(d), k = o + '|' + ym; if (!(k in this._rt)) this._rt[k] = this.revOut[o] ? revTargets(this.revOut[o], this.revT.get(k), ym) : null; return this._rt[k]?.[d] ?? null; }
  last(os, a, b) { // ngày cuối cùng có số trong kỳ
    let m = null; const t = bizToday(), up = d => { if (d >= a && d <= b && (!m || d > m)) m = d; }, chs = new Set(this.ch.filter(c => c.outlets.some(o => os.includes(o))).map(c => c.id));
    for (const x of this.r.channelDaily) if (chs.has(x.channel_id)) { if (x.span === 'day') up(x.d); else { const at = addDays(x.d, 3); if (at >= a && at <= b) up(addDays(x.d, 6) > b ? b : addDays(x.d, 6)); } }
    for (const L of [this.r.bookings, this.r.costs, this.r.ads]) for (const x of L) if (os.includes(x.o) && x.d <= t) up(x.d); return m;
  }
  // Kỳ đang xem và các kỳ so sánh. Kỳ chưa xong chỉ so đúng số ngày đã có số
  span(kind, d, os, custom) {
    const P = kind === 'custom' ? { from: custom.a, to: custom.b } : period(kind, d), today = bizToday(), l = this.last(os, P.from, P.to), done = P.to < today || l === P.to, to = done || !l ? P.to : l, len = nDays(P.from, to);
    const back = f => { const a = f(P.from), full = kind === 'custom' ? addDays(a, len - 1) : period(kind, a).to, e = addDays(a, len - 1); return { from: a, to: done || e > full ? full : e }; };
    return { P, cur: { from: P.from, to }, done, last: l, prev: kind === 'custom' ? { from: addDays(P.from, -len), to: addDays(P.from, -1) } : back(x => prevDate(kind, x)), yoy: kind === 'custom' ? { from: addMonths(P.from, -12), to: addMonths(to, -12) } : back(x => lastYear(kind, x)) };
  }
  // Kênh tăng, giảm mạnh nhất so với kỳ trước
  movers(os, X) {
    const L = []; for (const c of this.channels(os)) for (const k of PLAT[c.platform].m) { if (!['views', 'eng', 'msgs', 'impr', 'calls', 'dirs', 'web', 'reviews_new', 'sessions', 'book_events'].includes(k)) continue; const x = this.val(c, k, X.cur.from, X.cur.to), a = x?.v, b = this.val(c, k, X.prev.from, X.prev.to, X.cur)?.v; if (a == null || !(b > 0) || Math.max(a, b) < ({ views: 1000, impr: 1000, eng: 100, sessions: 100 }[k] || 10)) continue; L.push({ c, k, a: x.w ? a / x.w : a, b: x.w ? b / x.w : b, wk: x.w > 1, r: a / b - 1 }); }
    const best = {}; for (const x of L) { const q = x.c.id + (x.r >= 0); if (!best[q] || Math.abs(x.r) > Math.abs(best[q].r)) best[q] = x; } const v = Object.values(best); return { up: v.filter(x => x.r >= 0.05).sort((x, y) => y.r - x.r), down: v.filter(x => x.r <= -0.05).sort((x, y) => x.r - y.r) };
  }
  // Tầng của phễu rơi nhiều nhất so với kỳ trước, tính trên tỷ lệ chuyển từ tầng trước
  static drop(a, b) { const T = ['see', 'interest', 'pax', 'came']; let w = null; for (let i = 1; i < T.length; i++) { const x = div(a[T[i]], a[T[i - 1]]), y = div(b[T[i]], b[T[i - 1]]); if (x == null || !(y > 0)) continue; const r = x / y - 1; if (r < -0.05 && (!w || r < w.r)) w = { k: T[i], r }; } return w; }
  measure(o, metric, a, b) { const k = this.kpi([o], a, b); return { interest: div(k.interest, k.see), act: k.actRate, cpg: k.cpg, show: k.show, came: k.came, views: k.views, reviews: k.reviews ? div(k.replied, k.reviews) : null, weekday: this.weekday(o, a, b)?.r }[metric] ?? null; }
  weekday(o, a, b) { let s = 0, t = 0, k = 0; for (const d of range(a, b)) { if (dow(d) > 3) continue; const r = this.rev.get(o + '|' + d), g = this.revTarget(o, d); if (r && g) { s += r.dt; t += g; k++; } } return k ? { r: s / t, n: k } : null; }
  // Đề xuất theo quy tắc, tối đa 5 việc, xếp theo tác động tới khách và doanh thu
  advise(os, X) {
    const L = [], pc = (v, k = 0) => (v * 100).toFixed(k).replace('.', ',') + '%', ch = (a, b) => a != null && b > 0 ? a / b - 1 : null, today = bizToday(), { cur, prev } = X;
    for (const o of os) {
      const a = this.kpi([o], cur.from, cur.to), b = this.kpi([o], prev.from, prev.to, cur), name = this.out[o].short, add = (rule, w, title, evidence, metric, view, q) => L.push({ o, rule, w, title: name + ': ' + title, evidence, metric, view, q });
      const dv = ch(a.views, b.views), di = ch(a.interest, b.interest), dp = ch(a.pax, b.pax);
      if (dv >= 0.2 && a.views >= MIN.impr && (di != null && di <= 0.02 || dp != null && dp <= 0)) add('cta', 6, 'xem lại lời kêu gọi và link đặt bàn', `Lượt xem +${pc(dv)}, ${di != null && di <= 0.02 ? 'quan tâm ' + (di < 0 ? '−' : '+') + pc(Math.abs(di)) : 'khách đặt −' + pc(Math.abs(dp))}`, 'interest', 'channels');
      const dg = ch(a.impr, b.impr), dr = ch(a.actRate, b.actRate); if (dg > 0 && dr != null && dr <= -0.05 && a.impr >= MIN.impr) add('gmb', 6, 'cập nhật ảnh, menu, giờ mở cửa trên Google', `Hiển thị +${pc(dg)}, tỷ lệ hành động ${pc(b.actRate, 1)} còn ${pc(a.actRate, 1)}`, 'act', 'channels', { tab: 'google' });
      const g = this.tg(o, cur.to.slice(0, 4))?.data.cpg, e = cur.to, w1 = this.kpi([o], addDays(e, -6), e), w2 = this.kpi([o], addDays(e, -13), addDays(e, -7)); if (g && w1.cpg > g && w2.cpg > g && w1.books >= MIN.book && w2.books >= MIN.book) { const r = this.bySource([o], addDays(e, -27), e).filter(x => x.cpg && x.n >= MIN.book).sort((x, y) => x.cpg - y.cpg); add('cpg', 9, r.length > 1 ? `chuyển ngân sách từ ${r.at(-1).name} sang ${r[0].name}` : 'giảm chi ở kênh chi phí cao', `Chi phí mỗi khách ${Math.round(w1.cpg / 1000)}k, mục tiêu ${Math.round(g / 1000)}k, vượt 2 tuần liền`, 'cpg', 'spend'); }
      const top = this.postsIn([o], addDays(cur.to, -29), cur.to).map(p => ({ p, i: this.index(p) })).filter(x => x.i >= 1.5).sort((x, y) => y.i - x.i)[0]; if (top) add('post', 4, `làm thêm phiên bản của "${top.p.title.slice(0, 50) || 'bài đăng'}"`, `Lượt xem gấp ${top.i.toFixed(1).replace('.', ',')} lần bài cùng loại trên ${PLAT[top.p.platform].name}`, 'views', 'content');
      if (a.show != null && b.show != null && a.show - b.show <= -0.1 && a.books >= MIN.book && b.books >= MIN.book) add('show', 8, 'nhắc khách trước giờ, xem lại chính sách cọc', `Tỷ lệ đến ${pc(b.show)} còn ${pc(a.show)}`, 'show', 'guests');
      const late = this.r.reviews.filter(x => x.o === o && x.stars <= 3 && !x.replied_on && x.d < addDays(today, -1)); if (late.length) add('review', 7, `trả lời ${late.length} đánh giá từ 1 đến 3 sao`, `Cũ nhất ngày ${late.map(x => x.d).sort()[0].split('-').reverse().join('/')}`, 'reviews', 'reviews', { tab: 'low' });
      const wk = this.weekday(o, cur.from, cur.to); if (wk && wk.n >= 3 && wk.r < 0.95) add('weekday', 8, 'dồn nội dung và ưu đãi cho Thứ 2 đến Thứ 5', `Doanh thu ngày thường đạt ${pc(wk.r)} mục tiêu`, 'weekday', 'guests');
      const bg = this.budget([o], X.P.from, X.P.to); if (bg && a.cost > bg) add('budget', 5, 'dừng khoản chi chưa cam kết', `Đã chi ${pc(a.cost / bg)} ngân sách của kỳ`, 'cpg', 'spend');
    }
    const open = new Set(this.r.actions.filter(x => ['open', 'doing'].includes(x.status)).map(x => x.o + '|' + x.rule)); return L.filter(x => !open.has(x.o + '|' + x.rule)).sort((x, y) => y.w - x.w).slice(0, 5);
  }
  // Kết quả sau 14 ngày của một việc đã làm
  effect(x) { if (x.status !== 'done' || !x.done_on || !x.metric) return null; const e = addDays(x.done_on, 14); if (e >= bizToday()) return { wait: e }; const a = this.measure(x.o, x.metric, addDays(x.done_on, 1), e), b = this.measure(x.o, x.metric, addDays(x.done_on, -13), x.done_on); return { a, b, r: a != null && b > 0 ? a / b - 1 : null }; }
}

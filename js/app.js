import * as api from './api.js';
import { Data, bizToday, period, shift } from './calc.js';
import { esc, dmy, dm } from './fmt.js';
import { $, $$, paint, resetCharts, toast, initTip, busy, dialog } from './ui.js';
import overview from './views/overview.js'; import channels from './views/channels.js'; import content from './views/content.js'; import spend from './views/spend.js'; import guests from './views/guests.js';
import reviews from './views/reviews.js'; import campaigns from './views/campaigns.js'; import report from './views/report.js'; import entry from './views/entry.js'; import links from './views/links.js'; import settings from './views/settings.js';
const ic = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const V = (name, short, icon, v, perm, bar = 1) => ({ name, short, icon: ic(icon), v, perm, bar });
const VIEWS = {
  overview: V('Tổng quan', 'Tổng quan', '<path d="M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-3H4zM14 7h6V4h-6z"/>', overview, ['view']),
  channels: V('Kênh', 'Kênh', '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>', channels, ['view']),
  content: V('Nội dung', 'Nội dung', '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M10 9l5 3-5 3z"/>', content, ['view']),
  entry: V('Nhập liệu', 'Nhập liệu', '<path d="M12 20h8M15 5l4 4L8 20H4v-4z"/>', entry, ['edit', 'import'], 0),
  guests: V('Khách & Đặt bàn', 'Khách', '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c.6-4 3-6 6.500-6s5.900 2 6.500 6M16 5a3.500 3.500 0 010 6.500M18 14.500c2 .8 3.200 2.600 3.500 5.500"/>', guests, ['view']),
  spend: V('Chi phí & Quảng cáo', 'Chi phí', '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>', spend, ['view_cost']),
  reviews: V('Đánh giá', 'Đánh giá', '<path d="M12 4l2.500 5 5.500.8-4 3.900.9 5.500-4.900-2.600-4.900 2.600.9-5.500-4-3.900 5.500-.8z"/>', reviews, ['view']),
  campaigns: V('Chiến dịch & KOL', 'Chiến dịch', '<path d="M4 14v-4h4l9-5v14l-9-5zM8 14l2 6h3"/>', campaigns, ['view']),
  report: V('Báo cáo', 'Báo cáo', '<path d="M6 3h9l4 4v14H6zM9 12h7M9 16h7M9 8h3"/>', report, ['view']),
  links: V('Link & Kết nối', 'Link', '<path d="M10 14a4 4 0 005.700 0l3-3a4 4 0 00-5.700-5.700l-1 1M14 10a4 4 0 00-5.700 0l-3 3A4 4 0 0011 18.700l1-1"/>', links, ['view'], 0),
  settings: V('Cài đặt', 'Cài đặt', '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M5.600 18.400l2.100-2.100M16.300 7.700l2.100-2.100"/>', settings, ['targets', 'users', 'audit'], 0)
};
const MAIN = ['overview', 'channels', 'content', 'entry'], ORDER = ['overview', 'channels', 'content', 'spend', 'guests', 'reviews', 'campaigns', 'report', 'entry', 'links', 'settings'];
export const KINDS = { week: 'Tuần', month: 'Tháng', quarter: 'Quý', year: 'Năm', custom: 'Tuỳ chọn' };
export const S = { me: null, role: null, D: null, q: {}, view: 'overview', api };
const WRITE = ['edit', 'import', 'links', 'targets'], within = (xs, o) => o ? xs.includes('*') || xs.includes(o) : xs.length > 0;
S.can = (p, o) => !!S.role?.perms.includes(p) && within(S.me.outlets, o) && (!WRITE.includes(p) || within(S.role.write_outlets, o));
S.canAll = (p, os) => os.every(o => S.can(p, o)); S.ids = () => S.D.ids; S.sel = () => S.q.o === 'ALL' ? S.D.ids : [S.q.o]; S.editable = (p = 'edit') => S.D.ids.filter(o => S.can(p, o));
const mk = (view, q) => { const p = new URLSearchParams({ ...S.q, tab: '', ...q }); for (const [k, v] of [...p]) if (!v) p.delete(k); return '#/' + view + '?' + p; };
S.link = (view, q = {}) => mk(view, q); S.go = (view, q = {}) => { location.hash = mk(view, q); };
S.label = (k, d) => { const p = period(k, d), y = d.slice(0, 4); return k === 'week' ? `${dm(p.from)} – ${dmy(p.to)}` : k === 'month' ? `Tháng ${+d.slice(5, 7)}/${y}` : k === 'quarter' ? `Quý ${Math.ceil(+d.slice(5, 7) / 3)}/${y}` : `Năm ${y}`; };
S.title = () => S.q.p === 'custom' ? `${dmy(S.q.a)} – ${dmy(S.q.b)}` : S.label(S.q.p, S.q.d);
S.span = () => S.D.span(S.q.p, S.q.d, S.sel(), S.q.p === 'custom' ? S.q : null);
S.reload = async () => { const r = await api.loadAll(); S.raw = r; S.me = r.members.find(m => m.email === S.email && m.active) || null; S.role = r.roles.find(x => x.id === S.me?.role_id) || null; S.D = new Data(r); };
S.refresh = async () => { await S.reload(); render(); }; S.dirty = false;
const isD = s => /^\d{4}-\d\d-\d\d$/.test(s || '') && !isNaN(new Date(s));
function parse() {
  const [v, qs] = location.hash.replace(/^#\/?/, '').split('?'), q = Object.fromEntries(new URLSearchParams(qs || '')); S.allowed = ORDER.filter(k => VIEWS[k].perm.some(p => S.can(p))); S.view = S.allowed.includes(v) ? v : S.allowed[0];
  q.o = S.D.ids.includes(q.o) ? q.o : S.D.ids.length === 1 ? S.D.ids[0] : 'ALL'; q.p = KINDS[q.p] ? q.p : 'week'; if (!isD(q.d)) q.d = S.D.last(S.D.ids, '2020-01-01', bizToday()) || bizToday(); if (q.p === 'custom') { const P = period('month', q.d); if (!isD(q.a)) q.a = P.from; if (!isD(q.b) || q.b < q.a) q.b = q.a > P.to ? q.a : P.to; } else { delete q.a; delete q.b; } q.g = ['qt', 'vn'].includes(q.g) ? q.g : ''; S.q = q;
}
function topbar() {
  const v = VIEWS[S.view], q = S.q, h = `<h1>${esc(v.name)}</h1>`; if (!v.bar) return `<div class="top">${h}</div>`;
  return `<div class="top">${h}<div class="seg" role="group" aria-label="Outlet">${(S.D.ids.length > 1 ? `<button data-o="ALL" aria-pressed="${q.o === 'ALL'}">Tất cả</button>` : '') + S.D.ids.map(o => `<button data-o="${o}" aria-pressed="${q.o === o}"><i style="background:${esc(S.D.out[o].color)}"></i>${esc(S.D.out[o].short)}</button>`).join('')}</div>
  <div class="seg" role="group" aria-label="Kỳ">${Object.entries(KINDS).map(([k, n]) => `<button data-p="${k}" aria-pressed="${q.p === k}">${n}</button>`).join('')}</div>${S.view === 'guests' ? `<div class="seg" role="group" aria-label="Phân khúc">${[['', 'Mọi khách'], ['qt', 'Quốc tế'], ['vn', 'Việt Nam']].map(([k, n]) => `<button data-g="${k}" aria-pressed="${q.g === k}">${n}</button>`).join('')}</div>` : ''}
  ${q.p === 'custom' ? `<div class="date"><input class="cell" type="date" value="${q.a}" data-c="a" aria-label="Từ ngày"><span>đến</span><input class="cell" type="date" value="${q.b}" data-c="b" aria-label="Đến ngày"></div>` : `<div class="date"><button class="btn icon" data-s="-1" aria-label="Kỳ trước">‹</button><label><strong>${S.label(q.p, q.d)}</strong><input type="date" value="${q.d}" data-c="d" aria-label="Chọn ngày"></label><button class="btn icon" data-s="1" aria-label="Kỳ sau">›</button></div>`}</div>`;
}
let drawn = '';
export function render() {
  parse(); resetCharts(); const same = drawn === location.hash, y = scrollY, v = VIEWS[S.view]; S.dirty = false; const act = `<button class="btn tiny" data-theme-t>Đổi sáng, tối</button>${api.isDemo() ? '' : '<button class="btn tiny" data-demo>Dùng thử số liệu mẫu</button><button class="btn tiny" data-pw>Đổi mật khẩu</button><button class="btn tiny" data-out>Đăng xuất</button>'}`;
  $('#app').innerHTML = `<div class="shell"><nav class="nav" aria-label="Chính"><div class="brand"><img src="icon.svg" alt="">Marketing Outlet</div>${S.allowed.map(k => `<a class="${MAIN.includes(k) ? '' : 'x'}" href="${S.link(k)}" ${k === S.view ? 'aria-current="page"' : ''}>${VIEWS[k].icon}<span>${VIEWS[k].short}</span></a>`).join('')}<button class="moreb" data-more aria-expanded="false">${ic('<path d="M5 12h.01M12 12h.01M19 12h.01"/>')}<span>Thêm</span></button><details class="acc"><summary>${esc(S.me.name || S.role.name)}</summary><div class="pop"><p>${esc(S.email)}<br><span class="muted">${esc(S.role.name)}</span></p>${act}</div></details></nav><main>${api.isDemo() ? '<div class="demo"><span>Dùng thử · số liệu giả</span><button class="btn tiny" data-demo-off>Thoát</button></div>' : ''}${topbar()}<div id="view"></div><div class="mob"><span class="muted">${esc(S.email)}</span>${act}</div></main></div>`;
  document.title = v.name + ' · Marketing Outlet'; try { v.v($('#view'), S); } catch (e) { console.error(e); $('#view').innerHTML = `<div class="card"><p class="bad">Không hiển thị được màn hình này: ${esc(e.message)}</p></div>`; } paint();
  if (same) scrollTo(0, y); else if (drawn.split('?')[0] !== location.hash.split('?')[0]) scrollTo(0, 0); drawn = location.hash;
  for (const i of $$('[data-c]')) { i.onchange = () => i.value && S.go(S.view, { ...S.q, [i.dataset.c]: i.value }); if (i.dataset.c === 'd') i.onclick = () => { try { i.showPicker(); } catch { } }; }
}
const leave = () => !S.dirty || confirm('Số liệu vừa nhập chưa được lưu. Rời trang này?');
document.addEventListener('click', e => {
  const nav = $('.nav.open'); if (nav && !nav.contains(e.target)) nav.classList.remove('open');
  const b = e.target.closest('button,[data-go],a'); if (!b) return;
  if (b.matches('a[href^="#/"]') && !leave()) return e.preventDefault();
  if (b.dataset.more !== undefined) return void b.setAttribute('aria-expanded', $('.nav').classList.toggle('open'));
  if (b.dataset.go) { if (leave()) location.hash = b.dataset.go; return; }
  if (b.dataset.tbl !== undefined) { const c = b.closest('.card'), on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); $('.tbl', c).hidden = !on; $('.viz', c).hidden = on; return; }
  if (b.closest('.top')) { const t = { ...S.q }, d = b.dataset; if (d.o) t.o = d.o; else if (d.p) t.p = d.p; else if (d.g !== undefined) t.g = d.g; else if (d.s) t.d = shift(S.q.p, S.q.d, +d.s); else return; if (leave()) S.go(S.view, t); return; }
  if (b.dataset.themeT !== undefined) { const r = document.documentElement, n = r.dataset.theme === 'dark' ? 'light' : 'dark'; r.dataset.theme = n; try { localStorage.setItem('mkt-theme', n); } catch { } return; }
  if (b.dataset.demo !== undefined) return api.setDemo(true); if (b.dataset.demoOff !== undefined) return api.setDemo(false);
  if (b.dataset.pw !== undefined) return void password(false);
  if (b.dataset.out !== undefined && leave()) busy(b, async () => { await api.logout(); start(null); });
});
addEventListener('hashchange', () => S.me && render()); let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(paint, 120); }); addEventListener('beforeunload', e => { if (S.dirty) e.preventDefault(); });
const DEMO = '<button type="button" class="btn" data-demo>Xem thử với số liệu mẫu</button>';
function login(msg = '') {
  $('#app').innerHTML = `<div class="center"><form class="login"><img src="icon.svg" alt=""><h1>Marketing Outlet</h1>${msg ? `<p class="muted">${esc(msg)}</p>` : ''}<label class="fld">Email<input type="email" name="email" required autocomplete="username" autofocus></label><label class="fld">Mật khẩu<input type="password" name="pw" required autocomplete="current-password"></label><button class="btn primary">Đăng nhập</button><button type="button" class="btn" data-link>Gửi link qua email</button>${DEMO}</form></div>`;
  const f = $('form.login'), em = () => f.email.value.trim().toLowerCase(); f.onsubmit = e => { e.preventDefault(); busy($('.primary', f), () => api.loginPw(em(), f.pw.value)); };
  $('[data-link]', f).onclick = e => { if (!f.email.reportValidity()) return; const m = em(); busy(e.currentTarget, async () => { await api.login(m); f.innerHTML = `<img src="icon.svg" alt=""><h1>Kiểm tra email</h1><p>Link đăng nhập đã được gửi tới <b>${esc(m)}</b>. Hãy mở email mới nhất.</p><button type="button" class="btn" data-back>Quay lại</button>`; $('[data-back]', f).onclick = () => login(); }); };
}
async function password(first) {
  for (let err = ''; ;) {
    const r = await dialog(first ? 'Đặt mật khẩu' : 'Đổi mật khẩu', `${err ? `<p class="bad" role="alert">${esc(err)}</p>` : ''}<input type="email" autocomplete="username" value="${esc(S.email)}" hidden><label class="fld">Mật khẩu mới (từ 8 ký tự)<input type="password" name="a" minlength="8" maxlength="72" required autocomplete="new-password"></label><label class="fld">Nhập lại mật khẩu<input type="password" name="b" required autocomplete="new-password"></label>`, { cancel: first ? 'Để sau' : 'Huỷ' });
    if (!r) return; if (r.a !== r.b) { err = 'Hai mật khẩu chưa giống nhau.'; continue; } try { await api.setPw(r.a); return toast('Đã lưu mật khẩu'); } catch (e) { err = e.message; }
  }
}
const box = (h, b) => { S.me = null; $('#app').innerHTML = `<div class="center"><div class="login"><img src="icon.svg" alt=""><h1>${h}</h1>${b}</div></div>`; };
async function start(email) {
  S.email = email; if (!email) { S.me = null; return login(api.badLink && !start.n ? 'Link đăng nhập đã hết hạn hoặc đã được dùng.' : ''); }
  try { await S.reload(); } catch (e) { box('Không tải được dữ liệu', `<p>${esc(e.message)}</p><button class="btn primary" data-again>Thử lại</button>`); $('[data-again]').onclick = () => start(email); return; }
  if (!S.me || !S.role || !S.D.ids.length) return box(S.me && S.role ? 'Chưa được giao outlet' : 'Chưa được cấp quyền', `<p>${esc(email)} chưa vào được ứng dụng. Liên hệ quản trị để được thêm.</p>${DEMO}<button class="btn" data-out>Đăng nhập email khác</button>`);
  start.n = 1; render(); if (!await api.hasPw().catch(() => true)) password(true);
}
initTip(); api.onAuth(e => { if (e !== S.email) start(e); }); start(await api.session());

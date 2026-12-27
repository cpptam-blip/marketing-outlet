import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { demo } from './demo.js';
// Chế độ Dùng thử: số liệu giả nằm trong bộ nhớ của trình duyệt, không đọc và không ghi cơ sở dữ liệu
export const isDemo = () => sessionStorage.getItem('mkt-demo') === '1';
export const setDemo = on => { on ? sessionStorage.setItem('mkt-demo', '1') : sessionStorage.removeItem('mkt-demo'); location.hash = ''; location.reload(); };
export const badLink = /error_code=otp_expired|error=access_denied/.test(location.hash);
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const ok = ({ data, error }) => { if (error) throw new Error(vi(error.message)); return data; };
function vi(m) {
  if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'Mất kết nối mạng. Số liệu chưa được lưu.';
  if (/row-level security|permission denied/i.test(m)) return 'Bạn không có quyền thực hiện thao tác này.';
  if (/check constraint/i.test(m)) return 'Có giá trị chưa hợp lệ. Hãy kiểm tra lại các ô vừa nhập.';
  if (/foreign key/i.test(m)) return 'Mục này đang được sử dụng nên không xoá được.';
  if (/duplicate key/i.test(m)) return 'Mục này đã tồn tại.';
  if (/email rate limit/i.test(m)) return 'Đã hết lượt gửi email trong giờ này. Hãy đăng nhập bằng mật khẩu hoặc thử lại sau 1 giờ.';
  if (/rate limit|only request this after/i.test(m)) return 'Thao tác quá nhanh. Vui lòng thử lại sau 1 phút.';
  if (/invalid login credentials/i.test(m)) return 'Email hoặc mật khẩu chưa đúng. Nếu chưa đặt mật khẩu, hãy dùng link qua email.';
  if (/email not confirmed/i.test(m)) return 'Email chưa được xác nhận. Hãy dùng link qua email cho lần đầu.';
  if (/different from the old/i.test(m)) return 'Mật khẩu mới phải khác mật khẩu cũ.';
  if (/password/i.test(m) && /weak|at least|contain|pwned/i.test(m)) return 'Mật khẩu quá yếu. Hãy dùng ít nhất 8 ký tự, gồm chữ hoa, chữ thường, số và ký hiệu.';
  if (/reauthenticat/i.test(m)) return 'Phiên đăng nhập đã cũ. Hãy đăng nhập lại rồi đặt mật khẩu.';
  return m;
}
async function all(t, order) { // đọc hết, mỗi lượt 1000 dòng
  const r = []; for (let i = 0; ; i += 1000) { let q = sb.from(t).select('*'); for (const c of order) q = q.order(c); const x = ok(await q.range(i, i + 999)); r.push(...x); if (x.length < 1000) return r; }
}
export const session = async () => isDemo() ? 'dungthu@example.com' : (await sb.auth.getSession()).data.session?.user?.email?.toLowerCase() || null;
export const onAuth = f => isDemo() || sb.auth.onAuthStateChange((e, s) => { if (e === 'SIGNED_IN' || e === 'SIGNED_OUT') setTimeout(() => f(s?.user?.email?.toLowerCase() || null), 0); });
export const login = async email => ok(await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } }));
export const loginPw = async (email, password) => ok(await sb.auth.signInWithPassword({ email, password }));
export const hasPw = async () => isDemo() || !!(await sb.auth.getSession()).data.session?.user?.user_metadata?.has_pw;
export const setPw = async password => ok(await sb.auth.updateUser({ password, data: { has_pw: true } }));
export const logout = () => sb.auth.signOut({ scope: 'local' });
const T = { outlets: ['mkt_outlets', 'sort', 'id'], roles: ['mkt_roles', 'sort', 'id'], members: ['mkt_members', 'email'], channels: ['mkt_channels', 'sort', 'id'], channelDaily: ['mkt_channel_daily', 'channel_id', 'd', 'span', 'src'],
  campaigns: ['mkt_campaigns', 'd1', 'id'], creators: ['mkt_creators', 'name', 'id'], posts: ['mkt_posts', 'd', 'id'], snapshots: ['mkt_post_snapshots', 'post_id', 'd'], ads: ['mkt_ads_daily', 'o', 'platform', 'campaign', 'd'], costs: ['mkt_costs', 'd', 'id'],
  bookings: ['mkt_bookings', 'd', 'id'], bills: ['mkt_booking_bills', 'booking_id'], reviews: ['mkt_reviews', 'd', 'id'], budgets: ['mkt_budgets', 'o', 'y', 'item'], targets: ['mkt_targets', 'o', 'ym'], actions: ['mkt_actions', 'd', 'id'] };
export async function loadAll() {
  if (isDemo()) return demo.loadAll(); const ks = Object.keys(T);
  const [rev, ...xs] = await Promise.all([sb.rpc('mkt_revenue').then(ok), ...ks.map(k => all(T[k][0], T[k].slice(1)))]); return { ...Object.fromEntries(ks.map((k, i) => [k, xs[i]])), revenue: rev };
}
const via = f => (...a) => isDemo() ? demo[f.name](...a) : f(...a);
export const saveBooking = via(async function saveBooking(p) { return ok(await sb.rpc('mkt_save_booking', { p })); });
export const importRows = via(async function importRows(file, kind, rows) { return ok(await sb.rpc('mkt_import', { p_file: file, p_kind: kind, p_rows: rows })); });
export const undoImport = via(async function undoImport(id) { return ok(await sb.rpc('mkt_undo_import', { p_id: id })); });
export const imports = via(async function imports() { return ok(await sb.from('mkt_imports').select('id,file,kind,n,outlets,by_email,at,undone_at').order('at', { ascending: false }).limit(30)); });
export const audit = via(async function audit() { return ok(await sb.from('mkt_audit').select('*').order('id', { ascending: false }).limit(200)); });
export const upsert = via(async function upsert(t, rows, on) { return ok(await sb.from(t).upsert(rows, on ? { onConflict: on } : undefined).select()); });
export const insert = via(async function insert(t, rows) { return ok(await sb.from(t).insert(rows).select()); });
export const update = via(async function update(t, match, v) { const r = ok(await sb.from(t).update(v).match(match).select()); if (!r.length) throw new Error('Bạn không có quyền thực hiện thao tác này.'); return r; });
export const remove = via(async function remove(t, match) { const r = ok(await sb.from(t).delete().match(match).select()); if (!r.length) throw new Error('Bạn không có quyền thực hiện thao tác này.'); return r; });

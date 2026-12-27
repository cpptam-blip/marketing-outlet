// Danh mục nền tảng, chỉ số, nguồn khách. Thêm nền tảng hay chỉ số chỉ cần sửa ở đây.
// k: 'sum' cộng dồn theo ngày · 'last' lấy số cuối kỳ · 'uniq' không cộng giữa các ngày hay các kênh
export const M = {
  views: ['Lượt xem', 'sum'], viewers: ['Người xem', 'uniq'], eng: ['Tương tác', 'sum'], msgs: ['Tin nhắn', 'sum'], visits: ['Lượt ghé trang', 'sum'],
  follow_new: ['Người theo dõi tăng ròng', 'net'], follow_add: ['Theo dõi mới', 'sum'], follow_lost: ['Bỏ theo dõi', 'sum'], followers: ['Tổng người theo dõi', 'last'], watch_h: ['Giờ xem', 'sum'],
  impr: ['Hiển thị trên Google', 'sum'], calls: ['Gọi điện', 'sum'], dirs: ['Chỉ đường', 'sum'], web: ['Bấm vào web', 'sum'],
  rating: ['Điểm đánh giá', 'last'], reviews_total: ['Tổng số đánh giá', 'last'], reviews_new: ['Đánh giá mới', 'sum'], replied: ['Đánh giá đã trả lời', 'sum'],
  sessions: ['Lượt truy cập', 'sum'], users: ['Người truy cập', 'uniq'], book_events: ['Lượt gửi đặt bàn', 'sum'], sent: ['Tin gửi', 'sum'], opened: ['Tin được mở', 'sum']
};
const SOC = ['views', 'viewers', 'eng', 'msgs', 'visits', 'followers', 'follow_add', 'follow_lost'];
export const PLAT = {
  facebook: { name: 'Facebook', m: SOC, social: 1 }, instagram: { name: 'Instagram', m: SOC, social: 1 },
  tiktok: { name: 'TikTok', m: ['views', 'viewers', 'eng', 'visits', 'followers', 'follow_add', 'follow_lost'], social: 1 },
  youtube: { name: 'YouTube', m: ['views', 'eng', 'watch_h', 'followers', 'follow_add', 'follow_lost'], social: 1 },
  google: { name: 'Google Maps', m: ['impr', 'calls', 'dirs', 'web', 'rating', 'reviews_total', 'reviews_new', 'replied'] },
  tripadvisor: { name: 'TripAdvisor', m: ['rating', 'reviews_total', 'reviews_new', 'replied'] },
  website: { name: 'Website', m: ['sessions', 'users', 'book_events'] }, booking: { name: 'Trang đặt bàn', m: ['sessions', 'users', 'book_events'] },
  zalo: { name: 'Zalo OA', m: ['followers', 'sent', 'opened'] },
  meta_ads: { name: 'Quảng cáo Meta', m: [], ads: 1 }, google_ads: { name: 'Quảng cáo Google', m: [], ads: 1 }, tiktok_ads: { name: 'Quảng cáo TikTok', m: [], ads: 1 }
};
export const RE = [[/facebook\.com|fb\.com|fb\.me/i, 'facebook'], [/instagram\.com/i, 'instagram'], [/tiktok\.com/i, 'tiktok'], [/youtube\.com|youtu\.be/i, 'youtube'], [/tripadvisor\./i, 'tripadvisor'], [/google\.[a-z.]+\/maps|maps\.app\.goo\.gl|goo\.gl\/maps|g\.page/i, 'google'], [/zalo\.me/i, 'zalo']];
export const SOURCES = [ // mkt: được tính là khách từ marketing
  ['facebook', 'Facebook', 1], ['instagram', 'Instagram', 1], ['tiktok', 'TikTok', 1], ['youtube', 'YouTube', 1], ['gmaps', 'Google Maps', 1], ['gsearch', 'Google Search', 1],
  ['meta_ads', 'Quảng cáo Meta', 1], ['google_ads', 'Quảng cáo Google', 1], ['tiktok_ads', 'Quảng cáo TikTok', 1], ['tripadvisor', 'TripAdvisor', 1], ['zalo', 'Zalo', 1], ['kol', 'KOL', 1], ['concierge', 'Khách sạn, concierge', 1],
  ['friend', 'Bạn bè giới thiệu', 0], ['regular', 'Khách quen', 0], ['walkin', 'Đi ngang qua', 0], ['unknown', 'Không rõ', 0]
].map(([id, name, mkt]) => ({ id, name, mkt: !!mkt }));
export const SRC = Object.fromEntries(SOURCES.map(s => [s.id, s]));
export const COST_KINDS = { ads: 'Quảng cáo', kol: 'KOL', content: 'Sản xuất nội dung', tool: 'Công cụ', print: 'In ấn', other: 'Khác' };
export const FORMATS = ['Video ngắn', 'Ảnh', 'Album', 'Story', 'Video dài', 'Bài viết', 'Livestream'];
export const TOPICS = ['Nhạc sống', 'DJ', 'Hoàng hôn', 'Cocktail', 'Món ăn', 'Sự kiện', 'Ưu đãi', 'KOL', 'Hậu trường'];
export const LANGS = { vi: 'Tiếng Việt', en: 'Tiếng Anh', ko: 'Tiếng Hàn', other: 'Khác' };
export const RTOPICS = { 'Nhạc': /music|band|dj|sing|nhạc|ca sĩ|음악/i, 'Phục vụ': /service|staff|waiter|friendly|rude|phục vụ|nhân viên|직원|서비스/i, 'Đồ uống': /drink|cocktail|beer|wine|đồ uống|bia|칵테일|맥주/i, 'Đồ ăn': /food|dish|pizza|meal|đồ ăn|món|음식/i, 'Giá': /price|expensive|cheap|overpriced|giá|đắt|가격|비싸/i, 'Không gian': /vibe|atmosphere|view|sunset|decor|không gian|view|분위기/i };
export const KPIS = [ // hi: 1 càng cao càng tốt, -1 càng thấp càng tốt; per: tháng, năm hoặc mức
  ['rating', 'Điểm Google', 1, ''], ['reviews_m', 'Đánh giá mới mỗi tháng', 1, 'm'], ['came_m', 'Khách đến từ marketing mỗi tháng', 1, 'm'], ['rev_m', 'Doanh thu từ marketing mỗi tháng', 1, 'm'],
  ['cpg', 'Chi phí mỗi khách đến', -1, ''], ['posts_m', 'Bài đăng mỗi tháng', 1, 'm'], ['follow_y', 'Người theo dõi mới cả năm', 1, 'y'], ['kol_y', 'KOL cả năm', 1, 'y']
].map(([id, name, hi, per]) => ({ id, name, hi, per }));
export const CH_STATE = { ok: ['Đã xác nhận', 'good'], pending: ['Chờ xác nhận', 'warn'], nolink: ['Chưa có link', ''], none: ['Chưa có kênh', ''] };
export const SRC_L = { auto: 'Tự động', import: 'Import', manual: 'Nhập tay' };

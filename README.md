# Marketing Outlet

App tổng hợp link, số liệu và hiệu quả marketing của KALÀ KALÀ Beach Club, The 1920's Lounge và On The Radio. HTML và JavaScript thuần, không cần build. Dữ liệu ở Supabase, bảng có tiền tố `mkt_`.

## Chạy thử

```
python3 -m http.server 8000
```

Mở `http://localhost:8000`, bấm **Xem thử với số liệu mẫu** để xem với số liệu giả, không cần đăng nhập và không ghi vào cơ sở dữ liệu.

## Kiểm thử

```
npm test                                             # công thức và import
REV=<thư mục migration app Doanh thu> sh tests/db.sh # quyền, import, hoàn tác (cần Postgres 16)
```

## Cấu trúc

- `js/calc.js`: toàn bộ công thức và đề xuất. Màn hình không tự tính.
- `js/importer.js`: đọc CSV, Excel, tự ghép cột.
- `js/api.js`: đọc và ghi Supabase. `js/demo.js`: số liệu giả.
- `js/views/`: mỗi màn hình một file.
- `supabase/migrations/`: bảng, quyền, hàm. Doanh thu chỉ đọc từ bảng `rev_` qua hàm `mkt_revenue()`.

## Quy tắc

- Kho mã có thể công khai: không đưa ngân sách, doanh thu, email, khoá bí mật vào đây. `js/config.js` chỉ chứa khoá publishable.
- Quyền được kiểm soát bằng RLS trong cơ sở dữ liệu, không dựa vào giao diện.
- Số tuần thuộc về tháng chứa ngày Thứ 5 của tuần đó. Khi so hai kỳ khác số tuần, app so theo cùng số tuần.
- Người xem không cộng giữa các ngày hay các nền tảng.

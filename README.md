# LIOA Cũ – website bán hàng

Next.js 15 (App Router), TypeScript, Tailwind CSS v4. Giao diện và API nằm chung một app.

## Chạy

```bash
npm install
cp .env.example .env.local
npm run dev        # http://localhost:4310
```

| Lệnh | Việc |
| --- | --- |
| `npm run build && npm start` | Build và chạy bản chính thức |
| `npm test` | Test bộ lọc, giỏ hàng, số điện thoại, 301, feed |
| `TEST_DATABASE_URL=mysql://… npx vitest run src/server/repositories` | Test MySQL (xoá sạch database đó, chỉ dùng database thử) |
| `npm run media -- <slug> …` | Dựng ảnh 3D và video giới thiệu cho vài máy (cần Chrome và `CONTENT_API_URL`, `CONTENT_API_KEY` trong `.env.local`): đọc máy qua API, tải file lên thư mục ảnh của web, đường dẫn lưu MySQL. Dựng lại thì bản cũ bị thay |
| `npm run typecheck`, `npm run lint` | Kiểm tra kiểu và lint |

## Sửa nội dung ở đâu

| Muốn sửa | File |
| --- | --- |
| Số điện thoại, cửa hàng, MST, bảo hành, tài khoản ngân hàng, hạn flash sale, đánh giá Google | `src/content/site.ts` |
| Sản phẩm, giá, tồn kho, ảnh, video, 3D, banner | Trang quản trị `/quan-tri` (cần MySQL) |
| Ngoại hình mô hình 3D từng máy (màu vỏ, đồng hồ, át, tay cầm…) | cột `products.look` trong MySQL (đọc, ghi qua `GET`/`PATCH /api/content/products/<slug>`), giải thích từng trường ở `src/lib/machine/types.ts`. Web chạy không có MySQL thì mô hình 3D là máy chung chung |
| Ảnh 3D và video giới thiệu dựng sẵn | File trong thư mục ảnh của web (`MEDIA_DIR`), đường dẫn ở cột `products.still_image` và bảng `product_videos` trong MySQL. Video thật đăng trong trang quản trị đứng trước. Đổi tên, thông số trong quản trị thì chạy lại `npm run media -- <slug>` |
| Danh mục và đoạn tư vấn cuối trang | `src/content/categories.ts` |
| Landing quảng cáo `/lp/<keyword>` | `src/content/landings.ts` |
| Câu hỏi thường gặp, chính sách | `src/content/faq.ts`, `src/content/policies.ts` |
| Chuyển hướng URL cũ | `src/content/redirects.ts` |

Trong `site.ts`, mục nào đang là `null` thì giao diện tự ẩn hoặc dùng câu trung tính. Điền vào là hiện.

## API

| Method | Đường dẫn | Việc |
| --- | --- | --- |
| GET | `/api/products?danh-muc=` hoặc `?q=` | Danh sách, tìm kiếm |
| GET | `/api/products/[slug]` | Chi tiết |
| POST | `/api/cart` | Tính lại giá, tồn kho, mã giảm giá |
| POST | `/api/orders` | Đặt hàng |
| POST | `/api/quotes` | Báo giá, gọi lại, thu mua |

Thành công trả `{ ok: true, data }`, lỗi trả `{ ok: false, error, fieldErrors? }`. Giá luôn tính trên máy chủ.

## Dữ liệu và MySQL

Mọi truy cập dữ liệu đi qua `src/server/repositories`. Có `DATABASE_URL` (hoặc `DB_HOST`…) thì dùng MySQL, không có thì dùng bản cục bộ.

- **MySQL / MariaDB**: lần đầu kết nối, web tự chạy `db/schema.sql` (chỉ `CREATE TABLE IF NOT EXISTS`, không xoá gì). Sản phẩm chỉ nằm trong MySQL: thêm, sửa ở trang quản trị hoặc qua API nội dung. Mất database thì khôi phục từ bản sao lưu của Hostinger. Đặt hàng trừ tồn kho trong transaction; hết hàng giữa chừng thì báo khách và không tạo đơn. Huỷ đơn trong quản trị thì cộng lại tồn kho.
- **Cục bộ** (khi chưa có MySQL, và lúc `next build`): không có sản phẩm, đơn và báo giá ghi vào `.data/*.jsonl`, trang quản trị chỉ xem. Muốn chạy thử trên máy có sản phẩm thì nối một MySQL có dữ liệu.

Máy build của Hostinger không nối được MySQL, nên trang chủ, sitemap, feed và trang tính công suất đọc MySQL mỗi lần mở; trang danh mục, trang quảng cáo `/lp/…` và trang sản phẩm dựng lần đầu khi có người mở rồi giữ 10 phút (lưu trong quản trị thì làm mới ngay).

## Trang quản trị `/quan-tri`

Đặt `ADMIN_PASSWORD` (≥ 12 ký tự). Sai 8 lần trong 15 phút thì khoá đăng nhập theo IP.

| Mục | Làm được |
| --- | --- |
| Đơn hàng | Xem, đổi trạng thái. Huỷ đơn thì trả lại tồn kho |
| Báo giá | Yêu cầu báo giá, gọi lại, thu mua; đổi trạng thái |
| Sản phẩm | Giá, giá gạch, tồn kho, ảnh, ẩn hoặc hiện; bài giới thiệu, điểm nổi bật, ảnh 360°, ảnh bên trong, mô hình 3D GLB/USDZ, video (link YouTube hoặc file MP4 tải lên) |
| Banner | Banner đầu trang chủ: ảnh máy tính và ảnh điện thoại, link, giờ bắt đầu và kết thúc, thứ tự |
| Thư viện file | Tải ảnh (tự nén WebP), 3D, video; lấy đường dẫn |

File tải lên lưu trong `MEDIA_DIR` và phát qua `/media/…`. Giới hạn: ảnh 20 MB, 3D 80 MB, video 300 MB.

## Báo đơn mới

Có đơn hoặc yêu cầu báo giá thì gửi email (SMTP) và/hoặc Telegram, xem `.env.example`. Gửi sau khi đã trả lời khách nên không làm chậm form. Chưa cấu hình thì chỉ ghi log. Khách bấm "Thêm vào giỏ" cũng báo Telegram (không gửi email), mỗi người tối đa 15 tin trong 10 phút.

## Telegram: hai nhóm, một bot

| Nhóm | Biến | Bot làm gì |
| --- | --- | --- |
| LIOA Cu Don Hang | `TELEGRAM_CHAT_ID` | Gửi tin: đơn mới, khách thêm vào giỏ, form báo giá, gọi lại, thu mua, sửa chữa |
| Viết bài | `TELEGRAM_INBOX_CHAT_ID` | Đọc tin: kỹ thuật viên đăng ảnh, video, ghi chú từng máy; web tải ảnh về `MEDIA_DIR` |

Cài đặt: đặt `TELEGRAM_BOT_TOKEN` và `CONTENT_API_KEY`, deploy, vào `/quan-tri/telegram` bấm "Nối bot với web". Thêm bot vào 2 nhóm (nhóm viết bài: cho bot làm quản trị viên để thấy mọi tin), gõ `/chatid` trong từng nhóm, điền 2 biến chat id rồi deploy lại.

Gom tin thành máy: album (gửi nhiều ảnh một lần) là một máy; reply vào tin cũ là bổ sung cho máy đó; trong 10 phút, ảnh không chú thích hoặc chữ gửi tách khỏi ảnh được gộp vào máy vừa đăng. Bot thả 👍 vào tin mở máy mới. Ảnh, video quá 20 MB bot không tải được (giới hạn của Telegram), bot trả lời ngay trong nhóm.

Viết bài: trong Claude Code gõ `/viet-bai-telegram` (`.claude/skills/viet-bai-telegram`). Claude đọc `GET /api/content/telegram`, xem ảnh, viết bài rồi `POST /api/content/products`; sản phẩm thêm vào ở dạng ẩn, mã SKU `TG<số tin>`. Claude cũng ghi hồ sơ ngoại hình 3D theo ảnh gốc (`PATCH /api/content/products/<slug>`) rồi dựng ảnh 3D và video giới thiệu bằng `npm run media -- --api <slug>`: file tải lên thư mục ảnh của web, đường dẫn lưu MySQL, không vào git, không cần deploy. Video thợ quay hiện trước video giới thiệu. Duyệt và bật hiện ở `/quan-tri/san-pham`. Cần `CONTENT_API_KEY` và `CONTENT_API_URL` trong `.env.local` trên máy chạy Claude.

## Đưa lên Hostinger (Node.js)

1. hPanel → Websites → site Node.js → Deployments: nối repo GitHub, nhánh `main`. Lệnh build `npm run build`, lệnh chạy `npm start`, Node 20 trở lên.
2. Databases → tạo MySQL database và user. Ghi lại tên database, user, mật khẩu.
3. Tạo thư mục chứa file tải lên ngoài thư mục code, ví dụ `/home/<tài khoản>/lioa-media` (File Manager hoặc SSH).
4. Deployments → Environment variables, thêm:
   - `NEXT_PUBLIC_SITE_URL` (địa chỉ web hiện tại; đổi khi chuyển tên miền), `NEXT_PUBLIC_GTM_ID`
   - `DB_HOST=127.0.0.1`, `DB_PORT=3306`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
   - `ADMIN_PASSWORD`, `MEDIA_DIR`
   - SMTP và Telegram nếu dùng: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `TELEGRAM_INBOX_CHAT_ID`, `CONTENT_API_KEY`
5. Deploy lại. Biến `NEXT_PUBLIC_*` được gắn vào lúc build, đổi biến này phải build lại.
6. Mở `/quan-tri`, đăng nhập, kiểm tra danh sách sản phẩm. Đặt thử một đơn để xem tồn kho trừ và tin báo về.

Tên miền lioacu.com đã chuyển sang site Node.js (19/12/2026); web WordPress cũ nay ở https://modern-palegreen-pelican-37.hostingersite.com. `www.lioacu.com` được 301 về `lioacu.com`. Đường dẫn sản phẩm giữ nguyên slug cũ; slug có emoji hoặc chữ hoa được 301 về bản đã làm sạch, danh mục cũ 301 theo `src/content/redirects.ts`.

## Google Ads

Bản production tải container GTM-T4JJR73 (đổi bằng `NEXT_PUBLIC_GTM_ID`). Trong container có Conversion Linker, thẻ Google AW-982075291 và thẻ chuyển đổi Google Ads: `click_call` → hotline, `click_zalo` → zalo, `submit_quote` → Gửi form báo giá, `purchase` → Website sale (kèm giá trị và mã đơn). Web đẩy các sự kiện sau vào `dataLayer`:

| Sự kiện | Dữ liệu kèm |
| --- | --- |
| `click_call`, `click_zalo` | `placement` |
| `submit_quote` | `form_kind`, `user_data.phone_number` |
| `add_to_cart` | `ecommerce` |
| `purchase` | `ecommerce`, `user_data.phone_number` |

`user_data.phone_number` ở dạng +84…, dùng cho Enhanced Conversions. Feed Merchant Center: `/merchant-feed.xml`; máy chưa có ảnh không nằm trong feed.

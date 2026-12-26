# LIOA Chính Hãng – website bán hàng (lioahanoi.com, lioachinhhang.com)

Next.js 15 (App Router), TypeScript, Tailwind CSS v4. Giao diện và API nằm chung một app.

Chép từ mã nguồn lioacu.com (commit 45a6847) ngày 20/12/2026, chạy riêng: database, thư mục ảnh, bot và nhóm
Telegram, khoá API, mật khẩu quản trị, GTM đều tách khỏi lioacu. Hai tên miền dùng chung một mã nguồn, một
database và một thư mục ảnh. Dữ liệu sản phẩm lấy từ WordPress/WooCommerce cũ của lioahanoi.com.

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
| `npm run migrate:wp -- --thu` | Chạy thử chuyển sản phẩm từ WordPress cũ, xem phần dưới |
| `npm run don:mo-ta` | Xem trước việc dọn bài mô tả chuyển từ web cũ (địa chỉ cũ, giá, bảo hành chép trong bài), không sửa gì. Thêm `-- --ghi` để ghi thật; bản cũ lưu ở `.data/don-mo-ta/` |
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
| Câu trả lời soạn sẵn của trợ lý tư vấn | `src/content/assistant.ts` |
| Câu hỏi thường gặp, chính sách | `src/content/faq.ts`, `src/content/policies.ts` |
| Bài tư vấn `/tu-van/…` | `src/content/articles.ts` |
| Chuyển hướng URL cũ của WordPress (`/?product=…`) và bài `.html` của web đời trước | `src/content/redirects.ts` |

Trong `site.ts`, mục nào đang là `null` thì giao diện tự ẩn hoặc dùng câu trung tính. Điền vào là hiện.

## API

| Method | Đường dẫn | Việc |
| --- | --- | --- |
| GET | `/api/products?danh-muc=` hoặc `?q=` | Danh sách, tìm kiếm |
| GET | `/api/products/[slug]` | Chi tiết |
| POST | `/api/cart` | Tính lại giá, tồn kho, mã giảm giá |
| POST | `/api/orders` | Đặt hàng |
| POST | `/api/quotes` | Báo giá, gọi lại, thu mua |
| POST | `/api/chat` | Trợ lý tư vấn (khung chat) |

Thành công trả `{ ok: true, data }`, lỗi trả `{ ok: false, error, fieldErrors? }`. Giá luôn tính trên máy chủ.

## Dữ liệu và MySQL

Mọi truy cập dữ liệu đi qua `src/server/repositories`. Có `DATABASE_URL` (hoặc `DB_HOST`…) thì dùng MySQL, không có thì dùng bản cục bộ.

- **MySQL / MariaDB**: lần đầu kết nối, web tự chạy `db/schema.sql` (chỉ `CREATE TABLE IF NOT EXISTS`, không xoá gì). Sản phẩm chỉ nằm trong MySQL: thêm, sửa ở trang quản trị hoặc qua API nội dung. Mất database thì khôi phục từ bản sao lưu của Hostinger. Đặt hàng trừ tồn kho trong transaction; hết hàng giữa chừng thì báo khách và không tạo đơn. Huỷ đơn trong quản trị thì cộng lại tồn kho.
- **Cục bộ** (khi chưa có MySQL, và lúc `next build`): không có sản phẩm, đơn và báo giá ghi vào `.data/*.jsonl`, trang quản trị chỉ xem. Muốn chạy thử trên máy có sản phẩm thì nối một MySQL có dữ liệu, hoặc đặt danh sách máy vào `.data/products.json` (chỉ `npm run dev` đọc).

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

**Ảnh thu nhỏ:** `/media/…?w=640` nén từng ảnh một trong tiến trình con (nén xong tắt, trả lại RAM) rồi giữ trong `MEDIA_DIR/.cache`, deploy không mất, các web chung
thư mục chỉ nén một lần. Web tự nén sẵn khi rảnh, sau khi khởi động 1 phút. Xoá `.cache` lúc nào cũng được, web tự nén lại.

**Trang dựng sẵn:** 1 phút sau khi khởi động, web tự mở lần lượt mọi trang trong sitemap để ghi sẵn ra ổ đĩa
(`src/server/warm-pages.ts`), rồi mới nén ảnh.

**Giữ web không ngủ:** Hostinger tắt web sau 5 phút không có khách. Ba web gọi `/api/health` của nhau mỗi 4 phút
(`src/server/keep-alive.ts`). Đổi hoặc thêm tên miền thì sửa danh sách trong file đó.

**RAM:** gói hosting có 1,5GB cho cả ba web. Đặt biến môi trường `NODE_OPTIONS=--max-old-space-size=256` cho từng web.

## Trợ lý tư vấn (khung chat)

Nút robot "Hỏi trợ lý AI" nổi ở góc phải; trên điện thoại nằm ngay trên thanh đáy, luôn hiện. Chỉ trả lời về LIOA:

1. Câu hay gặp, tìm máy, giá, tính công suất: web tự trả lời từ `src/content/assistant.ts` và dữ liệu máy, không tốn lượt AI.
2. Hỏi máy cũ, siêu lướt, thanh lý: dẫn sang lioacu.com đúng công suất, kèm máy mới cùng cỡ để so giá.
3. Câu lạc đề: từ chối ngay ở máy chủ, không gọi AI.
4. Câu lạ về ổn áp: hỏi Gemini bản miễn phí, sau khi che số điện thoại, email. Câu AI viết có giá lạ, tự hứa bảo hành, giảm giá, miễn phí giao thì bỏ.
5. Không có khoá, hết lượt, Google lỗi: mời gọi, Zalo hoặc để lại số.
6. Khách gõ số điện thoại, số Zalo vào chat hoặc điền ô gọi lại: lưu vào Báo giá và báo nhóm Telegram đơn hàng, kèm vài câu khách vừa hỏi.

Biến `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_DAILY_LIMIT` giải thích trong `.env.example`, đặt trên cả 2 site. Nội dung chat không lưu lại, trừ khi khách để lại số. Phần hiểu câu hỏi ở `src/lib/assistant.ts`, luồng trả lời ở `src/server/assistant.ts`.

## Báo đơn mới

Có đơn hoặc yêu cầu báo giá thì gửi email (SMTP) và/hoặc Telegram, xem `.env.example`. Gửi sau khi đã trả lời khách nên không làm chậm form. Chưa cấu hình thì chỉ ghi log. Khách bấm "Thêm vào giỏ" cũng báo Telegram (không gửi email), mỗi người tối đa 15 tin trong 10 phút.

## Telegram: hai nhóm, một bot (riêng của web này)

| Nhóm | Biến | Bot làm gì |
| --- | --- | --- |
| Đơn hàng | `TELEGRAM_CHAT_ID` | Gửi tin: đơn mới, khách thêm vào giỏ, form báo giá, gọi lại, thu mua, sửa chữa. Tin có link tên miền khách đặt |
| Viết bài | `TELEGRAM_INBOX_CHAT_ID` | Đọc tin: kỹ thuật viên đăng ảnh, video, ghi chú từng máy; web tải ảnh về `MEDIA_DIR` |

Tạo **bot mới** bằng @BotFather, không dùng bot của lioacu: mỗi bot chỉ có một webhook, nối bot cũ vào đây thì
lioacu ngừng nhận tin nhóm viết bài. Cài đặt: đặt `TELEGRAM_BOT_TOKEN` và `CONTENT_API_KEY` trên cả 2 site, deploy,
vào `https://lioahanoi.com/quan-tri/telegram` bấm "Nối bot với web" (chỉ bấm ở một tên miền; database chung nên
tin vào site nào cũng như nhau). Thêm bot vào 2 nhóm mới (nhóm viết bài: cho bot làm quản trị viên để thấy mọi tin), gõ
`/chatid` trong từng nhóm, điền 2 biến chat id trên cả 2 site rồi deploy lại.

Gom tin thành máy: album (gửi nhiều ảnh một lần) là một máy; reply vào tin cũ là bổ sung cho máy đó; trong 10 phút, ảnh không chú thích hoặc chữ gửi tách khỏi ảnh được gộp vào máy vừa đăng; tin chỉ có giá gửi dưới ảnh là giá của máy phía trên, ảnh gửi sau đó là máy mới. Bot thả 👍 vào tin mở máy mới. Ảnh, video quá 20 MB bot không tải được (giới hạn của Telegram), bot trả lời ngay trong nhóm.

Viết bài: trong Claude Code gõ `/viet-bai-telegram` (`.claude/skills/viet-bai-telegram`). Claude đọc `GET /api/content/telegram`, xem ảnh, viết bài rồi `POST /api/content/products`; sản phẩm ẩn cho tới khi đủ 3D và video, mã SKU `TG<số tin>`. Claude cũng ghi hồ sơ ngoại hình 3D theo ảnh gốc (`PATCH /api/content/products/<slug>`) rồi dựng ảnh 3D và video giới thiệu bằng `npm run media -- --api <slug>`: file tải lên thư mục ảnh của web, đường dẫn lưu MySQL, không vào git, không cần deploy. Video thợ quay hiện trước video giới thiệu. Xong thì gọi `POST /api/content/telegram/<id>/bao-xong` để cho bài hiện và bot gửi link vào nhóm viết bài, trả lời đúng tin gốc (`{"publish": false}` thì giữ ẩn). Máy trùng bài đã có thì thay ảnh trong bài cũ, giá trong tin khác giá trên web thì đổi theo tin (`variantPrices`). Sửa hoặc ẩn ở `/quan-tri/san-pham`. Cần `CONTENT_API_KEY` và `CONTENT_API_URL` trong `.env.local` trên máy chạy Claude.

## Đưa lên Hostinger: 2 tên miền, chung database

Mỗi tên miền là một site Node.js trên Hostinger, cùng nối repo này. Hai site có chung biến môi trường, chỉ khác
`NEXT_PUBLIC_SITE_URL`.

1. Databases → tạo **một** MySQL database và user mới cho web này (không dùng database của lioacu, không dùng
   database của WordPress).
2. Tạo thư mục ảnh ngoài thư mục code, ví dụ `/home/<tài khoản>/lioahanoi-media`. Hai site phải nằm cùng tài khoản
   Hostinger để cùng đọc thư mục này.
3. hPanel → Websites → thêm site Node.js cho `lioahanoi.com`, Deployments: nối repo GitHub `vanthuylioa-tech/lioahanoi`,
   nhánh `main`. Lệnh build `npm run build`, lệnh chạy `npm start`, Node 20 trở lên.
4. Environment variables (xem `.env.example`):
   - `NEXT_PUBLIC_SITE_URL=https://lioahanoi.com`, `NEXT_PUBLIC_GTM_ID` (container GTM riêng nếu chạy quảng cáo)
   - `DB_HOST=127.0.0.1`, `DB_PORT=3306`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
   - `ADMIN_PASSWORD`, `MEDIA_DIR`, `CONTENT_API_KEY`
   - SMTP và Telegram nếu dùng: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `TELEGRAM_INBOX_CHAT_ID`
5. Lặp lại bước 3–4 cho `lioachinhhang.com`, mọi biến giống hệt, trừ `NEXT_PUBLIC_SITE_URL=https://lioachinhhang.com`.
6. Trỏ DNS: `lioahanoi.com` hiện đang ở DNS parking của Hostinger; `lioachinhhang.com` (nameserver zonedns.vn) đang trỏ
   về WordPress, đổi bản ghi A sang site Node.js mới khi đã chuyển dữ liệu xong. `www.` được 301 về tên miền không www.
7. Deploy. Biến `NEXT_PUBLIC_*` được gắn vào lúc build, đổi biến này phải build lại.
8. Mở `/quan-tri` ở một tên miền, đăng nhập, kiểm tra sản phẩm. Đặt thử một đơn ở mỗi tên miền.

Lưu ý khi chạy 2 site:

- Sửa ở trang quản trị của tên miền nào thì tên miền đó làm mới ngay; tên miền kia thấy thay đổi sau tối đa 10 phút
  (trang danh mục, sản phẩm giữ 10 phút). Trang chủ, giỏ hàng, đặt hàng, tồn kho luôn đọc database nên luôn đúng.
- Mỗi tên miền tự khai canonical về chính nó, nên Google thấy 2 web giống nhau. Nếu chỉ muốn một tên miền lên Google,
  báo để thêm canonical chung (ví dụ mọi trang của lioachinhhang.com trỏ canonical về lioahanoi.com).

## Chuyển dữ liệu từ WordPress cũ

`npm run migrate:wp` đọc sản phẩm WooCommerce trong MySQL của WordPress (chỉ SELECT, không sửa gì) và thêm vào web
mới qua API nội dung (`CONTENT_API_URL`, `CONTENT_API_KEY`), ảnh tải về rồi đẩy lên `MEDIA_DIR` dạng WebP. Không cần
mở database mới ra ngoài.

- Giữ slug cũ (đã bỏ emoji, chữ hoa), SKU `SP<id cũ>`. Link `/?product=<slug>`, `/?product_cat=<slug>` cũ chuyển 301
  sang trang mới, giữ `gclid`, `utm_*`.
- Sản phẩm đang hiện thì hiện ngay; bản nháp, riêng tư thì thêm ở dạng ẩn. `--an` thêm tất cả ở dạng ẩn để duyệt trước.
- Model, công suất, số pha, dải điện vào, kích thước, cân nặng đoán từ tên và danh sách "Thông tin sản phẩm" trong
  mô tả; dòng giá trong mô tả bị bỏ (giá lấy từ WooCommerce). Mọi máy mặc định là hàng mới, trừ khi tên ghi
  "đã qua sử dụng", "siêu lướt".
- Máy đã có trên web mới (trùng slug) thì bỏ qua: lỗi giữa chừng thì chạy lại.
- Chỉ chuyển sản phẩm. Lệnh in số đơn hàng, bài viết, trang trong WordPress để biết còn gì chưa chuyển.

Các bước:

1. hPanel → Databases → database của WordPress: ghi tên database, user (mật khẩu ở `wp-config.php` nếu quên), bật
   **Remote MySQL** cho IP máy chạy lệnh; host là địa chỉ hPanel ghi ở mục Remote MySQL.
2. Điền vào `.env.local`: `WP_DB_HOST`, `WP_DB_USER`, `WP_DB_PASSWORD`, `WP_DB_NAME`,
   `WP_URL=https://blueviolet-chamois-888743.hostingersite.com`, `CONTENT_API_URL` (web mới đã deploy, hoặc tên
   miền tạm của site Node.js), `CONTENT_API_KEY`.
3. `npm run migrate:wp -- --thu`: đọc và kiểm tra, ghi bảng đối chiếu `.data/migrate-wordpress.json`, không tải gì lên.
4. `npm run migrate:wp`: chuyển thật. Xong thì tắt Remote MySQL.

Chưa có thông tin database thì `npm run migrate:wp -- --nguon=api` đọc API công khai của WooCommerce (cần `WP_URL`):
cùng kết quả cho sản phẩm đang hiện, không thấy bản nháp.

## Google Ads

Web chỉ tải GTM khi đặt `NEXT_PUBLIC_GTM_ID` (không dùng container GTM-T4JJR73 của lioacu). lioahanoi.com và
lioachinhhang.com dùng chung GTM-NHX9MHL. Chuyển đổi Google Ads trong container: `submit_quote` → Gửi form báo giá,
`purchase` → Website sale (kèm giá trị và mã đơn), bấm link `tel:` trên điện thoại → hotline, bấm link `zalo.me` →
zalo. Web đẩy các sự kiện sau vào `dataLayer`:

| Sự kiện | Dữ liệu kèm |
| --- | --- |
| `click_call`, `click_zalo` | `placement` |
| `submit_quote` | `form_kind`, `user_data.phone_number` |
| `open_assistant`, `ask_assistant` | `placement`; `answered_by` (`shop` hoặc `ai`) |
| `add_to_cart` | `ecommerce` |
| `purchase` | `ecommerce`, `user_data.phone_number` |

`user_data.phone_number` ở dạng +84…, dùng cho Enhanced Conversions. Feed Merchant Center: `/merchant-feed.xml` trên
từng tên miền; máy chưa có ảnh không nằm trong feed.

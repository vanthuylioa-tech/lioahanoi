---
name: viet-bai-telegram
description: Lấy các máy kỹ thuật viên đăng trong nhóm Telegram "viết bài" của web LIOA Chính Hãng (lioahanoi.com, lioachinhhang.com), xem ảnh, viết bài sản phẩm, vẽ mô hình 3D theo ảnh gốc, dựng video giới thiệu, gắn video thợ quay, rồi thêm vào web ở dạng ẩn để chủ shop duyệt. Dùng khi người dùng bảo viết bài từ Telegram, lấy máy mới từ nhóm, hoặc gõ /viet-bai-telegram.
---

# Viết bài từ nhóm Telegram "viết bài"

Kỹ thuật viên đăng ảnh, video và ghi chú từng máy vào nhóm. Web (bot @LIOA_Cu_Don_Hang_bot) đã lưu
sẵn mỗi máy thành một "tin" có ảnh trên web (CONTENT_API_URL). Việc của Claude, **mỗi máy đủ cả 4 phần**:

1. Bài viết (thêm sản phẩm ẩn qua API)
2. Mô hình 3D vẽ theo ảnh gốc của máy
3. Video giới thiệu dựng từ mô hình 3D và ảnh thật
4. Video thợ quay (nếu tin có video): gắn vào bài, đứng trước video giới thiệu

Thiếu phần nào là chưa xong máy đó.

## 1. Lấy tin chờ viết

Khoá và địa chỉ nằm trong `.env.local` (không commit): `CONTENT_API_KEY`, `CONTENT_API_URL`.

```bash
set -a; . ./.env.local; set +a
curl -s "$CONTENT_API_URL/api/content/telegram?status=moi" -H "Authorization: Bearer $CONTENT_API_KEY"
```

Mỗi tin: `id`, `author`, `text` (ghi chú gộp), `images`, `videos` (đường dẫn `/media/...`, ghép với `baseUrl`).
Không có tin nào thì báo người dùng rồi dừng.

## 2. Xem ảnh

Tải ảnh vào thư mục tạm của phiên (scratchpad), mỗi tin một thư mục, rồi mở bằng Read để nhìn:
model trên tem, đồng hồ, dải điện vào, tình trạng vỏ, lõi dây. Chỉ ghi điều thấy rõ trong ảnh hoặc có trong ghi chú.

**Ảnh đại diện (ảnh đầu tiên) bị mờ thì phải sửa, không đăng nguyên.** Mở ảnh đúng cỡ gốc mà nhìn chữ model, logo:
- Tin có ảnh khác rõ hơn, thấy trọn mặt máy: đưa ảnh đó lên đầu.
- Không có ảnh khác mà ảnh chỉ mờ nhẹ hoặc nhỏ: phóng tối đa 2 lần và tăng nét bằng `sharp` (có sẵn trong repo), đặt cạnh ảnh
  cũ mà so, tải lên bằng `PUT /api/content/media?name=<tên>.webp` rồi dùng đường dẫn mới. Không dùng AI vẽ lại: chữ trên tem,
  model, số seri phải y như ảnh thật.
- Ảnh rung, mất nét hẳn, không đọc được model: nhờ kỹ thuật viên chụp lại, ghi vào báo cáo ở bước 8.
- **Ảnh lệch cũng sửa**, cả ảnh đại diện lẫn ảnh phụ. Ảnh nghiêng: xoay cho logo và mép máy thẳng (thường 1–5°), cắt phần góc
  trống, không cắt vào máy. Máy nằm lệch hay quá nhỏ trong khung: cắt lại cho máy ở giữa. Mép máy thu hẹp về một đầu là do
  chụp từ trên xuống hoặc chụp chéo, không phải nghiêng: đừng xoay. Nghiêng quá 5° hoặc xoay là mất một phần máy: nhờ chụp lại.
- Máy đã đăng cũng sửa như vậy: PATCH `/api/content/products/<slug>` với `{"variantImages": {"<sku>": [<đủ mọi ảnh của máy>]}}`
  (danh sách gửi lên thay cả danh sách cũ, thiếu ảnh nào là mất ảnh đó).

## 3. Thiếu thông tin thì hỏi, không đoán

Bắt buộc phải có: **giá**, **tình trạng** (moi | sieu-luot | loai-a | loai-b), **model/công suất**.
Thiếu cái nào thì hỏi người dùng (gom các tin thiếu vào một câu hỏi), không tự bịa giá hay thông số.
Tin không phải máy để bán (chào hỏi, ảnh nhầm): hỏi người dùng rồi đánh dấu bỏ qua:

```bash
curl -s -X PATCH "$CONTENT_API_URL/api/content/telegram/<id>" -H "Authorization: Bearer $CONTENT_API_KEY" \
  -H 'Content-Type: application/json' -d '{"status":"bo"}'
```

**Trùng sản phẩm thì báo lại, chưa viết.** Trước khi viết, so từng tin với máy đã có trên web và với các tin khác đang chờ:

```bash
curl -s "$CONTENT_API_URL/api/products"          # máy đang hiện: model, kva, condition, price, image, href
curl -s "$CONTENT_API_URL/api/content/telegram?status=da-viet" -H "Authorization: Bearer $CONTENT_API_KEY"   # tin đã viết, có thể còn ẩn
```

- Nghi trùng khi cùng model, công suất và tình trạng (tên viết khác vẫn tính: "SH-10000 II" = "SH 10kVA"), hoặc cùng ảnh, cùng số seri.
- Mở ảnh hai bên mà so, rồi báo người dùng: tin nào, trùng với link nào, giống và khác ở đâu (giá, tình trạng, seri, đời máy).
  Hỏi chọn một: bỏ tin, cập nhật bài cũ, hay vẫn đăng bài riêng vì là máy khác. Chưa trả lời thì chưa thêm máy đó, cứ làm tiếp các tin không trùng.
- Không tự xoá, tự gộp hay tự sửa bài cũ. API báo 409 trùng `slug` cũng là dấu hiệu trùng: kiểm tra như trên trước khi đổi `slug`.

## 4. Viết bài

Giọng văn như các bài đã có trên web (đọc trường `description` và `body` của 2–3 máy cùng dòng qua
`GET /api/content/products/<slug>`, lấy slug trong `$CONTENT_API_URL/sitemap.xml`):
- Câu ngắn, nói chuyện với khách thật: máy hợp nhà nào, điện yếu cỡ nào, dùng mấy điều hoà.
- Không thổi phồng ("đỉnh cao", "hoàn hảo", "số 1"), không hứa điều shop chưa cam kết (bảo hành, miễn phí giao, 24/7).
- Không bịa thông số. Không có trong ghi chú hay ảnh thì không viết.
- Kết bài mời khách nhắn số thiết bị để shop tính công suất / gửi video chạy tải.

Các trường (POST `/api/content/products`):
- `telegramPostId`: id tin. Web dùng làm mã SKU (TG<id>) và đánh dấu tin "đã viết".
- `name` ("Ổn áp LIOA DRI 10kVA"), `shortName` ("LIOA DRI 10kVA"), `headline` (tiêu đề đầy đủ, có 1 pha/3 pha, công suất, tình trạng: thành slug).
- `model`, `brand` (LIOA | Standa | Ruler…), `series` (SH, DRI, DRII, NL, SH3, DR3…).
- `categorySlug`: on-ap-lioa-1-pha | on-ap-3-pha-kho | on-ap-3-pha-ngam-dau | bien-ap-ha-ap-3-pha | o-cam-day-cap.
- `phase` 1|3, `kva`, `inputMin`/`inputMax` (V), `output`, `winding` ("Dây đồng"), `dimensions`, `weightKg`: chỉ khi biết, còn lại bỏ.
  Đã viết số nào trong `body` thì phải điền cả vào trường của nó: bảng thông số và mô hình 3D chỉ chắc chắn đọc trường.
- `dimensions` (**kích thước, máy nào cũng phải tìm**): xem ghi chú, tem, ảnh chụp thước dây. Không thấy thì hỏi kỹ thuật viên
  trong câu hỏi gom ở bước 3; chưa có trả lời vẫn viết bài, để trống trường này và báo ở bước 8. Không đoán, không chép
  từ máy khác model.
  - Ghi "Dài x Rộng x Cao mm", ví dụ `"700 x 480 x 660 mm"`. Web lấy cạnh ngắn làm mặt trước (riêng `shape` "wide" lấy cạnh dài).
    Số đo ghi theo rộng trước thì thêm thứ tự: `"480 x 700 x 660 mm (RxDxC)"`.
  - Máy ghép nhiều tủ: `"2100 x 860 x 1200 mm x 3 máy"` là số đo của một tủ.
  - So với ảnh: máy trong ảnh cao mà số đo lại dẹt thì số sai, hỏi lại chứ không đăng.
- `highlights`: 2–4 nhãn ngắn ("90–250V", "Dây đồng").
- `description`: 1–2 câu tóm tắt (50+ ký tự) cho Google.
- `body`: mảng khối `{type:"paragraph",text}`, `{type:"heading",text}`, `{type:"list",items}`.
- `variants`: thường 1 phần tử `{condition, price, images:[{src, alt}], clearance?}`. `src` giữ nguyên `/media/...` của tin; ảnh rõ nhất đặt đầu; `alt` mô tả ngắn có tên máy.
- `videos`: **tin có video thì bắt buộc đưa vào**, mỗi video `{src:"/media/video/...", poster:<ảnh đầu của tin>, title}`;
  title nói rõ nội dung, ví dụ "Video máy chạy thực tế LIOA DRI 10kVA". Video giới thiệu dựng ở bước 6 tự hiện
  sau các video này, không đưa vào `videos`.
- `published`: để `false` (mặc định). Chỉ đặt `true` khi người dùng bảo đăng luôn.

Ghi payload ra file JSON trong scratchpad rồi gửi:

```bash
curl -s -X POST "$CONTENT_API_URL/api/content/products" -H "Authorization: Bearer $CONTENT_API_KEY" \
  -H 'Content-Type: application/json' --data-binary @<file>.json
```

Lỗi 422 có `fieldErrors`: sửa đúng trường đó rồi gửi lại. 409: trùng slug (xem phần trùng sản phẩm ở bước 3, đúng là máy khác mới đổi `slug`) hoặc tin đã viết.

Trả về `slug`: dùng cho bước 5 và 6.

## 5. Vẽ mô hình 3D theo ảnh gốc

Mô hình 3D trên trang sản phẩm vẽ theo "hồ sơ ngoại hình" (`look`) của máy, **lưu trong MySQL** qua API.
Chưa có hồ sơ thì web vẽ máy chung chung theo số pha và công suất: không được để vậy.

1. Mở lại ảnh gốc của tin (đã tải ở bước 2), ảnh chụp thẳng mặt máy là chính. Nhìn: dáng máy, màu vỏ,
   màu khung và tấm mặt, logo, chữ model, màu chữ, kiểu và số đồng hồ, kiểu át, tay cầm hai bên,
   đèn, khe gió, bánh xe, ổ cắm.
2. Tìm 2–3 máy cũ cùng hãng, cùng dòng làm mẫu: lấy slug trong `$CONTENT_API_URL/sitemap.xml` (link `/san-pham/<slug>`), đọc hồ sơ của nó
   (`curl -s "$CONTENT_API_URL/api/content/products/<slug>" -H "Authorization: Bearer $CONTENT_API_KEY"`, trường
   `look`), rồi viết hồ sơ cho máy mới. Ý nghĩa từng trường ở `src/lib/machine/types.ts`. Chỉ dùng giá trị đã có ở máy cũ
   (vd. `shape` half|wide|tower|triple|fans; `meters` std2x1, sq2x1, led1x1…; `breaker` one, two, three, dual2…),
   đừng đặt tên mới vì bộ vẽ không biết.
   Kích thước: bài có `dimensions` thì web tự dùng. Không có thì ghi `ratio` [rộng, sâu, cao] ước theo ảnh
   (chỉ là tỉ lệ, không hiện số đo). Không bao giờ ghi `size` khi không có số đo thật.
   Máy ghép nhiều tủ: ghi `ratio` của cả bộ và `"skip": "all"` để 3D không lấy số đo một tủ làm số đo cả bộ.
3. Lưu hồ sơ vào MySQL (ghi ra file JSON trong scratchpad rồi gửi):

   ```bash
   curl -s -X PATCH "$CONTENT_API_URL/api/content/products/<slug>" -H "Authorization: Bearer $CONTENT_API_KEY" \
     -H 'Content-Type: application/json' --data-binary @look.json    # {"look": {"shape": "half", …}}
   ```

   Lỗi 422 có `fieldErrors`: sai tên trường hoặc kiểu giá trị, sửa rồi gửi lại.
4. Dựng thử ảnh 3D (không tải lên web), mở bằng Read, đặt cạnh ảnh gốc mà so:

   ```bash
   npm run media -- --api --preview <slug>     # in ra đường dẫn ảnh 3D trong thư mục tạm
   ```

   Bài có `dimensions` thì ảnh 3D phải hiện đủ Rộng, Sâu, Cao và khớp số trong bài; không hiện là trường ghi sai cách
   (trừ máy ghép nhiều tủ). Màu, đồng hồ, át, tay cầm, bánh xe đã giống chưa. Chưa giống thì sửa hồ sơ, PATCH lại, dựng thử lại.
   Tối đa 3 vòng; chỗ nào bộ vẽ không có kiểu giống thì chọn kiểu gần nhất và ghi `note`.

## 6. Dựng 3D và video giới thiệu, đưa lên web

```bash
npm run media -- --api <slug> [<slug> …]
```

Lệnh lấy sản phẩm (kể cả đang ẩn) và hồ sơ 3D qua API, mở Chrome dựng ảnh 3D và video giới thiệu khoảng
20 giây (mô hình 3D và 2 ảnh đầu của máy), rồi **tải lên thư mục ảnh của web** và lưu đường dẫn vào MySQL
(ảnh 3D vào `stillImage`, video vào danh sách video, đứng sau video thợ quay). Hiện trên web ngay, không cần deploy.
Lệnh in ra đường dẫn `/media/…` của ảnh 3D, video và ảnh bìa video.

Tải ảnh bìa (`$CONTENT_API_URL` + đường dẫn) vào scratchpad, mở bằng Read xem có đúng máy và đúng chữ không.
Dựng lại lần nữa thì video giới thiệu cũ bị thay, không bị trùng.
Lệnh báo "Không có sản phẩm này": bước 4 chưa thêm được, quay lại bước 4.

## 7. Không commit gì

Bài viết, hồ sơ 3D, ảnh 3D và video của máy từ Telegram đều nằm trên web (MySQL và thư mục ảnh của Hostinger).
Không commit, không đẩy git.
`git status` sau khi làm xong phải sạch như trước.

## 8. Báo lại

Mỗi máy một dòng: tên máy, giá, có mấy video (thợ quay + giới thiệu), link `adminUrl` để duyệt. Nhắc: sản phẩm
đang ẩn, vào trang quản trị → Sản phẩm, xem lại bài, 3D, video rồi bấm hiện. Tin nào còn
thiếu thông tin (kể cả kích thước) hoặc cần chụp lại ảnh đại diện thì liệt kê để người dùng hỏi kỹ thuật viên.
Tin nghi trùng: ghi riêng, kèm link máy đã có và đang chờ người dùng quyết.

-- LIOA Chính Hãng (lioahanoi.com, lioachinhhang.com) – MySQL 8.0+ hoặc MariaDB 10.6+
-- Khớp với kiểu dữ liệu trong src/lib/types.ts. Giá tính bằng đồng, không có số lẻ.
-- Web tự chạy file này (bỏ qua bảng đã có) ở lần đầu kết nối, nên không cần chạy tay.
-- Mỗi câu lệnh kết thúc bằng ";" ở cuối dòng: web tách câu lệnh theo dấu đó.

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS products (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  slug            VARCHAR(160) NOT NULL,
  name            VARCHAR(200) NOT NULL,
  short_name      VARCHAR(120) NOT NULL,
  headline        VARCHAR(255) NOT NULL,
  model           VARCHAR(64)  NOT NULL,
  brand           VARCHAR(32)  NOT NULL DEFAULT 'LIOA',
  series          VARCHAR(32)  NOT NULL,
  category_slug   VARCHAR(80)  NOT NULL COMMENT 'slug trong src/content/categories.ts',
  phase           TINYINT UNSIGNED NULL,
  kva             DECIMAL(7,1) NULL,
  input_min       SMALLINT UNSIGNED NULL,
  input_max       SMALLINT UNSIGNED NULL,
  output_voltage  VARCHAR(255) NULL,
  winding         VARCHAR(120) NULL,
  dimensions      VARCHAR(120) NULL,
  weight_kg       DECIMAL(7,1) NULL,
  highlights      JSON NOT NULL COMMENT 'mảng chuỗi',
  suitable_for    JSON NOT NULL COMMENT 'mảng chuỗi',
  description     TEXT NOT NULL COMMENT 'đoạn tóm tắt, dùng cho SEO và Merchant Center',
  body            JSON NOT NULL COMMENT 'bài giới thiệu: mảng {type: heading|paragraph|list, text|items}',
  -- 3D: đường dẫn /media/model/... (file tải lên) hoặc URL đầy đủ
  model_glb       VARCHAR(500) NULL COMMENT 'mô hình 3D cho trình duyệt và Android',
  model_usdz      VARCHAR(500) NULL COMMENT 'mô hình 3D cho AR trên iPhone',
  spin_frames     JSON NOT NULL COMMENT 'mảng URL ảnh xoay 360 độ, theo thứ tự góc chụp',
  interior_images JSON NOT NULL COMMENT 'mảng {src, alt}',
  look            JSON NULL COMMENT 'hồ sơ ngoại hình 3D, các trường ở src/lib/machine/types.ts',
  still_image     VARCHAR(500) NULL COMMENT 'ảnh tĩnh của mô hình 3D, /media/image/...',
  is_published    BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order      INT NOT NULL DEFAULT 0,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_products_slug (slug),
  KEY ix_products_category (category_slug, is_published, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Mỗi dòng là một tình trạng máy của một model
CREATE TABLE IF NOT EXISTS product_variants (
  id               INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  product_id       INT UNSIGNED NOT NULL,
  sku              VARCHAR(64) NOT NULL,
  item_condition   ENUM('moi','sieu-luot','loai-a','loai-b') NOT NULL,
  price            BIGINT UNSIGNED NOT NULL,
  compare_at_price BIGINT UNSIGNED NULL,
  stock            INT UNSIGNED NULL COMMENT 'NULL = còn hàng, chưa chốt số lượng',
  is_clearance     BOOLEAN NOT NULL DEFAULT FALSE,
  images           JSON NOT NULL COMMENT 'mảng {src, alt}',
  inspection       JSON NOT NULL COMMENT 'mảng {label, note}',
  sort_order       INT NOT NULL DEFAULT 0,
  UNIQUE KEY uq_variants_sku (sku),
  UNIQUE KEY uq_variants_condition (product_id, item_condition),
  CONSTRAINT fk_variants_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS variant_store_stock (
  variant_id INT UNSIGNED NOT NULL,
  store_id   VARCHAR(40)  NOT NULL COMMENT 'id trong src/content/site.ts',
  qty        INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (variant_id, store_id),
  CONSTRAINT fk_store_stock_variant FOREIGN KEY (variant_id) REFERENCES product_variants (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Mỗi video là link YouTube (youtube_id) hoặc file tải lên (video_src)
CREATE TABLE IF NOT EXISTS product_videos (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  product_id  INT UNSIGNED NOT NULL,
  youtube_id  VARCHAR(20)  NULL,
  video_src   VARCHAR(500) NULL COMMENT '/media/video/...',
  poster      VARCHAR(500) NULL COMMENT 'ảnh bìa cho file tải lên',
  title       VARCHAR(160) NOT NULL,
  duration    VARCHAR(16)  NULL COMMENT 'ISO 8601, ví dụ PT2M45S',
  upload_date DATE NOT NULL,
  sort_order  INT NOT NULL DEFAULT 0,
  KEY ix_videos_product (product_id, sort_order),
  CONSTRAINT fk_videos_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- File tải lên ở trang quản trị: ảnh, mô hình 3D, video.
-- Nội dung file nằm trên ổ đĩa trong MEDIA_DIR (ngoài thư mục code để deploy lại không mất),
-- bảng này chỉ giữ thông tin. Web phát file tại /media/<path>.
CREATE TABLE IF NOT EXISTS media (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  kind          ENUM('image','model','video') NOT NULL,
  path          VARCHAR(255) NOT NULL COMMENT 'tương đối trong MEDIA_DIR, ví dụ video/2026/12/test-tai-ab12.mp4',
  mime          VARCHAR(100) NOT NULL,
  size_bytes    BIGINT UNSIGNED NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  created_at    DATETIME NOT NULL,
  UNIQUE KEY uq_media_path (path),
  KEY ix_media_kind (kind, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Banner quảng cáo tự chuyển ở đầu trang chủ
CREATE TABLE IF NOT EXISTS banners (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  title         VARCHAR(160) NOT NULL COMMENT 'mô tả ảnh cho người dùng trình đọc màn hình',
  image_desktop VARCHAR(500) NOT NULL COMMENT 'ảnh ngang, khuyên dùng 2400x800',
  image_mobile  VARCHAR(500) NULL COMMENT 'ảnh cho điện thoại, khuyên dùng 1080x1080; trống thì dùng ảnh ngang',
  link          VARCHAR(500) NULL COMMENT 'bấm banner thì tới đây, ví dụ /gia-thanh-ly',
  starts_at     DATETIME NULL,
  ends_at       DATETIME NULL,
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order    INT NOT NULL DEFAULT 0,
  KEY ix_banners_active (is_active, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS coupons (
  code         VARCHAR(32) NOT NULL PRIMARY KEY COMMENT 'viết hoa',
  type         ENUM('percent','amount') NOT NULL,
  value        BIGINT UNSIGNED NOT NULL,
  min_subtotal BIGINT UNSIGNED NOT NULL DEFAULT 0,
  expires_at   DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS orders (
  id               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  code             VARCHAR(20)  NOT NULL,
  status           ENUM('moi','da-xac-nhan','dang-giao','hoan-tat','da-huy') NOT NULL DEFAULT 'moi',
  customer_name    VARCHAR(100) NOT NULL,
  customer_phone   VARCHAR(15)  NOT NULL,
  address          VARCHAR(300) NULL,
  province         VARCHAR(60)  NOT NULL,
  note             VARCHAR(500) NULL,
  method           ENUM('delivery','pickup') NOT NULL,
  store_id         VARCHAR(40)  NULL,
  payment          ENUM('cod','bank') NOT NULL,
  invoice_company  VARCHAR(200) NULL,
  invoice_tax_code VARCHAR(14)  NULL,
  subtotal         BIGINT UNSIGNED NOT NULL,
  discount         BIGINT UNSIGNED NOT NULL DEFAULT 0,
  coupon_code      VARCHAR(32)  NULL,
  total            BIGINT UNSIGNED NOT NULL,
  created_at       DATETIME NOT NULL,
  UNIQUE KEY uq_orders_code (code),
  KEY ix_orders_phone (customer_phone),
  KEY ix_orders_status (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Chép lại tên và giá lúc đặt, nên sửa hay xoá sản phẩm không làm đổi đơn cũ
CREATE TABLE IF NOT EXISTS order_items (
  id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  order_id   BIGINT UNSIGNED NOT NULL,
  sku        VARCHAR(64)  NOT NULL,
  name       VARCHAR(200) NOT NULL,
  qty        INT UNSIGNED NOT NULL,
  unit_price BIGINT UNSIGNED NOT NULL,
  CONSTRAINT fk_items_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS quote_requests (
  id          CHAR(36) NOT NULL PRIMARY KEY,
  kind        ENUM('bao-gia','goi-lai','thu-mua','sua-chua') NOT NULL,
  status      ENUM('moi','da-goi','chot','bo') NOT NULL DEFAULT 'moi',
  phone       VARCHAR(15)   NOT NULL,
  name        VARCHAR(100)  NULL,
  phase       VARCHAR(20)   NULL,
  capacity    VARCHAR(60)   NULL,
  province    VARCHAR(60)   NULL,
  product_sku VARCHAR(64)   NULL,
  note        VARCHAR(1000) NULL,
  source      VARCHAR(500)  NULL COMMENT 'đường dẫn kèm gclid/utm',
  created_at  DATETIME NOT NULL,
  KEY ix_quotes_status (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Nhóm Telegram "viết bài": mỗi dòng là một máy kỹ thuật viên đăng (ảnh, video, ghi chú),
-- chờ Claude viết thành bài sản phẩm. Ảnh, video đã tải về MEDIA_DIR; items giữ đường dẫn /media/...
CREATE TABLE IF NOT EXISTS telegram_posts (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  chat_id        VARCHAR(32)  NOT NULL,
  author_id      VARCHAR(32)  NOT NULL,
  author_name    VARCHAR(120) NOT NULL,
  items          JSON NOT NULL COMMENT 'mảng {messageId, mediaGroupId, text, media: {kind, src} | null}',
  message_ids    JSON NOT NULL COMMENT 'mảng message_id, để tìm tin khi trả lời hoặc sửa',
  status         ENUM('moi','da-viet','bo') NOT NULL DEFAULT 'moi',
  product_slug   VARCHAR(160) NULL,
  created_at     DATETIME NOT NULL,
  updated_at     DATETIME NOT NULL,
  KEY ix_tg_author (chat_id, author_id, status, updated_at),
  KEY ix_tg_status (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

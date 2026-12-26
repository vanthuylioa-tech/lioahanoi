import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import mysql, { type Pool, type PoolConnection, type ResultSetHeader, type RowDataPacket } from "mysql2/promise";
import { oldProducts } from "@/content/redirects";
import { dimensionsFromBody } from "@/lib/dimensions";
import type {
  Banner,
  ConditionId,
  InboxPost,
  InboxStatus,
  Order,
  OrderStatus,
  Product,
  ProductVideo,
  QuoteStatus,
  StoredOrder,
  StoredQuote,
} from "@/lib/types";
import { StockConflictError, type MediaRecord, type Repositories } from "./types";

/**
 * MySQL 8 / MariaDB 10.6+. Kết nối bằng DATABASE_URL, hoặc DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME.
 * Trên Hostinger, host là 127.0.0.1 (không dùng "localhost": có thể ra IPv6 và bị từ chối).
 *
 * Lần đầu kết nối, web tự chạy db/schema.sql (bỏ qua bảng đã có). Sản phẩm thêm và sửa ở trang quản trị
 * hoặc qua API nội dung; database là nơi duy nhất giữ sản phẩm.
 */

export function mysqlConfigured() {
  return Boolean(process.env.DATABASE_URL || process.env.DB_HOST);
}

function createPool(): Pool {
  const common = {
    connectionLimit: 5,
    // Giờ lưu và đọc theo UTC; DATETIME trả về chuỗi để không lệch múi giờ
    timezone: "Z",
    dateStrings: true,
    decimalNumbers: true,
    charset: "utf8mb4_unicode_ci",
  } as const;
  if (process.env.DATABASE_URL) return mysql.createPool({ uri: process.env.DATABASE_URL, ...common });
  return mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ...common,
  });
}

// Giữ một pool qua các lần Next nạp lại module khi dev
const globalForDb = globalThis as unknown as { lioaPool?: Pool; lioaReady?: Promise<void> };

function pool() {
  globalForDb.lioaPool ??= createPool();
  return globalForDb.lioaPool;
}

async function ready() {
  globalForDb.lioaReady ??= migrate().catch((error) => {
    globalForDb.lioaReady = undefined;
    throw error;
  });
  await globalForDb.lioaReady;
  return pool();
}

// ---------- tạo bảng, nạp dữ liệu đầu ----------

async function schemaStatements() {
  const sql = await readFile(path.join(process.cwd(), "db/schema.sql"), "utf8");
  return sql
    .replace(/^\s*--.*$/gm, "")
    .split(/;\s*$/m)
    .map((s) => s.trim())
    .filter(Boolean);
}

async function migrate() {
  const conn = await pool().getConnection();
  try {
    for (const statement of await schemaStatements()) await conn.query(statement);
    await hideOldProducts(conn);
  } finally {
    conn.release();
  }
}

const json = (value: unknown) => JSON.stringify(value);

/** Ẩn sản phẩm đã bỏ: link của chúng chuyển hướng sang trang khác nên không được hiện trong danh sách */
async function hideOldProducts(conn: PoolConnection) {
  const slugs = Object.keys(oldProducts);
  if (slugs.length === 0) return;
  await conn.query("UPDATE products SET is_published = FALSE WHERE is_published AND slug IN (?)", [slugs]);
}

async function insertProduct(conn: PoolConnection, p: Product, sortOrder: number, published: boolean) {
  const [res] = await conn.execute<ResultSetHeader>(
    `INSERT INTO products (slug, name, short_name, headline, model, brand, series, category_slug, phase, kva,
       input_min, input_max, output_voltage, winding, dimensions, weight_kg, highlights, suitable_for, description,
       body, model_glb, model_usdz, spin_frames, interior_images, look, still_image, is_published, sort_order)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [
      p.slug, p.name, p.shortName, p.headline, p.model, p.brand, p.series, p.categorySlug, p.phase, p.kva,
      p.inputMin, p.inputMax, p.output, p.winding, p.dimensions, p.weightKg, json(p.highlights),
      json(p.suitableFor), p.description, json(p.body), p.model3d?.glb ?? null, p.model3d?.usdz ?? null,
      json(p.spinFrames), json(p.interiorImages), p.look ? json(p.look) : null, p.stillImage ?? null, published,
      sortOrder,
    ],
  );
  await insertVariants(conn, res.insertId, p);
  await replaceVideos(conn, res.insertId, p.videos);
}

async function insertVariants(conn: PoolConnection, productId: number, p: Product) {
  for (const [j, v] of p.variants.entries()) {
    const [res] = await conn.execute<ResultSetHeader>(
      `INSERT INTO product_variants (product_id, sku, item_condition, price, compare_at_price, stock, is_clearance,
         images, inspection, sort_order) VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [productId, v.sku, v.condition, v.price, v.compareAtPrice, v.stock, v.clearance, json(v.images), json(v.inspection), j],
    );
    for (const s of v.storeStock) {
      await conn.execute("INSERT INTO variant_store_stock (variant_id, store_id, qty) VALUES (?,?,?)", [
        res.insertId,
        s.storeId,
        s.qty,
      ]);
    }
  }
}

async function replaceVideos(conn: PoolConnection, productId: number, videos: ProductVideo[]) {
  await conn.execute("DELETE FROM product_videos WHERE product_id = ?", [productId]);
  for (const [k, v] of videos.entries()) {
    await conn.execute(
      `INSERT INTO product_videos (product_id, youtube_id, video_src, poster, title, duration, upload_date, sort_order)
       VALUES (?,?,?,?,?,?,?,?)`,
      [productId, v.youtubeId, v.src, v.poster, v.title, v.duration, v.uploadDate.slice(0, 10), k],
    );
  }
}

// ---------- đọc ----------

/** MariaDB trả cột JSON dạng chuỗi, MySQL trả sẵn object */
function parseJson<T>(value: unknown): T {
  return (typeof value === "string" ? JSON.parse(value) : value) as T;
}

const toIso = (value: string) => `${value.replace(" ", "T")}Z`;
const toDb = (iso: string) => iso.slice(0, 19).replace("T", " ");
const num = (value: unknown) => (value == null ? null : Number(value));

async function loadProducts(where: string, params: unknown[]) {
  const db = await ready();
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT * FROM products WHERE ${where} ORDER BY sort_order, id`,
    params,
  );
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id as number);
  const [[variants], [stock], [videos]] = await Promise.all([
    db.query<RowDataPacket[]>("SELECT * FROM product_variants WHERE product_id IN (?) ORDER BY sort_order, id", [ids]),
    db.query<RowDataPacket[]>(
      `SELECT s.* FROM variant_store_stock s JOIN product_variants v ON v.id = s.variant_id
       WHERE v.product_id IN (?) ORDER BY s.store_id`,
      [ids],
    ),
    db.query<RowDataPacket[]>("SELECT * FROM product_videos WHERE product_id IN (?) ORDER BY sort_order, id", [ids]),
  ]);

  return rows.map((r) => {
    const product: Product = {
      slug: r.slug,
      name: r.name,
      shortName: r.short_name,
      headline: r.headline,
      model: r.model,
      brand: r.brand,
      series: r.series,
      categorySlug: r.category_slug,
      phase: r.phase as Product["phase"],
      kva: num(r.kva),
      inputMin: r.input_min,
      inputMax: r.input_max,
      output: r.output_voltage,
      winding: r.winding,
      // Ô trống thì lấy số đo ghi trong bài, để bảng thông số và mô hình 3D đều có kích thước
      dimensions: r.dimensions || dimensionsFromBody(parseJson(r.body)),
      weightKg: num(r.weight_kg),
      highlights: parseJson(r.highlights),
      suitableFor: parseJson(r.suitable_for),
      description: r.description,
      body: parseJson(r.body),
      videos: videos
        .filter((v) => v.product_id === r.id)
        .map((v) => ({
          youtubeId: v.youtube_id,
          src: v.video_src,
          poster: v.poster,
          title: v.title,
          duration: v.duration,
          uploadDate: String(v.upload_date).slice(0, 10),
        })),
      model3d: r.model_glb ? { glb: r.model_glb, usdz: r.model_usdz } : null,
      spinFrames: parseJson(r.spin_frames),
      interiorImages: parseJson(r.interior_images),
      look: r.look ? parseJson(r.look) : null,
      stillImage: r.still_image ?? null,
      updatedAt: toIso(r.updated_at),
      variants: variants
        .filter((v) => v.product_id === r.id)
        .map((v) => ({
          sku: v.sku,
          condition: v.item_condition as ConditionId,
          price: Number(v.price),
          compareAtPrice: num(v.compare_at_price),
          stock: num(v.stock),
          clearance: Boolean(v.is_clearance),
          storeStock: stock.filter((s) => s.variant_id === v.id).map((s) => ({ storeId: s.store_id, qty: s.qty })),
          images: parseJson(v.images),
          inspection: parseJson(v.inspection),
        })),
    };
    return { product, published: Boolean(r.is_published) };
  });
}

async function loadOrders(limit: number): Promise<StoredOrder[]> {
  const db = await ready();
  const [orders] = await db.query<RowDataPacket[]>("SELECT * FROM orders ORDER BY created_at DESC, id DESC LIMIT ?", [
    limit,
  ]);
  if (orders.length === 0) return [];
  const [items] = await db.query<RowDataPacket[]>("SELECT * FROM order_items WHERE order_id IN (?) ORDER BY id", [
    orders.map((o) => o.id),
  ]);
  return orders.map((o) => ({
    code: o.code,
    status: o.status as OrderStatus,
    createdAt: toIso(o.created_at),
    customer: { name: o.customer_name, phone: o.customer_phone, address: o.address, province: o.province, note: o.note },
    fulfilment: { method: o.method, storeId: o.store_id },
    payment: o.payment,
    invoice: o.invoice_company ? { companyName: o.invoice_company, taxCode: o.invoice_tax_code } : null,
    lines: items
      .filter((i) => i.order_id === o.id)
      .map((i) => ({ sku: i.sku, name: i.name, qty: i.qty, unitPrice: Number(i.unit_price) })),
    subtotal: Number(o.subtotal),
    discount: Number(o.discount),
    coupon: o.coupon_code,
    total: Number(o.total),
  }));
}

// ---------- ghi ----------

async function transaction<T>(work: (conn: PoolConnection) => Promise<T>) {
  const conn = await (await ready()).getConnection();
  try {
    await conn.beginTransaction();
    const result = await work(conn);
    await conn.commit();
    return result;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

async function createOrder(order: Order) {
  await transaction(async (conn) => {
    for (const line of order.lines) {
      // stock NULL = chưa chốt số lượng: giữ nguyên NULL. Có số thì chỉ trừ khi còn đủ.
      const [res] = await conn.execute<ResultSetHeader>(
        `UPDATE product_variants v JOIN products p ON p.id = v.product_id
         SET v.stock = v.stock - ?
         WHERE v.sku = ? AND p.is_published AND (v.stock IS NULL OR v.stock >= ?)`,
        [line.qty, line.sku, line.qty],
      );
      if (res.affectedRows === 0) throw new StockConflictError(line.sku);
    }
    const [res] = await conn.execute<ResultSetHeader>(
      `INSERT INTO orders (code, customer_name, customer_phone, address, province, note, method, store_id, payment,
         invoice_company, invoice_tax_code, subtotal, discount, coupon_code, total, created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        order.code, order.customer.name, order.customer.phone, order.customer.address, order.customer.province,
        order.customer.note, order.fulfilment.method, order.fulfilment.storeId, order.payment,
        order.invoice?.companyName ?? null, order.invoice?.taxCode ?? null, order.subtotal, order.discount,
        order.coupon, order.total, toDb(order.createdAt),
      ],
    );
    for (const line of order.lines) {
      await conn.execute("INSERT INTO order_items (order_id, sku, name, qty, unit_price) VALUES (?,?,?,?,?)", [
        res.insertId,
        line.sku,
        line.name,
        line.qty,
        line.unitPrice,
      ]);
    }
  });
}

async function setOrderStatus(code: string, status: OrderStatus) {
  await transaction(async (conn) => {
    const [rows] = await conn.execute<RowDataPacket[]>("SELECT id, status FROM orders WHERE code = ? FOR UPDATE", [code]);
    const order = rows[0];
    if (!order) throw new Error(`Không có đơn ${code}`);
    if (order.status === status) return;
    if (order.status === "da-huy") throw new Error("Đơn đã huỷ không mở lại được. Hãy tạo đơn mới.");
    if (status === "da-huy") {
      // Trả lại hàng vào kho; máy chưa chốt số lượng (NULL) thì giữ nguyên
      await conn.execute(
        `UPDATE product_variants v JOIN order_items i ON i.sku = v.sku
         SET v.stock = v.stock + i.qty WHERE i.order_id = ? AND v.stock IS NOT NULL`,
        [order.id],
      );
    }
    await conn.execute("UPDATE orders SET status = ? WHERE id = ?", [status, order.id]);
  });
}

async function productId(conn: PoolConnection, slug: string) {
  const [rows] = await conn.execute<RowDataPacket[]>("SELECT id FROM products WHERE slug = ? FOR UPDATE", [slug]);
  if (!rows[0]) throw new Error(`Không có sản phẩm ${slug}`);
  return rows[0].id as number;
}

function bannerRow(r: RowDataPacket): Banner {
  return {
    id: r.id,
    title: r.title,
    imageDesktop: r.image_desktop,
    imageMobile: r.image_mobile,
    link: r.link,
    startsAt: r.starts_at ? toIso(r.starts_at) : null,
    endsAt: r.ends_at ? toIso(r.ends_at) : null,
    active: Boolean(r.is_active),
    sortOrder: r.sort_order,
  };
}

function mediaRow(r: RowDataPacket): MediaRecord {
  return {
    id: r.id,
    kind: r.kind,
    path: r.path,
    mime: r.mime,
    sizeBytes: Number(r.size_bytes),
    originalName: r.original_name,
    createdAt: toIso(r.created_at),
  };
}

function inboxRow(r: RowDataPacket): InboxPost {
  return {
    id: r.id,
    chatId: r.chat_id,
    authorId: r.author_id,
    authorName: r.author_name,
    items: parseJson(r.items),
    status: r.status as InboxStatus,
    productSlug: r.product_slug,
    createdAt: toIso(r.created_at),
    updatedAt: toIso(r.updated_at),
  };
}

async function inboxOne(where: string, params: unknown[]) {
  const db = await ready();
  const [rows] = await db.query<RowDataPacket[]>(`SELECT * FROM telegram_posts WHERE ${where} LIMIT 1`, params);
  return rows[0] ? inboxRow(rows[0]) : null;
}

/** Trùng slug hoặc SKU: báo lỗi dễ hiểu thay vì lỗi SQL */
function duplicateError(error: unknown) {
  if ((error as { code?: string })?.code !== "ER_DUP_ENTRY") return error;
  const message = String((error as Error).message);
  return new Error(message.includes("slug") ? "Đã có sản phẩm trùng slug" : "Đã có sản phẩm trùng mã SKU");
}

export const mysqlRepositories: Repositories = {
  catalog: {
    listProducts: async () => (await loadProducts("is_published", [])).map((p) => p.product),
    getProduct: async (slug) => (await loadProducts("is_published AND slug = ?", [slug]))[0]?.product ?? null,
  },
  orders: { create: createOrder },
  quotes: {
    create: async (q) => {
      const db = await ready();
      await db.execute(
        `INSERT INTO quote_requests (id, kind, phone, name, phase, capacity, province, product_sku, note, source, created_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
        [q.id, q.kind, q.phone, q.name, q.phase, q.capacity, q.province, q.productSku, q.note, q.source, toDb(q.createdAt)],
      );
    },
  },
  coupons: {
    findByCode: async (code) => {
      const db = await ready();
      const [rows] = await db.execute<RowDataPacket[]>("SELECT * FROM coupons WHERE code = ?", [code]);
      const c = rows[0];
      if (!c) return null;
      return {
        code: c.code,
        type: c.type,
        value: Number(c.value),
        minSubtotal: Number(c.min_subtotal),
        expiresAt: c.expires_at ? toIso(c.expires_at) : null,
      };
    },
  },
  banners: {
    listLive: async (now = new Date()) => {
      const db = await ready();
      const t = toDb(now.toISOString());
      const [rows] = await db.query<RowDataPacket[]>(
        `SELECT * FROM banners WHERE is_active AND (starts_at IS NULL OR starts_at <= ?)
         AND (ends_at IS NULL OR ends_at > ?) ORDER BY sort_order, id`,
        [t, t],
      );
      return rows.map(bannerRow);
    },
  },
  admin: {
    writable: true,
    listOrders: (limit = 200) => loadOrders(limit),
    setOrderStatus,
    listQuotes: async (limit = 200) => {
      const db = await ready();
      const [rows] = await db.query<RowDataPacket[]>("SELECT * FROM quote_requests ORDER BY created_at DESC LIMIT ?", [
        limit,
      ]);
      return rows.map(
        (r): StoredQuote => ({
          id: r.id,
          status: r.status as QuoteStatus,
          createdAt: toIso(r.created_at),
          kind: r.kind,
          phone: r.phone,
          name: r.name,
          phase: r.phase,
          capacity: r.capacity,
          province: r.province,
          productSku: r.product_sku,
          note: r.note,
          source: r.source,
        }),
      );
    },
    setQuoteStatus: async (id, status) => {
      const db = await ready();
      await db.execute("UPDATE quote_requests SET status = ? WHERE id = ?", [status, id]);
    },
    listAllProducts: () => loadProducts("TRUE", []),
    getProductForEdit: async (slug) => (await loadProducts("slug = ?", [slug]))[0] ?? null,
    updateVariant: async (sku, u) => {
      const db = await ready();
      const [res] = await db.execute<ResultSetHeader>(
        `UPDATE product_variants SET price = ?, compare_at_price = ?${u.images ? ", images = ?" : ""}${u.stock ? ", stock = ?" : ""}
         WHERE sku = ?${u.stock ? " AND stock <=> ?" : ""}`,
        [
          u.price, u.compareAtPrice, ...(u.images ? [json(u.images)] : []),
          ...(u.stock ? [u.stock.to, sku, u.stock.from] : [sku]),
        ],
      );
      if (res.affectedRows === 0) {
        const [rows] = await db.execute<RowDataPacket[]>("SELECT stock FROM product_variants WHERE sku = ?", [sku]);
        if (!rows[0]) throw new Error(`Không có mã ${sku}`);
        throw new Error(`Chưa lưu: tồn kho ${sku} vừa đổi thành ${rows[0].stock ?? "trống"}. Tải lại trang rồi sửa lại.`);
      }
      // Đổi giá, tồn kho là trang sản phẩm đổi: cập nhật lastmod trong sitemap
      if (res.changedRows > 0) {
        await db.execute(
          "UPDATE products p JOIN product_variants v ON v.product_id = p.id SET p.updated_at = UTC_TIMESTAMP() WHERE v.sku = ?",
          [sku],
        );
      }
    },
    updateProductContent: (slug, u) =>
      transaction(async (conn) => {
        const id = await productId(conn, slug);
        await conn.execute(
          `UPDATE products SET name = ?, short_name = ?, headline = ?, description = ?, body = ?, highlights = ?,
             suitable_for = ?, model_glb = ?, model_usdz = ?, spin_frames = ?, interior_images = ?,
             updated_at = UTC_TIMESTAMP() WHERE id = ?`,
          [
            u.name, u.shortName, u.headline, u.description, json(u.body), json(u.highlights), json(u.suitableFor),
            u.model3d?.glb ?? null, u.model3d?.usdz ?? null, json(u.spinFrames), json(u.interiorImages), id,
          ],
        );
        await replaceVideos(conn, id, u.videos);
      }),
    setProductPublished: async (slug, published) => {
      const db = await ready();
      await db.execute("UPDATE products SET is_published = ? WHERE slug = ?", [published, slug]);
    },
    addMedia: async (m) => {
      const db = await ready();
      const [res] = await db.execute<ResultSetHeader>(
        "INSERT INTO media (kind, path, mime, size_bytes, original_name, created_at) VALUES (?,?,?,?,?,?)",
        [m.kind, m.path, m.mime, m.sizeBytes, m.originalName, toDb(m.createdAt)],
      );
      return { ...m, id: res.insertId };
    },
    listMedia: async (kind, limit = 200) => {
      const db = await ready();
      const [rows] = kind
        ? await db.query<RowDataPacket[]>("SELECT * FROM media WHERE kind = ? ORDER BY id DESC LIMIT ?", [kind, limit])
        : await db.query<RowDataPacket[]>("SELECT * FROM media ORDER BY id DESC LIMIT ?", [limit]);
      return rows.map(mediaRow);
    },
    listBanners: async () => {
      const db = await ready();
      const [rows] = await db.query<RowDataPacket[]>("SELECT * FROM banners ORDER BY sort_order, id");
      return rows.map(bannerRow);
    },
    saveBanner: async (b) => {
      const db = await ready();
      const values = [
        b.title, b.imageDesktop, b.imageMobile, b.link, b.startsAt && toDb(b.startsAt), b.endsAt && toDb(b.endsAt),
        b.active, b.sortOrder,
      ];
      if (b.id == null) {
        await db.execute(
          `INSERT INTO banners (title, image_desktop, image_mobile, link, starts_at, ends_at, is_active, sort_order)
           VALUES (?,?,?,?,?,?,?,?)`,
          values,
        );
      } else {
        await db.execute(
          `UPDATE banners SET title = ?, image_desktop = ?, image_mobile = ?, link = ?, starts_at = ?, ends_at = ?,
             is_active = ?, sort_order = ? WHERE id = ?`,
          [...values, b.id],
        );
      }
    },
    deleteBanner: async (id) => {
      const db = await ready();
      await db.execute("DELETE FROM banners WHERE id = ?", [id]);
    },
    createProduct: async (product, published) => {
      try {
        await transaction(async (conn) => {
          // Máy mới đứng đầu danh sách
          const [rows] = await conn.query<RowDataPacket[]>("SELECT COALESCE(MIN(sort_order), 0) - 1 AS s FROM products");
          await insertProduct(conn, product, Number(rows[0].s), published);
        });
      } catch (error) {
        throw duplicateError(error);
      }
    },
    updateProductMedia: (slug, u) =>
      transaction(async (conn) => {
        const id = await productId(conn, slug);
        const text = { headline: u.headline, description: u.description, body: u.body && json(u.body) };
        for (const [column, value] of Object.entries(text)) {
          if (value === undefined) continue;
          await conn.execute(`UPDATE products SET ${column} = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?`, [value, id]);
        }
        if (u.look !== undefined) {
          await conn.execute("UPDATE products SET look = ? WHERE id = ?", [u.look ? json(u.look) : null, id]);
        }
        if (u.stillImage !== undefined) {
          await conn.execute("UPDATE products SET still_image = ? WHERE id = ?", [u.stillImage, id]);
        }
        if (u.introVideo) {
          const v = u.introVideo;
          await conn.execute("DELETE FROM product_videos WHERE product_id = ? AND title = ?", [id, v.title]);
          const [rows] = await conn.query<RowDataPacket[]>(
            "SELECT COALESCE(MAX(sort_order), -1) + 1 AS s FROM product_videos WHERE product_id = ?",
            [id],
          );
          await conn.execute(
            `INSERT INTO product_videos (product_id, youtube_id, video_src, poster, title, duration, upload_date, sort_order)
             VALUES (?,?,?,?,?,?,?,?)`,
            [id, null, v.src, v.poster, v.title, v.duration, v.uploadDate.slice(0, 10), Number(rows[0].s)],
          );
        }
        for (const [sku, images] of Object.entries(u.variantImages ?? {})) {
          const [res] = await conn.execute<ResultSetHeader>(
            "UPDATE product_variants SET images = ? WHERE product_id = ? AND sku = ?",
            [json(images), id, sku],
          );
          if (res.affectedRows === 0) throw new Error(`Máy ${slug} không có loại ${sku}`);
        }
        for (const [sku, price] of Object.entries(u.variantPrices ?? {})) {
          const [res] = await conn.execute<ResultSetHeader>(
            `UPDATE product_variants SET price = ?, compare_at_price = IF(compare_at_price > ?, compare_at_price, NULL)
             WHERE product_id = ? AND sku = ?`,
            [price, price, id, sku],
          );
          if (res.affectedRows === 0) throw new Error(`Máy ${slug} không có loại ${sku}`);
        }
      }),
  },
  inbox: {
    list: async (status, limit = 200) => {
      const db = await ready();
      const [rows] = status
        ? await db.query<RowDataPacket[]>(
            "SELECT * FROM telegram_posts WHERE status = ? ORDER BY created_at DESC, id DESC LIMIT ?",
            [status, limit],
          )
        : await db.query<RowDataPacket[]>("SELECT * FROM telegram_posts ORDER BY created_at DESC, id DESC LIMIT ?", [
            limit,
          ]);
      return rows.map(inboxRow);
    },
    get: (id) => inboxOne("id = ?", [id]),
    findByMediaGroup: async (chatId, mediaGroupId) => {
      // Lọc trong code: hàm JSON của MySQL và MariaDB so khớp object trong mảng khác nhau
      const db = await ready();
      const [rows] = await db.query<RowDataPacket[]>(
        "SELECT * FROM telegram_posts WHERE chat_id = ? AND updated_at >= ? ORDER BY id DESC LIMIT 100",
        [chatId, toDb(new Date(Date.now() - 24 * 3600_000).toISOString())],
      );
      return rows.map(inboxRow).find((p) => p.items.some((i) => i.mediaGroupId === mediaGroupId)) ?? null;
    },
    findByMessage: (chatId, messageId) =>
      inboxOne("chat_id = ? AND JSON_CONTAINS(message_ids, ?) ORDER BY id DESC", [chatId, String(messageId)]),
    findRecentByAuthor: (chatId, authorId, since) =>
      inboxOne("chat_id = ? AND author_id = ? AND status = 'moi' AND updated_at >= ? ORDER BY updated_at DESC, id DESC", [
        chatId,
        authorId,
        toDb(since),
      ]),
    create: async (post) => {
      const db = await ready();
      const [res] = await db.execute<ResultSetHeader>(
        `INSERT INTO telegram_posts (chat_id, author_id, author_name, items, message_ids, status, product_slug,
           created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?)`,
        [
          post.chatId, post.authorId, post.authorName, json(post.items),
          json(post.items.map((i) => i.messageId)), post.status, post.productSlug, toDb(post.createdAt),
          toDb(post.updatedAt),
        ],
      );
      return { ...post, id: res.insertId };
    },
    saveItems: async (id, items, updatedAt) => {
      const db = await ready();
      await db.execute("UPDATE telegram_posts SET items = ?, message_ids = ?, updated_at = ? WHERE id = ?", [
        json(items),
        json(items.map((i) => i.messageId)),
        toDb(updatedAt),
        id,
      ]);
    },
    setStatus: async (id, status, productSlug) => {
      const db = await ready();
      const [res] =
        productSlug === undefined
          ? await db.execute<ResultSetHeader>("UPDATE telegram_posts SET status = ? WHERE id = ?", [status, id])
          : await db.execute<ResultSetHeader>("UPDATE telegram_posts SET status = ?, product_slug = ? WHERE id = ?", [
              status,
              productSlug,
              id,
            ]);
      if (res.affectedRows === 0) throw new Error(`Không có tin ${id}`);
    },
  },
};

/** Đóng kết nối (dùng trong script và test) */
export async function closePool() {
  await globalForDb.lioaPool?.end();
  globalForDb.lioaPool = undefined;
  globalForDb.lioaReady = undefined;
}

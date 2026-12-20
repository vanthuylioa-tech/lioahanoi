/**
 * Đọc sản phẩm WooCommerce cũ, trả về dạng chung `WpProduct`.
 *
 *  - fromDatabase: đọc thẳng MySQL của WordPress (cả sản phẩm nháp, riêng tư), chỉ SELECT, không sửa gì.
 *  - fromStoreApi: đọc API công khai wc/store/v1 (chỉ sản phẩm đang hiện), dùng khi chưa nối được database.
 */
import mysql, { type RowDataPacket } from "mysql2/promise";
import type { WpImage, WpProduct } from "./map";

const UA = "Mozilla/5.0 (compatible; lioahanoi-migrate)";
const num = (v: unknown) => (v === null || v === undefined || v === "" ? null : Number(v));

// ---------- MySQL của WordPress ----------

export function wordpressDbConfigured() {
  return Boolean(process.env.WP_DATABASE_URL || process.env.WP_DB_HOST);
}

function connect() {
  const common = { charset: "utf8mb4_unicode_ci", dateStrings: true } as const;
  if (process.env.WP_DATABASE_URL) return mysql.createConnection({ uri: process.env.WP_DATABASE_URL, ...common });
  return mysql.createConnection({
    host: process.env.WP_DB_HOST,
    port: Number(process.env.WP_DB_PORT || 3306),
    user: process.env.WP_DB_USER,
    password: process.env.WP_DB_PASSWORD,
    database: process.env.WP_DB_NAME,
    ...common,
  });
}

/** Tiền tố bảng: WP_TABLE_PREFIX, không đặt thì tìm bảng *_options có cột option_name (Hostinger hay đặt wp_xxxx_) */
async function tablePrefix(db: mysql.Connection) {
  if (process.env.WP_TABLE_PREFIX) return process.env.WP_TABLE_PREFIX;
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT TABLE_NAME AS t FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND COLUMN_NAME = 'option_name' AND TABLE_NAME LIKE '%options'`,
  );
  const prefixes = rows.map((r) => String(r.t).slice(0, -"options".length));
  if (prefixes.length === 1) return prefixes[0];
  if (prefixes.length === 0) throw new Error("Không thấy bảng WordPress (…options) trong database này");
  throw new Error(`Database có nhiều bộ bảng WordPress (${prefixes.join(", ")}), đặt WP_TABLE_PREFIX`);
}

async function tableExists(db: mysql.Connection, name: string) {
  const [rows] = await db.query<RowDataPacket[]>(
    "SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?",
    [name],
  );
  return rows.length > 0;
}

export async function fromDatabase() {
  const db = await connect();
  try {
    const p = await tablePrefix(db);
    const [options] = await db.query<RowDataPacket[]>(
      `SELECT option_name, option_value FROM \`${p}options\` WHERE option_name IN ('siteurl','home','upload_url_path')`,
    );
    const option = (name: string) => options.find((o) => o.option_name === name)?.option_value as string | undefined;
    // siteurl có thể là tên miền chưa trỏ về host (lioahanoi.com lúc chuyển): WP_URL để tải ảnh từ tên miền tạm
    const siteUrl = (process.env.WP_URL || option("siteurl") || option("home") || "").replace(/\/$/, "");
    const uploadsUrl = (option("upload_url_path") && !process.env.WP_URL ? option("upload_url_path")! : `${siteUrl}/wp-content/uploads`).replace(/\/$/, "");

    const [posts] = await db.query<RowDataPacket[]>(
      `SELECT ID, post_title, post_name, post_content, post_excerpt, post_status, post_date
       FROM \`${p}posts\` WHERE post_type = 'product' AND post_status IN ('publish','private','draft','pending','future')
       ORDER BY post_date, ID`,
    );
    const ids = posts.map((r) => Number(r.ID));
    if (ids.length === 0) return { products: [] as WpProduct[], siteUrl, report: await report(db, p) };

    const [meta] = await db.query<RowDataPacket[]>(
      `SELECT post_id, meta_key, meta_value FROM \`${p}postmeta\` WHERE post_id IN (?) AND meta_key IN
       ('_sku','_price','_regular_price','_sale_price','_stock','_stock_status','_manage_stock','_thumbnail_id','_product_image_gallery')`,
      [ids],
    );
    const metaOf = new Map<number, Record<string, string>>();
    for (const m of meta) {
      const id = Number(m.post_id);
      metaOf.set(id, { ...metaOf.get(id), [m.meta_key]: m.meta_value ?? "" });
    }

    const [terms] = await db.query<RowDataPacket[]>(
      `SELECT tr.object_id, tt.taxonomy, t.slug FROM \`${p}term_relationships\` tr
       JOIN \`${p}term_taxonomy\` tt ON tt.term_taxonomy_id = tr.term_taxonomy_id
       JOIN \`${p}terms\` t ON t.term_id = tt.term_id
       WHERE tr.object_id IN (?) AND tt.taxonomy IN ('product_cat','product_type')`,
      [ids],
    );

    // Ảnh đại diện rồi tới thư viện ảnh, giữ thứ tự như trên web cũ
    const imageIds = new Map<number, number[]>();
    for (const id of ids) {
      const m = metaOf.get(id) ?? {};
      const list = [m._thumbnail_id, ...(m._product_image_gallery ?? "").split(",")]
        .map((v) => Number(v))
        .filter((v) => Number.isInteger(v) && v > 0);
      imageIds.set(id, [...new Set(list)]);
    }
    const allImageIds = [...new Set([...imageIds.values()].flat())];
    const images = new Map<number, WpImage>();
    if (allImageIds.length) {
      const [rows] = await db.query<RowDataPacket[]>(
        `SELECT a.ID, a.guid, a.post_title, f.meta_value AS file, alt.meta_value AS alt FROM \`${p}posts\` a
         LEFT JOIN \`${p}postmeta\` f ON f.post_id = a.ID AND f.meta_key = '_wp_attached_file'
         LEFT JOIN \`${p}postmeta\` alt ON alt.post_id = a.ID AND alt.meta_key = '_wp_attachment_image_alt'
         WHERE a.ID IN (?) AND a.post_type = 'attachment'`,
        [allImageIds],
      );
      for (const r of rows) {
        const file = (r.file as string | null) ?? "";
        const url = /^https?:\/\//.test(file) ? file : file ? `${uploadsUrl}/${file}` : (r.guid as string);
        if (url) images.set(Number(r.ID), { id: Number(r.ID), url, alt: (r.alt as string) || (r.post_title as string) || "" });
      }
    }

    const products = posts.map((r): WpProduct => {
      const id = Number(r.ID);
      const m = metaOf.get(id) ?? {};
      const mine = terms.filter((t) => Number(t.object_id) === id);
      const regular = num(m._regular_price);
      const price = num(m._price) ?? num(m._sale_price) ?? regular;
      return {
        id,
        name: r.post_title,
        slug: r.post_name || String(id),
        status: r.post_status,
        type: mine.find((t) => t.taxonomy === "product_type")?.slug ?? "simple",
        date: r.post_date,
        description: r.post_content ?? "",
        shortDescription: r.post_excerpt ?? "",
        sku: m._sku || null,
        price,
        regularPrice: regular,
        stockStatus: (m._stock_status as WpProduct["stockStatus"]) || "instock",
        stock: m._manage_stock === "yes" ? num(m._stock) : null,
        categories: mine.filter((t) => t.taxonomy === "product_cat").map((t) => t.slug as string),
        images: (imageIds.get(id) ?? []).map((i) => images.get(i)).filter((i): i is WpImage => !!i),
      };
    });
    return { products, siteUrl, report: await report(db, p) };
  } finally {
    await db.end();
  }
}

/** Đếm dữ liệu khác trong WordPress (không chuyển) để người chạy biết còn gì */
async function report(db: mysql.Connection, p: string) {
  const count = async (sql: string) => {
    const [rows] = await db.query<RowDataPacket[]>(sql);
    return Number(rows[0]?.n ?? 0);
  };
  const lines: string[] = [];
  const legacyOrders = await count(`SELECT COUNT(*) n FROM \`${p}posts\` WHERE post_type = 'shop_order'`);
  const hposOrders = (await tableExists(db, `${p}wc_orders`))
    ? await count(`SELECT COUNT(*) n FROM \`${p}wc_orders\` WHERE type = 'shop_order'`)
    : 0;
  lines.push(`Đơn hàng WooCommerce: ${Math.max(legacyOrders, hposOrders)}`);
  lines.push(`Bài viết (post): ${await count(`SELECT COUNT(*) n FROM \`${p}posts\` WHERE post_type = 'post' AND post_status = 'publish'`)}`);
  lines.push(`Trang (page): ${await count(`SELECT COUNT(*) n FROM \`${p}posts\` WHERE post_type = 'page' AND post_status = 'publish'`)}`);
  lines.push(`Sản phẩm trong thùng rác (bỏ qua): ${await count(`SELECT COUNT(*) n FROM \`${p}posts\` WHERE post_type = 'product' AND post_status = 'trash'`)}`);
  return lines;
}

// ---------- Store API công khai ----------

interface StoreProduct {
  id: number;
  name: string;
  slug: string;
  type: string;
  sku: string;
  short_description: string;
  description: string;
  prices: { price: string; regular_price: string; sale_price: string; currency_minor_unit: number };
  images: { id: number; src: string; alt: string; name: string }[];
  categories: { slug: string }[];
  is_in_stock: boolean;
  low_stock_remaining: number | null;
}

export async function fromStoreApi(baseUrl: string) {
  const base = baseUrl.replace(/\/$/, "");
  const all: StoreProduct[] = [];
  for (let page = 1; ; page++) {
    const url = `${base}/?rest_route=/wc/store/v1/products&per_page=100&page=${page}`;
    const res = await fetch(url, { headers: { "User-Agent": UA } });
    if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
    const batch = (await res.json()) as StoreProduct[];
    all.push(...batch);
    if (batch.length < 100) break;
  }
  const money = (v: string, unit: number) => (v ? Math.round(Number(v) / 10 ** unit) : null);
  const products = all.reverse().map(
    (s): WpProduct => ({
      id: s.id,
      name: s.name,
      slug: s.slug,
      status: "publish",
      type: s.type,
      date: "",
      description: s.description,
      shortDescription: s.short_description,
      sku: s.sku || null,
      price: money(s.prices.price, s.prices.currency_minor_unit),
      regularPrice: money(s.prices.regular_price, s.prices.currency_minor_unit),
      stockStatus: s.is_in_stock ? "instock" : "outofstock",
      stock: s.low_stock_remaining,
      categories: s.categories.map((c) => c.slug),
      images: s.images.map((i) => ({ id: i.id, url: i.src, alt: i.alt || i.name })),
    }),
  );
  return { products, siteUrl: base, report: ["Store API chỉ thấy sản phẩm đang hiện; đơn hàng, nháp không đọc được"] };
}

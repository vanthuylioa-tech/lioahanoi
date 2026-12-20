/**
 * Chuyển sản phẩm từ WordPress/WooCommerce cũ của lioahanoi.com sang web mới.
 *
 *   npm run migrate:wp -- --thu        chạy thử: đọc, đổi dữ liệu, kiểm tra, ghi báo cáo; không tải gì lên
 *   npm run migrate:wp                 chuyển thật
 *   npm run migrate:wp -- --nguon=api  đọc API công khai của web cũ thay vì MySQL (chỉ sản phẩm đang hiện)
 *   npm run migrate:wp -- --an         thêm tất cả ở dạng ẩn để duyệt trong /quan-tri/san-pham rồi mới bật
 *
 * Đọc (biến trong .env.local):
 *   WP_DB_HOST, WP_DB_PORT, WP_DB_USER, WP_DB_PASSWORD, WP_DB_NAME  (hoặc WP_DATABASE_URL)
 *   WP_TABLE_PREFIX  không bắt buộc, tự tìm
 *   WP_URL           địa chỉ đang mở được của web cũ, để tải ảnh (siteurl trong database có thể chưa trỏ DNS)
 * Ghi qua API nội dung của web mới (giống Claude viết bài), nên database mới và thư mục ảnh không cần mở ra ngoài:
 *   CONTENT_API_URL, CONTENT_API_KEY
 *
 * Mỗi sản phẩm cũ thành một sản phẩm mới giữ slug cũ (đã làm sạch) và SKU SP<id cũ>, nên link
 * /?product=<slug> cũ chuyển 301 đúng trang. Ảnh tải về, nén WebP và lưu vào thư mục ảnh của web mới.
 * Sản phẩm đã có trên web mới (trùng slug) thì bỏ qua: chạy lại sau khi lỗi giữa chừng là an toàn.
 * Không sửa gì trên WordPress (chỉ SELECT).
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { newProductSchema } from "../src/lib/schemas";
import type { ProductImage } from "../src/lib/types";
import { clean, toProduct, type NewProduct, type WpImage, type WpProduct } from "./wordpress/map";
import { fromDatabase, fromStoreApi, wordpressDbConfigured } from "./wordpress/source";

const args = process.argv.slice(2);
const dryRun = args.includes("--thu");
const hidden = args.includes("--an");
const source = args.find((a) => a.startsWith("--nguon="))?.slice("--nguon=".length) ?? "db";
const ROOT = path.resolve(import.meta.dirname, "..");
const REPORT = path.join(ROOT, ".data/migrate-wordpress.json");
const UA = "Mozilla/5.0 (compatible; lioahanoi-migrate)";

const apiUrl = (process.env.CONTENT_API_URL || "").replace(/\/$/, "");
const apiKey = process.env.CONTENT_API_KEY || "";

async function api<T>(pathname: string, init: RequestInit = {}): Promise<{ status: number; data: T | null; error?: string }> {
  const res = await fetch(`${apiUrl}${pathname}`, {
    ...init,
    headers: { Authorization: `Bearer ${apiKey}`, ...init.headers },
  });
  const body = (await res.json().catch(() => null)) as { ok: boolean; data?: T; error?: string; fieldErrors?: unknown } | null;
  if (body?.ok) return { status: res.status, data: body.data ?? null };
  const detail = body?.fieldErrors ? ` ${JSON.stringify(body.fieldErrors)}` : "";
  return { status: res.status, data: null, error: `${body?.error ?? `HTTP ${res.status}`}${detail}` };
}

async function load() {
  if (source === "api") {
    const base = process.env.WP_URL;
    if (!base) throw new Error("Đặt WP_URL (địa chỉ web WordPress đang mở được) để đọc API công khai");
    return fromStoreApi(base);
  }
  if (!wordpressDbConfigured()) {
    throw new Error(
      "Chưa có thông tin MySQL của WordPress: đặt WP_DB_HOST, WP_DB_USER, WP_DB_PASSWORD, WP_DB_NAME trong .env.local " +
        "(hoặc chạy --nguon=api để đọc API công khai).",
    );
  }
  return fromDatabase();
}

/** Tải ảnh cũ về rồi đẩy lên thư mục ảnh của web mới; trả về đường dẫn /media/… */
async function uploadImage(image: WpImage, slug: string): Promise<string> {
  const res = await fetch(image.url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`Không tải được ảnh ${image.url}: HTTP ${res.status}`);
  const ext = (path.extname(new URL(image.url).pathname).slice(1).toLowerCase() || "jpg").replace("jpeg", "jpg");
  const name = `${slug.slice(0, 60).replace(/-+$/, "")}-${image.id}.${ext}`;
  const saved = await api<{ url: string }>(`/api/content/media?name=${encodeURIComponent(name)}`, {
    method: "PUT",
    body: Buffer.from(await res.arrayBuffer()),
  });
  if (!saved.data) throw new Error(`Không lưu được ảnh ${image.url}: ${saved.error}`);
  return saved.data.url;
}

function imagesFor(wp: WpProduct, alt: string, urls: string[]): ProductImage[] {
  return urls.map((src, i) => ({ src, alt: clean(wp.images[i]?.alt ?? "") || alt }));
}

async function main() {
  if (!dryRun && (!apiUrl || apiKey.length < 24)) {
    throw new Error("Đặt CONTENT_API_URL (ví dụ https://lioahanoi.com) và CONTENT_API_KEY của web mới trong .env.local");
  }
  const { products: wpProducts, siteUrl, report } = await load();
  console.log(`Đọc được ${wpProducts.length} sản phẩm từ ${source === "api" ? "API" : "MySQL"} của ${siteUrl}`);
  for (const line of report) console.log(`  ${line}`);

  // Kiểm tra trước toàn bộ (ảnh giả /media/…): lỗi dữ liệu thì dừng trước khi tải gì lên
  const planned: { wp: WpProduct; product: NewProduct; issues: string[] }[] = [];
  const problems: string[] = [];
  const slugs = new Map<string, number>();
  const skus = new Map<string, number>();
  for (const wp of wpProducts) {
    const alt = clean(wp.name);
    const placeholder = imagesFor(wp, alt, wp.images.map((i) => `/media/image/wp-${i.id}.webp`));
    const { product, issues } = toProduct(wp, placeholder);
    if (hidden) product.published = false;
    const parsed = newProductSchema.safeParse(product);
    if (!parsed.success) problems.push(`  SP${wp.id} ${product.slug}: ${parsed.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`);
    if (slugs.has(product.slug)) problems.push(`  SP${wp.id}: trùng slug ${product.slug} với SP${slugs.get(product.slug)}`);
    slugs.set(product.slug, wp.id);
    const sku = product.variants[0].sku;
    if (skus.has(sku)) problems.push(`  SP${wp.id}: trùng SKU ${sku} với SP${skus.get(sku)}`);
    skus.set(sku, wp.id);
    planned.push({ wp, product, issues });
  }

  await mkdir(path.dirname(REPORT), { recursive: true });
  await writeFile(
    REPORT,
    `${JSON.stringify(
      planned.map(({ wp, product, issues }) => ({
        wpId: wp.id,
        wpStatus: wp.status,
        wpName: clean(wp.name),
        wpCategories: wp.categories,
        issues,
        product: { ...product, body: `${product.body.length} khối` },
      })),
      null,
      1,
    )}\n`,
  );
  console.log(`Bảng đối chiếu: ${path.relative(ROOT, REPORT)}`);

  const review = planned.filter((p) => p.issues.length).map((p) => `  SP${p.wp.id} ${p.product.slug}: ${p.issues.join(", ")}`);
  if (review.length) console.log(`Cần xem lại sau khi chuyển:\n${review.join("\n")}`);
  if (problems.length) {
    console.error(`Dữ liệu chưa hợp lệ, chưa chuyển gì:\n${problems.join("\n")}`);
    process.exit(1);
  }
  if (dryRun) {
    const count = (c: string) => planned.filter((p) => p.product.categorySlug === c).length;
    console.log(
      `Chạy thử xong, ${planned.length} sản phẩm hợp lệ: 1 pha ${count("on-ap-lioa-1-pha")}, 3 pha khô ${count("on-ap-3-pha-kho")}, ` +
        `ngâm dầu ${count("on-ap-3-pha-ngam-dau")}, biến áp ${count("bien-ap-ha-ap-3-pha")}. ` +
        `${planned.filter((p) => !p.product.published).length} sản phẩm sẽ thêm ở dạng ẩn.`,
    );
    return;
  }

  let created = 0;
  let skipped = 0;
  const failed: string[] = [];
  // Cũ trước, mới sau: web xếp sản phẩm thêm sau lên đầu, giống thứ tự trên web cũ
  for (const { wp, product } of planned) {
    const label = `SP${wp.id} ${product.slug}`;
    try {
      const existing = await api(`/api/content/products/${product.slug}`);
      if (existing.status === 200) {
        skipped++;
        console.log(`  = ${label}: đã có, bỏ qua`);
        continue;
      }
      if (existing.status !== 404) throw new Error(existing.error);

      const urls: string[] = [];
      for (const image of wp.images) urls.push(await uploadImage(image, product.slug));
      product.variants[0].images = imagesFor(wp, clean(wp.name), urls);
      const res = await api<{ url: string }>("/api/content/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(product),
      });
      if (!res.data) throw new Error(res.error);
      created++;
      console.log(`  + ${label} (${urls.length} ảnh${product.published ? "" : ", ẩn"})`);
    } catch (error) {
      failed.push(`  ${label}: ${error instanceof Error ? error.message : error}`);
      console.error(`  ! ${label}: ${error instanceof Error ? error.message : error}`);
    }
  }
  console.log(`Xong: thêm ${created}, đã có ${skipped}, lỗi ${failed.length}.`);
  if (failed.length) {
    console.error(`Chạy lại lệnh để thử lại các máy lỗi:\n${failed.join("\n")}`);
    process.exit(1);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

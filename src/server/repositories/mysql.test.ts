/**
 * Chạy với MySQL/MariaDB thật, trên database trống dành riêng cho test (bị xoá sạch bảng):
 *   TEST_DATABASE_URL=mysql://root@127.0.0.1:3306/lioa_test npm test
 * Không có biến này thì bỏ qua.
 */
import mysql from "mysql2/promise";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Order, Product } from "@/lib/types";
import { seedProducts } from "@/test/sample-products";
import { StockConflictError } from "./types";

const url = process.env.TEST_DATABASE_URL;

/** Một sản phẩm đã bỏ (slug nằm trong oldProducts): khởi động lại web thì tự ẩn */
const oldSlug = "may-da-bo-trung-bai";
vi.mock("@/content/redirects", async (original) => ({
  ...(await original<typeof import("@/content/redirects")>()),
  oldProducts: { "may-da-bo-trung-bai": "/san-pham/on-ap-lioa-dri-5kva" },
}));
const oldProduct: Product = {
  ...seedProducts[0],
  slug: oldSlug,
  variants: seedProducts[0].variants.map((v) => ({ ...v, sku: `${v.sku}-CU` })),
};

describe.skipIf(!url)("MySQL", async () => {
  let repo: typeof import("./mysql");

  beforeAll(async () => {
    const conn = await mysql.createConnection({ uri: url, multipleStatements: true });
    await conn.query("SET FOREIGN_KEY_CHECKS = 0");
    const [tables] = await conn.query<mysql.RowDataPacket[]>("SHOW TABLES");
    for (const t of tables) await conn.query(`DROP TABLE \`${Object.values(t)[0]}\``);
    await conn.end();
    process.env.DATABASE_URL = url;
    repo = await import("./mysql");
    // Máy thêm sau đứng đầu danh sách, nên thêm ngược để đọc ra đúng thứ tự
    for (const p of [oldProduct, ...seedProducts].reverse()) await repo.mysqlRepositories.admin.createProduct(p, true);
    await repo.closePool(); // lần đọc sau coi như web vừa khởi động lại
  });
  afterAll(async () => {
    await repo?.closePool();
  });

  const order = (lines: Order["lines"], code: string): Order => ({
    code,
    createdAt: "2026-12-19T08:30:00.000Z",
    customer: { name: "Khách Thử", phone: "0900000001", address: "1 Phố Huế", province: "Hà Nội", note: null },
    fulfilment: { method: "delivery", storeId: null },
    payment: "cod",
    invoice: { companyName: "Công ty A", taxCode: "0101234567" },
    lines,
    subtotal: 100,
    discount: 0,
    coupon: null,
    total: 100,
  });

  it("tự tạo bảng, lưu sản phẩm và đọc ra giống hệt dữ liệu đã lưu", async () => {
    // Cột look, still_image (hồ sơ 3D) đọc ra null khi chưa dựng
    // tồn kho từng cửa hàng đọc ra theo mã cửa hàng (ORDER BY store_id)
    const stored = seedProducts.map((p) => ({
      ...p,
      look: null,
      stillImage: null,
      updatedAt: expect.any(String),
      variants: p.variants.map((v) => ({
        ...v,
        storeStock: [...v.storeStock].sort((a, b) => a.storeId.localeCompare(b.storeId)),
      })),
    }));
    expect(await repo.mysqlRepositories.catalog.listProducts()).toEqual(stored);
  });

  it("sản phẩm đã bỏ bị ẩn khi khởi động nhưng dữ liệu còn nguyên", async () => {
    const { admin, catalog } = repo.mysqlRepositories;
    const slug = oldSlug;
    await admin.setProductPublished(slug, true);
    await repo.closePool(); // lần đọc sau coi như web vừa khởi động lại
    expect(await catalog.getProduct(slug)).toBeNull();
    expect(await admin.getProductForEdit(slug)).toEqual({
      product: { ...oldProduct, look: null, stillImage: null, updatedAt: expect.any(String) },
      published: false,
    });
  });

  it("đặt hàng trừ tồn kho; không đủ hàng thì không lưu gì", async () => {
    const { admin, orders, catalog } = repo.mysqlRepositories;
    const sku = seedProducts[0].variants[0].sku;
    await admin.updateVariant(sku, { price: 5_000_000, compareAtPrice: null, stock: { from: seedProducts[0].variants[0].stock, to: 2 }, images: [] });

    await orders.create(order([{ sku, name: "Máy", qty: 2, unitPrice: 5_000_000 }], "NLTEST00001"));
    const after = (await catalog.listProducts()).flatMap((p) => p.variants).find((v) => v.sku === sku)!;
    expect(after.stock).toBe(0);

    const other = seedProducts.flatMap((p) => p.variants).find((v) => v.stock === null && v.sku !== sku)!.sku;
    await expect(
      orders.create(
        order(
          [
            { sku: other, name: "Máy khác", qty: 1, unitPrice: 1 },
            { sku, name: "Máy", qty: 1, unitPrice: 5_000_000 },
          ],
          "NLTEST00002",
        ),
      ),
    ).rejects.toBeInstanceOf(StockConflictError);
    const saved = await admin.listOrders();
    expect(saved.map((o) => o.code)).toEqual(["NLTEST00001"]);
    expect(saved[0]).toMatchObject({ status: "moi", createdAt: "2026-12-19T08:30:00Z", invoice: { taxCode: "0101234567" } });

    // Máy chưa chốt số lượng (NULL) vẫn bán được và giữ NULL
    await orders.create(order([{ sku: other, name: "Máy khác", qty: 3, unitPrice: 1 }], "NLTEST00003"));
    const otherAfter = (await catalog.listProducts()).flatMap((p) => p.variants).find((v) => v.sku === other)!;
    expect(otherAfter.stock).toBeNull();

    await admin.setOrderStatus("NLTEST00001", "da-huy");
    const restored = (await catalog.listProducts()).flatMap((p) => p.variants).find((v) => v.sku === sku)!;
    expect(restored.stock).toBe(2);
    await expect(admin.setOrderStatus("NLTEST00001", "moi")).rejects.toThrow("không mở lại");
  });

  it("sửa giá không đụng tồn kho; kho vừa đổi thì không ghi đè", async () => {
    const { admin } = repo.mysqlRepositories;
    const { sku } = seedProducts[1].variants[0];
    const slug = seedProducts[1].slug;
    const read = async () => (await admin.getProductForEdit(slug))!.product.variants.find((v) => v.sku === sku)!;
    const save = (price: number, stock?: { from: number | null; to: number | null }) =>
      admin.updateVariant(sku, { price, compareAtPrice: null, images: [], stock });

    await save(1_000_000, { from: (await read()).stock, to: 3 });
    await save(2_000_000);
    expect(await read()).toMatchObject({ price: 2_000_000, stock: 3 });
    // Lưu lại đúng số cũ vẫn được, không báo lỗi nhầm
    await save(2_000_000, { from: 3, to: 3 });
    await expect(save(9_000_000, { from: 5, to: 4 })).rejects.toThrow("vừa đổi thành 3");
    expect(await read()).toMatchObject({ price: 2_000_000, stock: 3 });
    await save(2_000_000, { from: 3, to: null });
    await save(2_000_000, { from: null, to: 1 });
    expect((await read()).stock).toBe(1);

    // Không gửi ảnh thì giữ ảnh đang có; gửi danh sách trống là xoá hết ảnh
    const images = [{ src: "/media/image/moi.webp", alt: "Ảnh mới" }];
    await admin.updateVariant(sku, { price: 2_000_000, compareAtPrice: null, images });
    await admin.updateVariant(sku, { price: 3_000_000, compareAtPrice: null });
    expect(await read()).toMatchObject({ price: 3_000_000, stock: 1, images });
    await admin.updateVariant(sku, { price: 3_000_000, compareAtPrice: null, images: [] });
    expect((await read()).images).toEqual([]);
    await expect(admin.updateVariant("KHONG-CO", { price: 1, compareAtPrice: null, images: [] })).rejects.toThrow("Không có mã");

    // Đổi giá theo tin Telegram: giữ tồn kho; giá gạch chỉ còn khi vẫn cao hơn giá mới
    await admin.updateVariant(sku, { price: 3_000_000, compareAtPrice: 4_000_000 });
    await admin.updateProductMedia(slug, { variantPrices: { [sku]: 2_500_000 } });
    expect(await read()).toMatchObject({ price: 2_500_000, compareAtPrice: 4_000_000, stock: 1 });
    await admin.updateProductMedia(slug, { variantPrices: { [sku]: 4_000_000 } });
    expect(await read()).toMatchObject({ price: 4_000_000, compareAtPrice: null });
    await expect(admin.updateProductMedia(slug, { variantPrices: { "KHONG-CO": 1 } })).rejects.toThrow("không có loại");
  });

  it("lưu nội dung, 3D, video; ẩn sản phẩm thì khách không thấy", async () => {
    const { admin, catalog } = repo.mysqlRepositories;
    const slug = seedProducts[2].slug;
    const content = {
      name: "Tên mới",
      shortName: "Ngắn",
      headline: "Tiêu đề",
      description: "Tóm tắt",
      body: [
        { type: "heading" as const, text: "Đầu mục" },
        { type: "list" as const, items: ["Model: X", "Ý 2"] },
      ],
      highlights: ["90–250V"],
      suitableFor: ["Nhà 2 điều hoà"],
      model3d: { glb: "/media/model/a.glb", usdz: "/media/model/a.usdz" },
      spinFrames: ["/media/image/1.webp", "/media/image/2.webp"],
      interiorImages: [{ src: "/media/image/in.webp", alt: "Bên trong" }],
      videos: [
        { youtubeId: "abcdefghijk", src: null, poster: null, title: "YouTube", duration: "PT1M5S", uploadDate: "2026-12-01" },
        { youtubeId: null, src: "/media/video/t.mp4", poster: "/media/image/p.webp", title: "Test tải", duration: null, uploadDate: "2026-12-02" },
      ],
    };
    await admin.updateProductContent(slug, content);
    expect(await catalog.getProduct(slug)).toMatchObject(content);

    // Sửa riêng phần chữ qua API nội dung: trường không gửi giữ nguyên
    const body = [{ type: "paragraph" as const, text: "Đoạn mới" }];
    await admin.updateProductMedia(slug, { headline: "Tiêu đề mới", body });
    expect(await catalog.getProduct(slug)).toMatchObject({ ...content, headline: "Tiêu đề mới", body });

    await admin.setProductPublished(slug, false);
    expect(await catalog.getProduct(slug)).toBeNull();
    expect((await admin.getProductForEdit(slug))?.published).toBe(false);
    await admin.setProductPublished(slug, true);
  });

  it("banner chỉ hiện khi đang bật và trong thời gian chạy", async () => {
    const { admin, banners } = repo.mysqlRepositories;
    const base = { imageDesktop: "/media/image/b.webp", imageMobile: null, link: "/gia-thanh-ly", active: true };
    await admin.saveBanner({ ...base, id: null, title: "Đang chạy", startsAt: null, endsAt: null, sortOrder: 2 });
    await admin.saveBanner({ ...base, id: null, title: "Hết hạn", startsAt: null, endsAt: "2026-01-01T00:00:00Z", sortOrder: 1 });
    await admin.saveBanner({ ...base, id: null, title: "Tắt", startsAt: null, endsAt: null, sortOrder: 0, active: false });
    await admin.saveBanner({ ...base, id: null, title: "Sắp chạy", startsAt: "2027-01-01T00:00:00Z", endsAt: null, sortOrder: 3 });
    const now = new Date("2026-12-19T00:00:00Z");
    expect((await banners.listLive(now)).map((b) => b.title)).toEqual(["Đang chạy"]);
    expect((await banners.listLive(new Date("2027-02-01T00:00:00Z"))).map((b) => b.title)).toEqual(["Đang chạy", "Sắp chạy"]);

    const all = await admin.listBanners();
    await admin.saveBanner({ ...all.find((b) => b.title === "Tắt")!, active: true });
    expect((await banners.listLive(now)).map((b) => b.title)).toEqual(["Tắt", "Đang chạy"]);
    await admin.deleteBanner(all.find((b) => b.title === "Tắt")!.id);
    expect(await admin.listBanners()).toHaveLength(3);
  });

  it("báo giá và media", async () => {
    const { admin, quotes } = repo.mysqlRepositories;
    await quotes.create({
      id: "8b0c4f7e-1c1d-4e7a-9d55-2f3b6f0a9a11",
      createdAt: "2026-12-19T09:00:00.000Z",
      kind: "bao-gia",
      phone: "0900000002",
      name: null,
      phase: "3",
      capacity: "60kVA",
      province: "Hà Nội",
      productSku: null,
      note: "Xưởng may",
      source: "/lp/on-ap-lioa-3-pha-cu?gclid=x",
    });
    await admin.setQuoteStatus("8b0c4f7e-1c1d-4e7a-9d55-2f3b6f0a9a11", "da-goi");
    expect(await admin.listQuotes()).toMatchObject([{ status: "da-goi", capacity: "60kVA", createdAt: "2026-12-19T09:00:00Z" }]);

    const m = await admin.addMedia({
      kind: "model",
      path: "model/2026/12/dri-10kva-ab12.glb",
      mime: "model/gltf-binary",
      sizeBytes: 12_345_678,
      originalName: "DRI 10kVA.glb",
      createdAt: "2026-12-19T09:00:00.000Z",
    });
    expect(await admin.listMedia("model")).toEqual([{ ...m, createdAt: "2026-12-19T09:00:00Z" }]);
    expect(await admin.listMedia("video")).toEqual([]);
  });
});

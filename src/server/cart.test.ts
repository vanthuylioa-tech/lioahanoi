import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { seedProducts } from "@/test/sample-products";
import { priceCart } from "./cart";
import { getListing, searchListing } from "./catalog";
import { db } from "./repositories";

// Chạy trên dữ liệu mẫu cố định, không phụ thuộc catalog thật (đổi mỗi lần nhập từ web cũ)
beforeEach(() => vi.spyOn(db.catalog, "listProducts").mockResolvedValue(seedProducts));
afterEach(() => vi.restoreAllMocks());

describe("priceCart", () => {
  it("lấy giá từ máy chủ", async () => {
    const cart = await priceCart([
      { sku: "DRI-10000-A", qty: 2 },
      { sku: "DRI-5000-SL", qty: 1 },
    ]);
    expect(cart.total).toBe(7_800_000);
  });
  it("gộp SKU trùng, chặn theo tồn kho, loại SKU lạ", async () => {
    const cart = await priceCart([
      { sku: "DRII-7500-A", qty: 1 },
      { sku: "DRII-7500-A", qty: 3 },
      { sku: "KHONG-CO", qty: 1 },
    ]);
    expect(cart.lines.map((l) => [l.sku, l.qty])).toEqual([["DRII-7500-A", 1]]);
    expect(cart.adjusted).toEqual(["DRII-7500-A"]);
    expect(cart.unavailable).toEqual(["KHONG-CO"]);
  });
  it("mã giảm giá: đúng, hết hạn, không vượt tổng tiền", async () => {
    const items = [{ sku: "DRI-10000-A", qty: 1 }];
    const coupon = {
      code: "GIAM10",
      type: "percent" as const,
      value: 10,
      minSubtotal: 0,
      expiresAt: null,
    };
    const find = vi.spyOn(db.coupons, "findByCode");
    find.mockResolvedValueOnce(coupon);
    expect(await priceCart(items, " giam10 ")).toMatchObject({
      discount: 300_000,
      total: 2_700_000,
      coupon: "GIAM10",
    });
    expect(find).toHaveBeenCalledWith("GIAM10");
    find.mockResolvedValueOnce({ ...coupon, expiresAt: "2020-01-01" });
    expect(await priceCart(items, "GIAM10")).toMatchObject({
      discount: 0,
      coupon: null,
    });
    find.mockResolvedValueOnce({ ...coupon, type: "amount", value: 9e9 });
    expect((await priceCart(items, "GIAM10")).total).toBe(0);
  });
});

describe("tìm kiếm", () => {
  const skus = async (q: string) => (await searchListing(q)).map((i) => i.sku);
  it("không phân biệt dấu, hoa thường, khoảng trắng trước kVA", async () => {
    const expected = ["DRI-10000-A", "DRI-10000-SL", "DRI-10000-M"];
    expect(await skus("dri 10 kva")).toEqual(expected);
    expect(await skus("ỔN ÁP DRI 10kVA")).toEqual(expected);
  });
  it("7,5 và 7.5 như nhau; 3 pha chỉ ra máy 3 pha", async () => {
    expect(await skus("7.5kva")).toEqual(await skus("7,5kVA"));
    expect((await skus("3 pha")).length).toBe((await getListing()).filter((i) => i.phase === 3).length);
  });
});

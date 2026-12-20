import { describe, expect, it } from "vitest";
import { categories } from "@/content/categories";
import { getLanding, pickLandingItems } from "@/content/landings";
import { oldCategories, oldProducts } from "@/content/redirects";
import { seedProducts } from "@/test/sample-products";
import { recommendCapacity } from "./capacity";
import { applyFilters, emptyFilters, parseFilters, writeFilters } from "./filters";
import { formatShortVnd, formatVnd } from "./format";
import { toListing } from "./listing";
import { buildMerchantFeed } from "./merchant-feed";
import { normalizePhone, toE164 } from "./phone";
import { resolveOldUrl } from "./redirects";
import { orderSchema } from "./schemas";
import type { ListingItem } from "./types";

const items = seedProducts.flatMap(toListing);

describe("số điện thoại", () => {
  it.each([
    ["0988 230 699", "0988230699"],
    ["+84 988.230.699", "0988230699"],
    ["84988230699", "0988230699"],
    ["(024) 3855 1234", "02438551234"],
    ["0123456789", null],
    ["098823069", null],
    ["", null],
  ])("%s → %s", (input, expected) => expect(normalizePhone(input)).toBe(expected));
  it("ra E.164", () => expect(toE164("0988230699")).toBe("+84988230699"));
});

it("định dạng tiền", () => {
  expect(formatVnd(31_500_000)).toBe("31.500.000₫");
  expect(formatShortVnd(3_950_000)).toBe("3,95tr");
});

describe("bộ lọc", () => {
  it("đọc và ghi URL khớp nhau, giữ gclid", () => {
    const query =
      "kva=7.5&tinh-trang=sieu-luot%2Cloai-a&dien-ap=90&dong=DRI&gia-tu=2000000&con-hang=1&sap-xep=gia-tang";
    const filters = parseFilters(new URLSearchParams(query));
    const written = writeFilters(filters, new URLSearchParams("gclid=abc"));
    expect(written.get("gclid")).toBe("abc");
    expect(parseFilters(written)).toEqual(filters);
  });
  it("bỏ qua giá trị sai", () =>
    expect(parseFilters(new URLSearchParams("kva=abc&tinh-trang=xyz&sap-xep=?"))).toEqual(emptyFilters));
  it("lọc theo kVA, điện áp, giá", () => {
    expect(applyFilters(items, { ...emptyFilters, kva: 10 })).toHaveLength(4);
    expect(applyFilters(items, { ...emptyFilters, inputMin: 50 }).map((i) => i.series)).toEqual(["DRII"]);
    expect(applyFilters(items, { ...emptyFilters, priceTo: 2_000_000 }).map((i) => i.sku)).toEqual(["DRI-5000-SL"]);
  });
  it("sắp xếp không làm đổi mảng gốc", () => {
    const before = items.map((i) => i.sku);
    const prices = applyFilters(items, {
      ...emptyFilters,
      sort: "gia-tang",
    }).map((i) => i.price);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
    expect(items.map((i) => i.sku)).toEqual(before);
  });
});

describe("chuyển hướng URL cũ", () => {
  it("nhận slug có emoji đã mã hoá", () =>
    expect(resolveOldUrl("/san-pham/%e2%9a%a1-on-ap-3-pha-sh3-30kva-hang-ton-kho-gia-tot-giao-ngay-%e2%9a%a1/")).toBe(
      "/san-pham/on-ap-3-pha-sh3-30kva-hang-ton-kho-gia-tot-giao-ngay",
    ));
  it("không đụng sản phẩm mới, URL lạ, URL mã hoá sai", () => {
    for (const p of seedProducts) {
      if (p.slug in oldProducts) continue;
      expect(resolveOldUrl(`/san-pham/${p.slug}`)).toBeNull();
    }
    expect(resolveOldUrl("/san-pham/khong-co")).toBeNull();
    expect(resolveOldUrl("/san-pham/constructor")).toBeNull();
    expect(resolveOldUrl("/%E0%A4%A")).toBeNull();
  });
  it("đích không chuyển hướng hai lần, danh mục đích có máy", () => {
    for (const target of [...Object.values(oldProducts), ...Object.values(oldCategories)]) {
      const url = new URL(target, "https://x.vn");
      const slug = url.pathname.split("/").at(-1);
      if (url.pathname.startsWith("/san-pham/")) {
        expect(oldProducts, "không chuyển hướng hai lần").not.toHaveProperty(slug!);
      } else if (target !== "/") {
        expect(categories.map((c) => c.slug)).toContain(slug);
        if (url.search) {
          const list = items.filter((i) => i.categorySlug === slug);
          expect(applyFilters(list, parseFilters(url.searchParams)), target).not.toHaveLength(0);
        }
      }
    }
  });
});

describe("tính công suất", () => {
  it("nhân 1,5 cho tải thường, 2 cho động cơ", () => {
    expect(recommendCapacity({ heater: 1 })).toEqual({
      totalWatts: 2500,
      neededKva: 3.75,
      size: 5,
    });
    expect(recommendCapacity({ "ac-12": 2 }).neededKva).toBe(4.8);
  });
  it("vượt dải 1 pha thì trả null", () => expect(recommendCapacity({ heater: 20 }).size).toBeNull());
});

describe("đơn hàng", () => {
  const base = {
    items: [{ sku: "DRI-10000-A", qty: 1 }],
    expectedTotal: 1,
    name: "Khách Thử",
    phone: "0988230699",
    province: "Hà Nội",
    payment: "cod",
  };
  const paths = (input: object) => orderSchema.safeParse(input).error?.issues.map((i) => i.path.join("."));
  it("giao tận nơi cần địa chỉ, nhận tại cửa hàng cần chọn cửa hàng", () => {
    expect(paths({ ...base, method: "delivery" })).toEqual(["address"]);
    expect(paths({ ...base, method: "pickup" })).toEqual(["storeId"]);
    expect(paths({ ...base, method: "pickup", storeId: "ha-dong" })).toBeUndefined();
  });
  it("báo mọi ô sai cùng một lượt", () =>
    expect(paths({ ...base, name: "", phone: "1", method: "delivery" })).toEqual(["name", "phone", "address"]));
  it("từ chối số lượng âm và MST sai", () => {
    expect(
      paths({
        ...base,
        method: "pickup",
        storeId: "ha-dong",
        items: [{ sku: "a", qty: -1 }],
      }),
    ).toEqual(["items.0.qty"]);
    expect(
      paths({
        ...base,
        method: "pickup",
        storeId: "ha-dong",
        invoice: { companyName: "ABC", taxCode: "12" },
      }),
    ).toEqual(["invoice.taxCode"]);
  });
});

describe("Merchant feed", () => {
  it("bỏ máy chưa có ảnh", () => expect(buildMerchantFeed(seedProducts)).not.toContain("<item>"));
  it("ghi đúng tình trạng, giá giảm và thoát ký tự", () => {
    const p = seedProducts.find((x) => x.slug === "on-ap-lioa-drii-7-5kva")!;
    const xml = buildMerchantFeed([
      {
        ...p,
        description: "A & B",
        variants: [{ ...p.variants[0], images: [{ src: "/a.jpg", alt: "" }] }],
      },
    ]);
    expect(xml).toContain("<g:condition>used</g:condition>");
    expect(xml).toContain("<g:price>3800000 VND</g:price><g:sale_price>3500000 VND</g:sale_price>");
    expect(xml).toContain("A &amp; B");
  });
});


describe("trang quảng cáo", () => {
  const item = (sku: string, kva: number, price: number, extra: Partial<ListingItem> = {}) =>
    ({ sku, kva, price, phase: 1, stock: null, condition: "loai-a", image: { src: "/media/x.webp", alt: "" }, ...extra }) as ListingItem;

  it("1 pha cũ: mỗi mức công suất một máy rẻ nhất, bỏ máy mới và máy hết hàng", () => {
    const landing = getLanding("on-ap-lioa-1-pha-cu")!;
    const picked = pickLandingItems(landing, [
      item("20", 20, 6_800_000),
      item("10-dat", 10, 4_000_000),
      item("10-re", 10, 3_000_000),
      item("10-moi", 10, 2_000_000, { condition: "moi" }),
      item("7.5-het", 7.5, 1_000_000, { stock: 0 }),
      item("7.5", 7.5, 2_650_000),
      item("5", 5, 1_800_000),
      item("3pha", 5, 900_000, { phase: 3 }),
    ]);
    // 15kVA không có máy nên lấy máy rẻ nhất còn lại cho đủ 4
    expect(picked.map((i) => i.sku)).toEqual(["5", "7.5", "10-re", "10-dat"]);
  });
});

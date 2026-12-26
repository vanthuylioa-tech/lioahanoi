import { describe, expect, it } from "vitest";
import { articles } from "@/content/articles";
import { categories } from "@/content/categories";
import { getLanding, pickLandingItems, usedLandingPath, usedLandingUrl } from "@/content/landings";
import { oldCategories, oldProducts } from "@/content/redirects";
import { seedProducts } from "@/test/sample-products";
import { recommendCapacity } from "./capacity";
import { applyFilters, emptyFilters, parseFilters, writeFilters } from "./filters";
import { formatShortVnd, formatVnd } from "./format";
import { nextSizeUp, toListing } from "./listing";
import { buildMerchantFeed } from "./merchant-feed";
import { normalizePhone, toE164 } from "./phone";
import { resolveOldUrl } from "./redirects";
import { orderSchema, productMediaSchema } from "./schemas";
import { capacityFaq, capacityGroups, capacityMeta, capacitySlug, categoryMeta, pageTitle, parseCapacitySlug } from "./seo";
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
  it("đường dẫn mặc định của WordPress", () => {
    expect(resolveOldUrl("/", "?product=on-ap-lioa-1-pha-10kva-dri-10000-ii-the-he-moi-2020")).toBe(
      "/san-pham/on-ap-lioa-1-pha-10kva-dri-10000-ii-the-he-moi-2020",
    );
    expect(resolveOldUrl("/", "product=%F0%9F%94%8C-bien-ap-3-pha-250kva&add-to-cart=965")).toBe("/san-pham/bien-ap-3-pha-250kva");
    expect(resolveOldUrl("/", "?product_cat=lioa-7-5kva")).toBe("/on-ap-lioa-1-pha?kva=7.5");
    expect(resolveOldUrl("/", "?product_cat=on-ap-lioa-3-pha-60kva")).toBe("/on-ap-3-pha-kho?kva=60");
    expect(resolveOldUrl("/", "?product_cat=on-ap-lioa-3-pha-ngam-dau-400kva")).toBe("/on-ap-3-pha-ngam-dau");
    expect(resolveOldUrl("/", "?product_cat=bien-ap-ha-ap-3-pha-tu-ngau")).toBe("/bien-ap-ha-ap-3-pha");
    expect(resolveOldUrl("/", "?product_cat=on-ap-lioa-3-pha-cu")).toBe("/on-ap-3-pha-kho");
    expect(resolveOldUrl("/", "?page_id=11")).toBe("/");
  });
  it("đường dẫn đẹp và slug có emoji đã mã hoá", () => {
    expect(resolveOldUrl("/product/abc-1kva/")).toBe("/san-pham/abc-1kva");
    expect(resolveOldUrl("/product-category/lioa-10kva/")).toBe("/on-ap-lioa-1-pha?kva=10");
    expect(resolveOldUrl("/san-pham/%e2%9a%a1-on-ap-3-pha-sh3-30kva-giao-ngay-%e2%9a%a1/")).toBe(
      "/san-pham/on-ap-3-pha-sh3-30kva-giao-ngay",
    );
  });
  it("danh mục cũ ghi công suất có dấu chấm", () =>
    expect(resolveOldUrl("/", "?product_cat=lioa-7.5kva")).toBe("/on-ap-lioa-1-pha?kva=7.5"));
  it.each([
    ["/on-ap-lioa-10kva-cu.html", "https://lioacu.com/on-ap-lioa-1-pha?kva=10"],
    ["/thanh-ly-lioa-7-5-kva-bao-hanh-2-nam.html", "https://lioacu.com/on-ap-lioa-1-pha?kva=7.5"],
    ["/lioa-10kva-gia-lioa-10kva.html", "/on-ap-lioa-1-pha?kva=10"],
    ["/on-ap-lioa-30-kva-sh-30000.html", "/on-ap-lioa-1-pha?kva=30"],
    ["/on-ap-0-5-kva-dri-500.html", "/on-ap-lioa-1-pha?kva=0.5"],
    ["/on-ap-lioa-7kva.html", "/on-ap-lioa-1-pha?kva=7.5"],
    ["/on-ap-lioa-3-pha-kho-sh3-400k-3.html", "/on-ap-3-pha-kho?kva=400"],
    ["/mua-on-ap-lioa-100kva-tai-kcn-yen-phong-bac-ninh.html", "/on-ap-3-pha-kho?kva=100"],
    ["/on-ap-ngam-dau-d-600.html", "/on-ap-3-pha-ngam-dau"],
    ["/bien-ap-lioa-6-3kva-doi-nguon-ha-ap-cach-ly-3-pha.html", "/bien-ap-ha-ap-3-pha"],
    ["/mua-on-ap-cho-gia-dinh.html", "/tu-van/chon-cong-suat-on-ap-cho-gia-dinh"],
    ["/sua-lioa-tai-ha-noi.html", "/sua-chua-on-ap"],
    ["/bao-hanh-sua-chua-tan-nha-on-ap-bien-ap-lioa.html", "/chinh-sach/bao-hanh"],
    ["/bang-gia-on-ap-lioa-moi-nhat-2018.html", "/bang-gia"],
    ["/lioa-chinh-hang-.html/bang-gia.html", "/bang-gia"],
    ["/dia-chi-dai-ly-ban-lioa-tai-thua-thien-hue.html", "/cua-hang"],
    ["/doi-lioa-cu-lay-lioa-moi.html", "/thu-mua-may-cu"],
    ["/gia-on-ap-lioa-10kva", "/on-ap-lioa-1-pha?kva=10"],
    ["/lien-he", "/cua-hang"],
    ["/google1234abcd.html", null],
    ["/khong-lien-quan.html", null],
  ])("bài cũ %s", (path, target) => expect(resolveOldUrl(path)).toBe(target));
  it("bài cũ chỉ chuyển tới trang có thật", () => {
    for (const slug of ["phan-biet-on-ap", "su-dung-lioa", "bien-ap-la-gi", "chon-on-ap", "lioa-the-he-moi-khac"]) {
      const target = resolveOldUrl(`/${slug}.html`)!;
      expect(articles.map((a) => `/tu-van/${a.slug}`)).toContain(target);
    }
    for (const c of categories) expect(resolveOldUrl(`/${c.slug}`)).toBeNull();
    for (const path of ["/tu-van", "/bang-gia", "/bao-gia", "/cua-hang"]) expect(resolveOldUrl(path)).toBeNull();
  });
  it("không đụng trang mới, quảng cáo, URL lạ, URL mã hoá sai", () => {
    for (const p of seedProducts) expect(resolveOldUrl(`/san-pham/${p.slug}`)).toBeNull();
    expect(resolveOldUrl("/", "?gclid=abc&utm_source=google")).toBeNull();
    expect(resolveOldUrl("/")).toBeNull();
    expect(resolveOldUrl("/san-pham/khong-co")).toBeNull();
    expect(resolveOldUrl("/on-ap-lioa-1-pha", "?kva=10")).toBeNull();
    expect(resolveOldUrl("/%E0%A4%A")).toBeNull();
  });
  it("danh mục đích có trong web mới", () => {
    for (const target of Object.values(oldCategories)) {
      const slug = new URL(target, "https://x.vn").pathname.split("/").at(-1);
      if (target !== "/") expect(categories.map((c) => c.slug)).toContain(slug);
    }
    expect(Object.keys(oldProducts)).toHaveLength(0);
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

  it("1 pha: mỗi mức công suất một máy rẻ nhất, bỏ máy hết hàng và máy 3 pha", () => {
    const landing = getLanding("on-ap-lioa-1-pha")!;
    const picked = pickLandingItems(landing, [
      item("20", 20, 6_800_000),
      item("10-dat", 10, 4_000_000),
      item("10-re", 10, 3_000_000, { condition: "moi" }),
      item("7.5-het", 7.5, 1_000_000, { stock: 0 }),
      item("7.5", 7.5, 2_650_000),
      item("5", 5, 1_800_000),
      item("3pha", 5, 900_000, { phase: 3 }),
    ]);
    // 15kVA không có máy nên lấy máy rẻ nhất còn lại cho đủ 4
    expect(picked.map((i) => i.sku)).toEqual(["5", "7.5", "10-re", "10-dat"]);
  });

  it("từ khoá máy cũ chuyển sang lioacu.com, từ khoá hàng mới thì không", () => {
    expect(usedLandingPath("on-ap-lioa-1-pha-cu")).toBe("/lp/on-ap-lioa-1-pha-cu");
    expect(usedLandingPath("on-ap-lioa-1-pha")).toBeNull();
    expect(getLanding("on-ap-lioa-1-pha-cu")).toBeUndefined();

    const url = new URL(usedLandingUrl("/lp/on-ap-lioa-1-pha-cu/", new URLSearchParams("gclid=abc&utm_source=google"))!);
    expect(url.origin + url.pathname).toBe("https://lioacu.com/lp/on-ap-lioa-1-pha-cu");
    expect(Object.fromEntries(url.searchParams)).toMatchObject({ gclid: "abc", utm_source: "google", utm_campaign: "lp-redirect" });
    expect(usedLandingUrl("/lp/on-ap-lioa-1-pha", new URLSearchParams())).toBeNull();
    expect(usedLandingUrl("/on-ap-cu", new URLSearchParams())).toBeNull();
  });
});

it("chưa có đúng cỡ thì gợi ý cỡ lớn hơn gần nhất, không gợi ý cỡ nhỏ hơn", () => {
  const sizes = nextSizeUp(items, 5.5).map((i) => i.kva);
  expect(new Set(sizes).size).toBe(1);
  expect(sizes[0]).toBeGreaterThan(5.5);
  expect(nextSizeUp(items, 100_000)).toEqual([]);
});

it("bài tư vấn: link trỏ đúng trang, slug không trùng", () => {
  expect(new Set(articles.map((a) => a.slug)).size).toBe(articles.length);
  for (const slug of categories.flatMap((c) => c.guide?.articles ?? [])) expect(articles.map((a) => a.slug)).toContain(slug);
});

describe("SEO", () => {
  const onePhase = categories.find((c) => c.slug === "on-ap-lioa-1-pha")!;
  const list = items.filter((i) => i.categorySlug === onePhase.slug);
  it("địa chỉ trang công suất đọc và ghi khớp nhau, viết sai dạng thì không nhận", () => {
    for (const kva of [0.5, 3, 7.5, 10, 1000]) expect(parseCapacitySlug(capacitySlug(kva))).toBe(kva);
    for (const bad of ["10", "010kva", "10-0kva", "0kva", "10kva-cu", "abc", ""]) expect(parseCapacitySlug(bad)).toBeNull();
  });
  it("nhóm công suất bỏ máy hết hàng, không bị coi là URL cũ", () => {
    const groups = capacityGroups(onePhase, [...list, { ...list[0], kva: 99, stock: 0 }]);
    expect(groups.length).toBeGreaterThan(0);
    expect(groups.map((g) => g.kva)).toEqual([...new Set(list.filter((i) => i.stock !== 0).map((i) => i.kva))].sort((a, b) => a! - b!));
    for (const g of groups) expect(resolveOldUrl(g.href)).toBeNull();
  });
  it("tiêu đề, mô tả lấy giá thấp nhất của máy còn hàng; danh mục trống không ra Infinity", () => {
    const cheap = { ...list[0], price: 1_500_000 };
    expect(categoryMeta(onePhase, [...list, cheap]).title).toContain("giá từ 1,5tr");
    expect(categoryMeta(onePhase, [...list, { ...cheap, stock: 0 }]).title).not.toContain("1,5tr");
    for (const meta of [categoryMeta(onePhase, []), capacityMeta(onePhase, 10, [])]) {
      expect(`${meta.title} ${meta.description}`).not.toMatch(/Infinity|NaN|undefined/);
    }
    expect(JSON.stringify(capacityFaq(onePhase, 10, []))).not.toMatch(/Infinity|NaN|undefined/);
  });
  it("tiêu đề dài bỏ tên web để Google không cắt mất chữ chính", () => {
    expect(pageTitle("Bảng giá")).toBe("Bảng giá");
    expect(pageTitle("x".repeat(80))).toEqual({ absolute: "x".repeat(80) });
  });
});

describe("đổi giá qua API nội dung", () => {
  it("nhận giá theo SKU, chặn giá 0, giá lẻ, giá dạng chữ và danh sách trống", () => {
    expect(productMediaSchema.safeParse({ variantPrices: { SP1083: 5_500_000 } }).success).toBe(true);
    for (const variantPrices of [{ SP1083: 0 }, { SP1083: 5.5 }, { SP1083: "5500000" }, {}])
      expect(productMediaSchema.safeParse({ variantPrices }).success).toBe(false);
  });
});

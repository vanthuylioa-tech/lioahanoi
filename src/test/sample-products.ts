import type { Product, Variant } from "@/lib/types";

/**
 * Dữ liệu cố định cho test, lấy từ bản thiết kế. Sản phẩm thật nằm trong MySQL.
 */

type ProductSeed = Pick<Product, "slug" | "name" | "shortName" | "model" | "series" | "categorySlug" | "phase" | "kva"> &
  Partial<Product> & { variants: Variant[] };

type VariantSeed = Pick<Variant, "sku" | "condition" | "price"> & Partial<Variant>;

const variant = (v: VariantSeed): Variant => ({
  compareAtPrice: null,
  stock: null,
  clearance: false,
  storeStock: [],
  images: [],
  inspection: [],
  ...v,
});

const product = (p: ProductSeed): Product => ({
  brand: "LIOA",
  headline: p.name,
  inputMin: null,
  inputMax: null,
  output: null,
  winding: "Dây đồng",
  dimensions: null,
  weightKg: null,
  highlights: [],
  suitableFor: [],
  description: "",
  body: [],
  videos: [],
  model3d: null,
  spinFrames: [],
  interiorImages: [],
  ...p,
});

const DRI = {
  series: "DRI",
  categorySlug: "on-ap-lioa-1-pha",
  phase: 1 as const,
  inputMin: 90,
  inputMax: 250,
  output: "220V · 110V",
  highlights: ["90–250V", "Dây đồng"],
  description:
    "Dòng DRI chịu được điện áp vào thấp tới 90V, hợp với nhà cuối nguồn, ngoại thành hay giờ cao điểm điện sụt. Cuộn dây đồng nên ít nóng, bền khi chạy tải liên tục.",
};

const THREE_PHASE = {
  categorySlug: "on-ap-3-pha-kho",
  phase: 3 as const,
  output: "380V",
  highlights: ["380V", "Dây đồng"],
  description:
    "Ổn áp 3 pha cho nhà xưởng, toà nhà. Kỹ thuật viên khảo sát tải và tính công suất phù hợp trước khi báo giá.",
};

export const seedProducts: Product[] = [
  product({
    ...DRI,
    slug: "on-ap-lioa-dri-5kva",
    name: "Ổn áp LIOA DRI 5kVA",
    shortName: "LIOA DRI 5kVA",
    headline: "Ổn áp LIOA DRI 5kVA – 1 pha, dải 90V, dây đồng",
    model: "DRI-5000",
    kva: 5,
    variants: [variant({ sku: "DRI-5000-SL", condition: "sieu-luot", price: 1_800_000, stock: 2, clearance: true })],
  }),
  product({
    ...DRI,
    slug: "on-ap-lioa-dri-7-5kva",
    name: "Ổn áp LIOA DRI 7,5kVA",
    shortName: "LIOA DRI 7,5kVA",
    headline: "Ổn áp LIOA DRI 7,5kVA – 1 pha, dải 90V, dây đồng",
    model: "DRI-7500",
    kva: 7.5,
    variants: [
      variant({ sku: "DRI-7500-SL", condition: "sieu-luot", price: 2_800_000, stock: 3, clearance: true }),
      variant({ sku: "DRI-7500-A", condition: "loai-a", price: 2_650_000 }),
    ],
  }),
  product({
    ...DRI,
    slug: "on-ap-lioa-dri-10kva",
    name: "Ổn áp LIOA DRI 10kVA",
    shortName: "LIOA DRI 10kVA",
    headline: "Ổn áp LIOA DRI 10kVA – 1 pha, dải 90V, dây đồng",
    model: "DRI-10000",
    kva: 10,
    winding: "100% dây đồng",
    suitableFor: [
      "Nhà 2–3 điều hoà",
      "Khu vực điện yếu, ngoại thành",
      "Cửa hàng nhỏ, tủ đông",
      "Văn phòng 10–15 máy tính",
    ],
    variants: [
      variant({
        sku: "DRI-10000-A",
        condition: "loai-a",
        price: 3_000_000,
        stock: 4,
        clearance: true,
        storeStock: [
          { storeId: "ha-dong", qty: 2 },
          { storeId: "giai-phong", qty: 1 },
          { storeId: "thanh-ha", qty: 1 },
        ],
        inspection: [
          { label: "Vỏ & mặt đồng hồ", note: "Trầy nhẹ, không móp" },
          { label: "Cuộn dây đồng", note: "Không cháy, không quấn lại" },
          { label: "Chổi than · Mô-tơ", note: "Đã thay mới" },
          { label: "Test tải", note: "Có video gửi qua Zalo" },
        ],
      }),
      variant({ sku: "DRI-10000-SL", condition: "sieu-luot", price: 3_950_000, stock: 2 }),
      variant({ sku: "DRI-10000-M", condition: "moi", price: 3_800_000 }),
    ],
  }),
  product({
    slug: "on-ap-lioa-drii-7-5kva",
    name: "Ổn áp LIOA DRII 7,5kVA",
    shortName: "LIOA DRII 7,5kVA",
    headline: "Ổn áp LIOA DRII 7,5kVA – 1 pha, dải 50V, dây đồng",
    model: "DRII-7500",
    series: "DRII",
    categorySlug: "on-ap-lioa-1-pha",
    phase: 1,
    kva: 7.5,
    inputMin: 50,
    inputMax: 250,
    output: "220V · 110V",
    highlights: ["Dải rộng 50–250V", "Dây đồng"],
    description:
      "Dòng DRII có dải điện áp vào rộng nhất, từ 50V, dành cho nơi điện rất yếu hoặc sụt áp sâu vào giờ cao điểm.",
    variants: [
      variant({
        sku: "DRII-7500-A",
        condition: "loai-a",
        price: 3_500_000,
        compareAtPrice: 3_800_000,
        stock: 1,
        clearance: true,
      }),
    ],
  }),
  product({
    ...DRI,
    slug: "on-ap-lioa-dri-15kva",
    name: "Ổn áp LIOA DRI 15kVA",
    shortName: "LIOA DRI 15kVA",
    headline: "Ổn áp LIOA DRI 15kVA – 1 pha, dải 90V, dây đồng",
    model: "DRI-15000",
    kva: 15,
    winding: "100% dây đồng",
    highlights: ["90–250V", "100% dây đồng"],
    variants: [variant({ sku: "DRI-15000-A", condition: "loai-a", price: 6_000_000, stock: 2, clearance: true })],
  }),
  product({
    slug: "on-ap-lioa-sh-20000-ii-20kva",
    name: "Ổn áp LIOA SH-20000 II 20kVA",
    shortName: "LIOA SH-20000 II 20kVA",
    headline: "Ổn áp LIOA SH-20000 II 20kVA – 1 pha, dải 150V, dây đồng",
    model: "SH-20000 II",
    series: "SH",
    categorySlug: "on-ap-lioa-1-pha",
    phase: 1,
    kva: 20,
    inputMin: 150,
    inputMax: 250,
    output: "220V · 110V",
    highlights: ["150–250V", "Dây đồng"],
    description:
      "Dòng SH chịu điện áp vào từ 150V, phù hợp khu vực nội thành điện tương đối ổn định nhưng cần công suất lớn.",
    variants: [variant({ sku: "SH-20000-II-A", condition: "loai-a", price: 6_800_000, stock: 1, clearance: true })],
  }),
  product({
    ...THREE_PHASE,
    slug: "on-ap-lioa-3-pha-sh3-30kva",
    name: "Ổn áp LIOA 3 pha SH3 30kVA",
    shortName: "LIOA 3 pha SH3 30kVA",
    model: "SH3-30K",
    series: "SH3",
    kva: 30,
    variants: [
      variant({
        sku: "SH3-30K-M",
        condition: "moi",
        price: 12_000_000,
        compareAtPrice: 15_000_000,
        stock: 3,
        clearance: true,
      }),
    ],
  }),
  product({
    ...THREE_PHASE,
    slug: "on-ap-standa-3-pha-100kva",
    name: "Ổn áp Standa 3 pha 100kVA",
    shortName: "Standa 3 pha 100kVA",
    model: "Standa 100kVA",
    brand: "Standa",
    series: "Standa",
    kva: 100,
    winding: null,
    highlights: ["380V", "Đã qua sử dụng"],
    variants: [
      variant({
        sku: "STANDA-100K-A",
        condition: "loai-a",
        price: 31_500_000,
        compareAtPrice: 60_000_000,
        stock: 1,
        clearance: true,
      }),
    ],
  }),
  product({
    slug: "on-ap-lioa-10kva-ma-si",
    name: "Ổn áp LIOA 10kVA dây đồng mã SI",
    shortName: "LIOA 10kVA mã SI",
    model: "SI-10000",
    series: "SI",
    categorySlug: "on-ap-lioa-1-pha",
    phase: 1,
    kva: 10,
    highlights: ["Chưa sử dụng", "Dây đồng"],
    description: "Máy tồn kho chưa qua sử dụng, cuộn dây đồng.",
    variants: [variant({ sku: "SI-10000-M", condition: "moi", price: 3_800_000 })],
  }),
  product({
    ...THREE_PHASE,
    slug: "on-ap-lioa-3-pha-nm-60k-3ii-60kva",
    name: "Ổn áp LIOA 3 pha NM-60K/3II 60kVA",
    shortName: "LIOA NM-60K/3II 60kVA",
    model: "NM-60K/3II",
    series: "NM",
    kva: 60,
    highlights: ["3 pha", "380V"],
    variants: [variant({ sku: "NM-60K-3II-SL", condition: "sieu-luot", price: 35_000_000 })],
  }),
  product({
    ...THREE_PHASE,
    slug: "on-ap-lioa-3-pha-nl-75000w-75kva",
    name: "Ổn áp LIOA 3 pha NL-75000W 75kVA",
    shortName: "LIOA NL-75000W 75kVA",
    model: "NL-75000W",
    series: "NL",
    kva: 75,
    highlights: ["3 pha", "380V"],
    variants: [variant({ sku: "NL-75000W-A", condition: "loai-a", price: 25_000_000 })],
  }),
];

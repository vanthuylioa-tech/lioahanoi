/**
 * Sản phẩm WooCommerce (đọc từ MySQL của WordPress hoặc Store API) → thân request của
 * POST /api/content/products. Chỉ xử lý dữ liệu, không đọc mạng hay database, nên test được riêng.
 *
 * Web cũ không có SKU, thuộc tính hay thông số tách riêng: model, công suất, số pha, dải điện áp
 * được đoán từ tên sản phẩm, danh mục và danh sách "Thông tin sản phẩm" trong mô tả.
 */
import { HTMLElement, parse } from "node-html-parser";
import { dimensionsFromBody } from "../../src/lib/dimensions";
import type { ConditionId, ContentBlock, ProductImage } from "../../src/lib/types";

export interface WpImage {
  id: number;
  url: string;
  alt: string;
}

export interface WpProduct {
  id: number;
  name: string;
  slug: string;
  /** publish thì hiện ngay; draft, pending, private thì thêm ở dạng ẩn */
  status: string;
  /** simple, variable… Chỉ nhận simple */
  type: string;
  date: string;
  description: string;
  shortDescription: string;
  sku: string | null;
  price: number | null;
  regularPrice: number | null;
  stockStatus: "instock" | "outofstock" | "onbackorder";
  /** Số tồn khi bật quản lý tồn kho, không thì null */
  stock: number | null;
  categories: string[];
  images: WpImage[];
}

export type CategorySlug = "on-ap-lioa-1-pha" | "on-ap-3-pha-kho" | "on-ap-3-pha-ngam-dau" | "bien-ap-ha-ap-3-pha";

/** Thân request cho POST /api/content/products */
export interface NewProduct {
  slug: string;
  published: boolean;
  name: string;
  shortName: string;
  headline: string;
  model: string;
  brand: string;
  series: string;
  categorySlug: CategorySlug;
  phase: 1 | 3;
  kva: number | null;
  inputMin: number | null;
  inputMax: number | null;
  output: string | null;
  winding: string | null;
  dimensions: string | null;
  weightKg: number | null;
  highlights: string[];
  suitableFor: string[];
  description: string;
  body: ContentBlock[];
  interiorImages: ProductImage[];
  videos: [];
  variants: {
    sku: string;
    condition: ConditionId;
    price: number;
    compareAtPrice: number | null;
    stock: number | null;
    clearance: boolean;
    images: ProductImage[];
    inspection: [];
  }[];
}

// ---------- làm sạch chữ ----------

const EMOJI = /[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu;

function decodeEntities(text: string) {
  return parse(`<p>${text}</p>`).textContent;
}

export function clean(text: string) {
  return decodeEntities(text)
    .replace(EMOJI, "")
    .replace(/\$([^$]*)\$/g, (_, tex: string) => tex.replace(/\\times/g, "×").replace(/\\[a-z]+/g, ""))
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[-–:·•\s]+|[-–:\s]+$/g, "");
}

/** Giống middleware: bỏ emoji đã mã hoá, dấu, chữ hoa; chỉ giữ a-z0-9- */
export function cleanSlug(slug: string) {
  let decoded = slug;
  try {
    decoded = decodeURIComponent(slug);
  } catch {}
  return decoded
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 160)
    .replace(/-+$/, "");
}

const cut = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1).replace(/\s\S*$/, "")}…` : text);

/** Dòng giá trong mô tả sẽ sai ngay khi đổi giá trên trang quản trị, nên bỏ */
const PRICE_LINE = /^(giá|gia)(\s+(bán|niêm yết|thanh lý|ưu đãi|khuyến mãi|tham khảo|gốc|chỉ|bán ưu đãi))*\s*[:–-]/i;

// ---------- mô tả HTML → khối chữ ----------

export function toBlocks(html: string) {
  const blocks: ContentBlock[] = [];
  const specs = new Map<string, string>();
  const root = parse(html);

  const addList = (items: string[]) => {
    if (items.length) blocks.push({ type: "list", items: items.slice(0, 30).map((i) => cut(i, 500)) });
  };
  const walk = (el: HTMLElement) => {
    for (const node of el.childNodes) {
      if (!(node instanceof HTMLElement)) continue;
      const tag = node.tagName?.toLowerCase();
      if (tag === "h1" || tag === "h2" || tag === "h3" || tag === "h4" || tag === "h5") {
        const text = clean(node.textContent);
        if (text) blocks.push({ type: "heading", text: cut(text, 200) });
      } else if (tag === "p") {
        const text = clean(node.textContent);
        if (text && !PRICE_LINE.test(text)) blocks.push({ type: "paragraph", text: cut(text, 3000) });
      } else if (tag === "ul" || tag === "ol") {
        const items: string[] = [];
        for (const li of node.querySelectorAll("li")) {
          const text = clean(li.textContent);
          if (!text || PRICE_LINE.test(text)) continue;
          const m = text.match(/^([^:]{2,40}):\s*(.+)$/);
          if (m) specs.set(m[1].toLowerCase(), m[2]);
          items.push(text);
        }
        addList(items);
      } else if (tag === "table") {
        const items: string[] = [];
        for (const tr of node.querySelectorAll("tr")) {
          const cells = tr.querySelectorAll("td,th").map((c) => clean(c.textContent)).filter(Boolean);
          if (cells.length === 2) specs.set(cells[0].toLowerCase().replace(/:$/, ""), cells[1]);
          if (cells.length && !PRICE_LINE.test(cells[0])) items.push(cells.join(": "));
        }
        addList(items);
      } else if (["div", "article", "section", "span", "b", "strong", "figure", "blockquote"].includes(tag)) {
        walk(node);
      }
    }
  };
  walk(root);

  // Đoạn chữ rời nằm ngay trong <div> (không bọc <p>) thì lấy cả khối
  if (blocks.length === 0) {
    const text = clean(root.textContent);
    if (text) blocks.push({ type: "paragraph", text: cut(text, 3000) });
  }
  return { blocks: blocks.slice(0, 60), specs };
}

function spec(specs: Map<string, string>, ...keys: string[]) {
  for (const [label, value] of specs) if (keys.some((k) => label.startsWith(k))) return value;
  return null;
}

// ---------- đoán thông số từ tên ----------

const SERIES = ["DRII", "DRI", "DR3", "DR", "SH3", "SHI", "SH", "NL", "NM", "ST", "RULER"];

/** "60kVA", "7,5KVA", "500VA", "30KW", "30000W" → kVA */
export function parseKva(text: string) {
  const kva = text.match(/(\d+(?:[.,]\d+)?)\s*-?\s*k\s*va\b/i) ?? text.match(/(\d+(?:[.,]\d+)?)\s*kw\b/i);
  if (kva) return Number(kva[1].replace(",", "."));
  const va = text.match(/(\d{3,6})\s*(?:va|w)\b/i);
  return va ? Number(va[1]) / 1000 : null;
}

/**
 * Web cũ bán hàng mới. "Đời cũ", "thế hệ 1" (danh mục on-ap-lioa-3-pha-cu) là model đời trước
 * nhưng vẫn mới 100%, nên chỉ coi là máy cũ khi tên ghi rõ.
 */
export function guessCondition(title: string): ConditionId {
  const n = title.toLowerCase();
  if (/siêu lướt|như mới|99%/.test(n)) return "sieu-luot";
  if (/đã qua sử dụng|hàng cũ|máy cũ/.test(n)) return "loai-a";
  return "moi";
}

function guessCategory(title: string, categories: string[], phase: 1 | 3): CategorySlug {
  if (categories.some((c) => c.includes("ngam-dau")) || /ngâm dầu/i.test(title)) return "on-ap-3-pha-ngam-dau";
  if (categories.some((c) => c.startsWith("bien-ap"))) return "bien-ap-ha-ap-3-pha";
  if (categories.some((c) => c.startsWith("on-ap-lioa-3-pha"))) return "on-ap-3-pha-kho";
  if (categories.some((c) => c === "on-ap-lioa-1-pha" || /^lioa-\d/.test(c))) return "on-ap-lioa-1-pha";
  if (/^(máy\s+)?biến áp/i.test(title) && phase === 3) return "bien-ap-ha-ap-3-pha";
  return phase === 3 ? "on-ap-3-pha-kho" : "on-ap-lioa-1-pha";
}

const formatKva = (kva: number) => String(kva).replace(".", ",");

export function toProduct(wp: WpProduct, images: ProductImage[]) {
  const title = clean(wp.name);
  const cats = wp.categories;
  const { blocks, specs } = toBlocks(wp.description);
  const issues: string[] = [];

  const series = SERIES.find((s) => new RegExp(`(^|[^A-Z])${s}([^A-Z]|$)`, "i").test(title)) ?? null;
  // "Máy biến áp Lioa 1 pha SH-10KVA" là ổn áp dòng SH: chỉ coi là biến áp khi không mang tên dòng ổn áp
  const isTransformer = /^(máy\s+)?biến áp|đổi nguồn/i.test(title) && !series;
  const brand = /standa/i.test(title) ? "Standa" : /ruler/i.test(title) ? "Ruler" : /vitec/i.test(title) ? "Vitec" : "LIOA";
  const phase: 1 | 3 = /1\s*pha/i.test(title)
    ? 1
    : /3\s*pha/i.test(title) || cats.some((c) => c.includes("3-pha")) || /3\s*pha/i.test(spec(specs, "loại") ?? "")
      ? 3
      : 1;

  const catKva = cats.map((c) => c.match(/-(\d+)(?:-(\d+))?kva$/)).find(Boolean);
  let kva =
    parseKva(title) ??
    parseKva(spec(specs, "công suất") ?? "") ??
    (catKva ? Number(catKva[2] ? `${catKva[1]}.${catKva[2]}` : catKva[1]) : null);
  if (kva != null && !(Number.isFinite(kva) && kva > 0)) kva = null;
  if (kva == null) issues.push("không rõ công suất");

  const inputText = spec(specs, "điện áp đầu vào", "điện áp vào", "dải điện áp") ?? title;
  const input = inputText.match(/(\d{2,3})\s*V?\s*[-–~]\s*(\d{3})\s*V/i);

  const kvaText = kva != null ? ` ${formatKva(kva)}kVA` : "";
  // "RULER" trùng tên hãng "Ruler" thì không lặp lại
  const seriesText = series && series.toLowerCase() !== brand.toLowerCase() ? ` ${series}` : "";
  // Ô "Model" trong mô tả hay kèm chú thích: "DRII-15000 (Dải siêu rộng)", "Lioa 1 Pha SH – 15kVA"
  const specModel = clean((spec(specs, "model", "mã sản phẩm", "mã") ?? "").replace(/\(.*$/, ""))
    .replace(/\s+(new|đời mới|thế hệ)\b.*$/i, "")
    .replace(/\s*[–—]\s*/g, "-")
    .replace(/[.,;]+$/, "");
  const usableModel =
    specModel.length >= 2 && specModel.length <= 40 && !/pha|lioa|standa/i.test(specModel) && !/^[\d.,]+\s*k?va$/i.test(specModel);
  const model = cut(usableModel ? specModel : `${brand}${seriesText}${kvaText}`.trim(), 64);
  const kind = isTransformer ? "Biến áp" : "Ổn áp";
  const shortName = `${brand}${seriesText}${kvaText}`;
  const name = `${kind} ${brand}${phase === 3 ? " 3 pha" : " 1 pha"}${seriesText}${kvaText}`;

  const price = wp.price ?? 0;
  if (!price) issues.push("không có giá");
  const regular = wp.regularPrice ?? 0;

  const weight = spec(specs, "trọng lượng", "khối lượng")?.match(/(\d+(?:[.,]\d+)?)\s*kg/i);
  const copper = /dây đồng/i.test(`${title} ${wp.description}`);

  // Tóm tắt (SEO, Merchant Center) cần ≥ 50 ký tự: mô tả ngắn, không đủ thì nối các đoạn đầu bài
  let description = clean(parse(wp.shortDescription).textContent);
  for (const b of blocks) {
    if (description.length >= 50) break;
    if (b.type === "paragraph") description = `${description} ${b.text}`.trim();
  }
  if (description.length < 50) description = `${title}. Hàng chính hãng, giao hàng toàn quốc.`;
  description = cut(description, 500);

  const body: ContentBlock[] = blocks.length ? blocks : [{ type: "paragraph", text: description }];
  if (images.length === 0) issues.push("không có ảnh");
  if (wp.type !== "simple") issues.push(`loại sản phẩm ${wp.type}, chỉ lấy giá chung`);

  const stock = wp.stock != null ? Math.max(0, Math.trunc(wp.stock)) : wp.stockStatus === "outofstock" ? 0 : null;

  const product: NewProduct = {
    slug: cleanSlug(wp.slug) || cleanSlug(title) || `sp-${wp.id}`,
    published: wp.status === "publish",
    name: cut(name, 200),
    shortName: cut(shortName, 120),
    headline: cut(title.length >= 10 ? title : `${name} – ${title}`, 255),
    model,
    brand,
    series: series && seriesText ? series : brand,
    categorySlug: guessCategory(title, cats, phase),
    phase,
    kva,
    inputMin: input ? Number(input[1]) : null,
    inputMax: input ? Number(input[2]) : null,
    output: cut(spec(specs, "điện áp đầu ra", "điện áp ra") ?? "", 255) || null,
    winding: copper ? "Dây đồng" : null,
    dimensions: cut(spec(specs, "kích thước")?.replace(/[.,;]+$/, "") ?? "", 120) || dimensionsFromBody(blocks),
    weightKg: weight ? Number(weight[1].replace(",", ".")) || null : null,
    highlights: [input && `${input[1]}–${input[2]}V`, copper && "Dây đồng"].filter((x): x is string => !!x),
    suitableFor: [],
    description,
    body,
    interiorImages: [],
    videos: [],
    variants: [
      {
        sku: wp.sku && /^[A-Za-z0-9-]{2,64}$/.test(wp.sku) ? wp.sku.toUpperCase() : `SP${wp.id}`,
        condition: guessCondition(title),
        price,
        compareAtPrice: regular > price ? regular : null,
        stock,
        clearance: /thanh lý|xả kho/i.test(title),
        images: images.slice(0, 30),
        inspection: [],
      },
    ],
  };
  return { product, issues };
}

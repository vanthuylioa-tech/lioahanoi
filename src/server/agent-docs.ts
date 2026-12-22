import "server-only";
import { categories } from "@/content/categories";
import { policies } from "@/content/policies";
import { articles } from "@/content/articles";
import { shippingText, site, storeAddress, vatText } from "@/content/site";
import { conditions } from "@/lib/conditions";
import { formatVnd } from "@/lib/format";
import type { ListingItem, Product } from "@/lib/types";
import { getListing } from "./catalog";

const abs = (path: string) => new URL(path, site.url).toString();
const link = (label: string, path: string, note?: string) => `- [${label}](${abs(path)})${note ? `: ${note}` : ""}`;

export const MCP_PATH = "/api/mcp";

const pages: [string, string, string][] = [
  ["Giới thiệu", "/gioi-thieu", "doanh nghiệp, cam kết hàng chính hãng"],
  ["Cửa hàng & liên hệ", "/cua-hang", "địa chỉ 3 cửa hàng ở Hà Nội, hotline, Zalo, bản đồ"],
  ["Bảng giá", "/bang-gia", "giá mọi máy đang có hàng"],
  ["Hướng dẫn chọn công suất", "/chon-cong-suat", "tính kVA theo thiết bị trong nhà, xưởng"],
  ["Báo giá", "/bao-gia", "gửi yêu cầu báo giá máy 3 pha, đơn hàng dự án"],
  ["Sửa chữa ổn áp", "/sua-chua-on-ap", "dịch vụ sửa ổn áp tại cửa hàng và tận nơi"],
  ["Thu mua ổn áp cũ", "/thu-mua-may-cu", "đổi máy cũ lấy máy mới, trừ tiền"],
  ["Tìm kiếm", "/tim-kiem?q=10kva", "tìm theo model, công suất, ví dụ DRI 10kVA"],
];

export function productLine(item: ListingItem) {
  const old = item.compareAtPrice ? ` (giá gốc ${formatVnd(item.compareAtPrice)})` : "";
  const stock = item.stock === 0 ? ", hết hàng" : "";
  return link(item.name, item.href, `${formatVnd(item.price)}${old}, ${conditions[item.condition].label}${stock}`);
}

/** Thông số, giá và mô tả một máy: cho công cụ MCP get_product và trợ lý tư vấn */
export function productMarkdown(product: Product) {
  const specs: [string, string | number | null][] = [
    ["Model", product.model],
    ["Hãng", product.brand],
    ["Công suất (kVA)", product.kva],
    ["Số pha", product.phase],
    ["Điện áp vào", product.inputMin && product.inputMax ? `${product.inputMin}–${product.inputMax}V` : null],
    ["Điện áp ra", product.output],
    ["Kích thước", product.dimensions],
    ["Khối lượng (kg)", product.weightKg],
  ];
  return [
    `# ${product.name}`,
    abs(`/san-pham/${product.slug}`),
    "",
    product.headline,
    "",
    ...specs.filter(([, v]) => v != null && v !== "").map(([k, v]) => `- ${k}: ${v}`),
    "",
    "## Giá",
    ...product.variants.map((v) => `- ${v.sku}: ${v.price.toLocaleString("vi-VN")} VND${v.stock === 0 ? " (hết hàng)" : ""}`),
    "",
    product.description,
  ].join("\n");
}

/** Bản Markdown của web: phục vụ /llms.txt và trang chủ khi trợ lý AI xin text/markdown */
export async function siteMarkdown() {
  const items = await getListing();
  const byCategory = categories
    .map((c) => ({ c, list: c.clearanceOnly ? items.filter((i) => i.clearance) : items.filter((i) => i.categorySlug === c.slug) }))
    .filter(({ list }) => list.length > 0);
  return [
    `# ${site.name}`,
    "",
    `> ${site.description}`,
    "",
    `${site.legalName}. Hotline ${site.hotline.display} hoặc ${site.hotline2.display}, Zalo ${site.zaloUrl}. Giá bằng VND. ${vatText}. ${shippingText}. Liên hệ để có giá dự án.`,
    "",
    "## Cửa hàng",
    ...site.stores.map((s) => `- ${site.name} ${s.name}: ${storeAddress(s)}`),
    "",
    "## Danh mục",
    ...byCategory.map(({ c, list }) => link(c.name, `/${c.slug}`, `${c.description} ${list.length} máy.`)),
    "",
    "## Trang chính",
    ...pages.map(([label, path, note]) => link(label, path, note)),
    "",
    "## Bài tư vấn",
    ...articles.map((a) => link(a.title, `/tu-van/${a.slug}`, a.description)),
    "",
    "## Chính sách",
    ...policies.map((p) => link(p.title, `/chinh-sach/${p.slug}`)),
    "",
    ...byCategory
      .filter(({ c }) => !c.clearanceOnly)
      .flatMap(({ c, list }) => [`## ${c.name}`, ...list.map(productLine), ""]),
    "## Dành cho trợ lý AI",
    link("Máy chủ MCP", MCP_PATH, "Streamable HTTP, công cụ search_products, list_category, get_product"),
    link("API sản phẩm (JSON)", "/api/products?q=dri%2010kva", "tham số q để tìm, danh-muc để lọc theo danh mục"),
    link("Sitemap", "/sitemap.xml"),
    "",
  ].join("\n");
}

/** Trang chủ Markdown dùng chung URL "/" với bản HTML nên không cho CDN giữ, tránh trả nhầm bản cho trình duyệt */
export function markdownResponse(body: string, type: "text/markdown" | "text/plain") {
  return new Response(body, {
    headers: {
      "Content-Type": `${type}; charset=utf-8`,
      "Cache-Control": type === "text/markdown" ? "private, no-store" : "public, max-age=300",
      Vary: "Accept",
    },
  });
}

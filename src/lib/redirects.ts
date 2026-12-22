import { categories } from "@/content/categories";
import { oldCategoryTarget, oldPageTarget, oldProducts } from "@/content/redirects";

/** Slug sạch: bỏ emoji, dấu, chữ hoa; chỉ giữ a-z0-9- (giống scripts/wordpress/map.ts) */
export function cleanSlug(raw: string) {
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {}
  return decoded
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "");
}

function productTarget(slug: string) {
  return Object.hasOwn(oldProducts, slug) ? oldProducts[slug] : `/san-pham/${slug}`;
}

/**
 * Trả về đường dẫn mới nếu URL là của web WordPress cũ, không thì null.
 * `search` là phần query của URL (có hoặc không có "?"); tham số quảng cáo do proxy giữ lại.
 */
export function resolveOldUrl(pathname: string, search = ""): string | null {
  let path: string;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  const segments = path.split("/").filter(Boolean);

  // Đường dẫn mặc định của WordPress: /?product=…, /?product_cat=…, /?page_id=…
  if (segments.length === 0 || segments[0] === "index.php") {
    const params = new URLSearchParams(search);
    const product = cleanSlug(params.get("product") ?? "");
    if (product) return productTarget(product);
    const category = cleanSlug((params.get("product_cat") ?? "").replace(/(\d)[.,](\d)/g, "$1-$2"));
    if (category) return oldCategoryTarget(category);
    if (params.has("page_id") || params.has("p") || params.has("post_type")) return "/";
    return segments.length ? "/" : null;
  }

  const last = cleanSlug(segments.at(-1) ?? "");
  if ((segments[0] === "san-pham" || segments[0] === "product") && segments.length === 2) {
    if (Object.hasOwn(oldProducts, last)) return oldProducts[last];
    // Slug cũ có emoji, chữ hoa…: chuyển về dạng sạch, là slug của sản phẩm đã nhập
    if (segments[0] === "product") return last ? `/san-pham/${last}` : "/";
    return last && last !== segments[1] ? `/san-pham/${last}` : null;
  }
  if (segments[0] === "product-category" || segments[0] === "danh-muc-san-pham") {
    return last ? oldCategoryTarget(last) : "/";
  }

  // Web đời trước WordPress: /on-ap-lioa-10kva.html, /lioa-chinh-hang-.html/bang-gia.html
  const file = segments.at(-1) ?? "";
  if (/\.html?$/i.test(file)) return oldPageTarget(cleanSlug(file.replace(/\.html?$/i, "").replace(/(\d)[.,](\d)/g, "$1-$2")));
  // …và vài bài không có đuôi .html
  if (
    segments.length === 1 &&
    (last === "lien-he" || /^((gia-)?(on-ap|bien-ap|lioa)-|tu-van-)/.test(last)) &&
    !categories.some((c) => c.slug === last)
  ) {
    return oldPageTarget(last);
  }
  return null;
}

/** Tham số của WordPress, không mang sang trang mới */
export const WORDPRESS_PARAMS = ["product", "product_cat", "page_id", "p", "post_type", "add-to-cart", "quantity"];

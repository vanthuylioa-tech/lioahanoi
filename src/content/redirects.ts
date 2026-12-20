/**
 * URL của web WordPress cũ (lioahanoi.com, WooCommerce) → trang mới (301).
 *
 * Web cũ dùng đường dẫn dạng `/?product=<slug>`, `/?product_cat=<slug>`. Sản phẩm chuyển sang bằng
 * `npm run migrate:wp` giữ slug cũ (đã bỏ emoji, chữ hoa), nên `/?product=<slug>` chuyển thẳng tới
 * `/san-pham/<slug>`, không cần khai báo. Đường dẫn đẹp `/product/<slug>/`, `/san-pham/<slug>/` cũng được nhận.
 *
 * Khi bỏ một sản phẩm (ví dụ bài trùng), thêm slug của nó vào `oldProducts`: link cũ trỏ về trang khác
 * thay vì báo 404, và mỗi lần khởi động web tự ẩn sản phẩm đó (dữ liệu vẫn còn trong MySQL).
 * Muốn bán lại thì xoá dòng ở đây trước, rồi bấm hiện trong trang quản trị.
 */
export const oldProducts: Record<string, string> = {};

/** Danh mục không theo quy tắc trong `oldCategoryTarget` */
export const oldCategories: Record<string, string> = {
  "lioa-nhat-linh": "/",
  "on-ap-lioa-1-pha": "/on-ap-lioa-1-pha",
  "on-ap-lioa-3-pha-kho": "/on-ap-3-pha-kho",
  "on-ap-lioa-3-pha-cu": "/on-ap-3-pha-kho",
};

/** Danh mục WooCommerce cũ → trang danh mục mới, kèm bộ lọc công suất nếu tên danh mục có kVA */
export function oldCategoryTarget(slug: string): string {
  if (Object.hasOwn(oldCategories, slug)) return oldCategories[slug];
  if (slug.startsWith("bien-ap-")) return "/bien-ap-ha-ap-3-pha";
  if (slug.startsWith("on-ap-lioa-3-pha-ngam-dau")) return "/on-ap-3-pha-ngam-dau";
  const kva = (m: RegExpMatchArray | null) => (m ? `?kva=${m[1]}${m[2] ? `.${m[2]}` : ""}` : "");
  // on-ap-lioa-3-pha-60kva
  const three = slug.match(/^on-ap-lioa-3-pha-(\d+)(?:-(\d+))?kva$/);
  if (three) return `/on-ap-3-pha-kho${kva(three)}`;
  // lioa-7-5kva (nhóm con của ổn áp 1 pha)
  const one = slug.match(/^lioa-(\d+)(?:-(\d+))?kva$/);
  if (one) return `/on-ap-lioa-1-pha${kva(one)}`;
  return "/";
}

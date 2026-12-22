import { site } from "./site";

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

/** Web máy cũ của shop: bài "lioa cũ", "thanh lý" của web cũ chuyển sang đây */
const used = (path: string) => `${site.usedSite.url}${path}`;

const kvaQuery = (kva: string | null) => (kva && Number(kva) > 0 ? `?kva=${Number(kva)}` : "");

/** "lioa-7-5kva", "sh-7500", "dri-30000ii" → công suất kVA dạng chữ */
function onePhaseKva(slug: string) {
  const named = slug.match(/(?:^|-)((?:0|2|7|12)-5|\d+)-?k(?:va|w)/);
  if (named) return named[1].replace("-", ".");
  const model = slug.match(/(?:^|-)(?:sh|dri{0,2}|dr1)-?(\d{3,5})(?:ii|-|$)/);
  return model ? String(Number(model[1]) / 1000) : null;
}

/** Máy 1 pha lớn nhất là 50kVA; bài cũ ghi 45kVA trở lên mà không nói số pha thì hầu hết là máy 3 pha */
function stabilizerPath(slug: string) {
  const kva = onePhaseKva(slug);
  if (kva && Number(kva) >= 45 && Number(kva) !== 50) return `/on-ap-3-pha-kho${kvaQuery(kva)}`;
  // Bài cũ gọi máy 7,5kVA là "7kva"
  return `/on-ap-lioa-1-pha${kvaQuery(kva === "7" ? "7.5" : kva)}`;
}

/** "on-ap-3-pha-kho-150kva", "on-ap-lioa-3-pha-kho-sh3-400k-3" → công suất kVA */
function threePhaseKva(slug: string) {
  return slug.match(/(?:^|-)(\d+)-?k(?:va|w)?(?:-|$)/)?.[1] ?? null;
}

/**
 * Bài viết của web lioahanoi.com đời trước WordPress (~930 trang đuôi `.html`, Google còn giữ một phần)
 * → trang mới cùng nội dung. Xét từ trên xuống, khớp dòng nào lấy dòng đó.
 */
const oldPages: [RegExp, string | ((slug: string) => string)][] = [
  [/(^|-)(doi-lioa-cu|doi-cu|thu-cu|thu-mua)(-|$)/, "/thu-mua-may-cu"],
  [/lioa-the-he-moi-khac|phan-biet-(sh|dri)/, "/tu-van/on-ap-lioa-sh-dri-drii-khac-nhau"],
  [/(^|-)(cu|thanh-ly|ton-kho)(-|$)/, (slug) =>
    /3-pha|(^|-)(sh3|dr3)(-|$)/.test(slug)
      ? used("/on-ap-3-pha-kho")
      : used(stabilizerPath(slug))],
  [/bao-hanh/, "/chinh-sach/bao-hanh"],
  [/(^|-)(sua|loi-hong)(-|$)/, "/sua-chua-on-ap"],
  [/dai-ly|dia-chi|cua-hang|showroom|lien-he|ban-do/, "/cua-hang"],
  [/bang-gia|bao-gia/, "/bang-gia"],
  [/giao-lap-dat|giao-hang|van-chuyen/, "/chinh-sach/giao-hang-lap-dat"],
  [/gioi-thieu/, "/gioi-thieu"],
  [/phan-biet|nhan-biet|hang-gia|hang-nhai/, "/tu-van/kiem-tra-on-ap-lioa-chinh-hang"],
  [/su-dung|bao-duong|lap-dat/, "/tu-van/su-dung-va-bao-duong-on-ap"],
  [/la-gi|nguyen-tac|nguyen-ly|nuoc-ngoai/, "/tu-van/on-ap-va-bien-ap-khac-nhau"],
  [/(cach|huong-dan|tu-van)-chon|chon-cong-suat/, "/tu-van/chon-cong-suat-on-ap-cho-gia-dinh"],
  [/bien-ap/, "/bien-ap-ha-ap-3-pha"],
  [/o-cam|day-cap|cap-dien/, "/o-cam-day-cap"],
  [/ngam-dau/, "/on-ap-3-pha-ngam-dau"],
  [/3-?pha|ba-pha|(^|-)(sh3|dr3|nm)(-|$)/, (slug) => `/on-ap-3-pha-kho${kvaQuery(threePhaseKva(slug))}`],
  [/gia-dinh|(^|-)chon-(mua|on-ap)|bao-nhieu-kw/, (slug) =>
    onePhaseKva(slug) ? stabilizerPath(slug) : "/tu-van/chon-cong-suat-on-ap-cho-gia-dinh"],
  [/(^|-)(lioa|on-ap|onap|kva)(-|$)|\dkva/, (slug) =>
    onePhaseKva(slug) || /1-pha|(^|-)(sh|dri|drii)(-|$)/.test(slug)
      ? stabilizerPath(slug)
      : /(^|-)gia(-|$)/.test(slug) ? "/bang-gia" : "/"],
];

/** Trang mới cho bài cũ `<slug>.html`; null nếu bài không liên quan gì tới ổn áp */
export function oldPageTarget(slug: string): string | null {
  const found = oldPages.find(([pattern]) => pattern.test(slug));
  if (!found) return null;
  return typeof found[1] === "string" ? found[1] : found[1](slug);
}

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

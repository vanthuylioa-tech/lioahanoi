import type { MetadataRoute } from "next";
import { articles } from "@/content/articles";
import { categories } from "@/content/categories";
import { policies } from "@/content/policies";
import { site } from "@/content/site";
import { capacityGroups, isIndexable } from "@/lib/seo";
import { getCategoryListing } from "@/server/catalog";
import { db } from "@/server/repositories";

/** Đọc MySQL mỗi lần mở: máy build không nối được MySQL nên không dựng sẵn được */
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await db.catalog.listProducts();
  const listings = await Promise.all(categories.map(async (c) => ({ c, items: await getCategoryListing(c.slug) })));
  const paths = [
    "",
    ...listings.flatMap(({ c, items }) =>
      items.length > 0 ? [`/${c.slug}`, ...capacityGroups(c, items).filter(isIndexable).map((g) => g.href)] : [],
    ),
    ...products.map((p) => `/san-pham/${p.slug}`),
    "/bang-gia",
    "/cua-hang",
    "/chon-cong-suat",
    "/sua-chua-on-ap",
    "/thu-mua-may-cu",
    "/bao-gia",
    "/gioi-thieu",
    "/tu-van",
    ...articles.map((a) => `/tu-van/${a.slug}`),
    ...policies.map((p) => `/chinh-sach/${p.slug}`),
  ];
  // Trang sản phẩm, bài tư vấn: lần sửa cuối của chính nó; trang khác hiện danh sách máy nên lấy lần sửa mới nhất
  const ownDates = new Map<string, string | undefined>([
    ...products.map((p) => [`/san-pham/${p.slug}`, p.updatedAt] as const),
    ...articles.map((a) => [`/tu-van/${a.slug}`, a.date] as const),
  ]);
  const latest = products.map((p) => p.updatedAt).filter(Boolean).sort().at(-1);
  return paths.map((path) => {
    const lastModified = ownDates.get(path) ?? latest;
    return { url: `${site.url}${path}`, ...(lastModified && { lastModified }) };
  });
}

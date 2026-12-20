import "server-only";
import { getCategory } from "@/content/categories";
import { toListing } from "@/lib/listing";
import { sortByDemand } from "@/lib/popularity";
import type { Product } from "@/lib/types";
import { db } from "./repositories";

/** Máy khách hay tìm lên đầu: trang chủ, danh mục, tìm kiếm đều theo thứ tự này */
export async function getListing() {
  return sortByDemand((await db.catalog.listProducts()).flatMap(toListing));
}

export async function getCategoryListing(categorySlug: string) {
  const category = getCategory(categorySlug);
  if (!category) return [];
  const items = await getListing();
  return category.clearanceOnly
    ? items.filter((i) => i.clearance)
    : items.filter((i) => i.categorySlug === categorySlug);
}

export function getProduct(slug: string) {
  return db.catalog.getProduct(slug);
}

/** Máy cùng danh mục, công suất gần nhất, mỗi model một thẻ */
export async function getRelated(product: Product, limit = 4) {
  const distance = (kva: number | null) => Math.abs((kva ?? 0) - (product.kva ?? 0));
  const seen = new Set<string>([product.model]);
  return (await getCategoryListing(product.categorySlug))
    .filter((i) => i.stock !== 0)
    .sort((a, b) => distance(a.kva) - distance(b.kva))
    .filter((i) => !seen.has(i.model) && seen.add(i.model))
    .slice(0, limit);
}

/** Bỏ dấu để "ổn áp 10 kva" khớp "Ổn áp LIOA DRI 10kVA" */
function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/(\d),(\d)/g, "$1.$2")
    .replace(/(\d)\s+kva/g, "$1kva")
    .replace(/(\d)\s+pha/g, "$1pha");
}

export async function searchListing(query: string) {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];
  return (await getListing()).filter((item) => {
    const words = normalize(
      [item.name, item.model, item.brand, item.series, item.phase && `${item.phase} pha`].filter(Boolean).join(" "),
    ).split(/[\s/]+/);
    return terms.every((term) => words.some((word) => word.startsWith(term)));
  });
}

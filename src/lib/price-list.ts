import { categories } from "@/content/categories";
import type { ListingItem } from "./types";

/** Máy còn hàng, nhóm theo danh mục thật (bỏ danh mục ảo "giá thanh lý"), xếp theo kVA rồi giá */
export function groupPriceList(listing: ListingItem[]) {
  const available = listing.filter((i) => i.stock !== 0);
  return categories
    .filter((c) => !c.clearanceOnly)
    .map((category) => ({
      category,
      items: available
        .filter((i) => i.categorySlug === category.slug)
        .sort((a, b) => (a.kva ?? 0) - (b.kva ?? 0) || a.price - b.price),
    }))
    .filter((g) => g.items.length > 0);
}

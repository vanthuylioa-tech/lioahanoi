import type { ListingItem, Product } from "./types";

/**
 * Máy còn hàng ở cỡ gần nhất LỚN HƠN `kva`, rẻ trước: gợi ý khi web chưa có đúng cỡ khách tìm.
 * Không gợi ý cỡ nhỏ hơn vì máy thiếu công suất sẽ quá tải.
 */
export function nextSizeUp(items: ListingItem[], kva: number, limit = 4) {
  const larger = items.filter((i) => i.stock !== 0 && i.kva !== null && i.kva > kva);
  const size = Math.min(...larger.map((i) => i.kva!));
  return larger
    .filter((i) => i.kva === size)
    .sort((a, b) => a.price - b.price)
    .slice(0, limit);
}

export function variantHref(slug: string, condition: string) {
  return `/san-pham/${slug}?tinh-trang=${condition}`;
}

export function toListing(product: Product): ListingItem[] {
  return product.variants.map((v) => ({
    sku: v.sku,
    href: variantHref(product.slug, v.condition),
    name: product.name,
    shortName: product.shortName,
    model: product.model,
    brand: product.brand,
    series: product.series,
    categorySlug: product.categorySlug,
    phase: product.phase,
    kva: product.kva,
    inputMin: product.inputMin,
    inputMax: product.inputMax,
    highlights: product.highlights,
    condition: v.condition,
    price: v.price,
    compareAtPrice: v.compareAtPrice,
    stock: v.stock,
    clearance: v.clearance,
    image: v.images[0] ?? null,
  }));
}

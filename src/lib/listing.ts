import type { ListingItem, Product } from "./types";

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

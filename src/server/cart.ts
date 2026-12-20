import "server-only";
import { variantHref } from "@/lib/listing";
import type { CartItemInput, Coupon, PricedCart } from "@/lib/types";
import { db } from "./repositories";

const MAX_QTY = 99;

function couponDiscount(coupon: Coupon, subtotal: number) {
  if (subtotal < coupon.minSubtotal) return 0;
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) return 0;
  const value = coupon.type === "percent" ? Math.floor((subtotal * coupon.value) / 100) : coupon.value;
  return Math.min(value, subtotal);
}

/** Tính lại giỏ hàng theo giá và tồn kho trên máy chủ. Không bao giờ tin giá gửi từ trình duyệt. */
export async function priceCart(items: CartItemInput[], couponCode?: string | null): Promise<PricedCart> {
  const bySku = new Map(
    (await db.catalog.listProducts()).flatMap((product) =>
      product.variants.map((variant) => [variant.sku, { product, variant }] as const),
    ),
  );

  const wanted = new Map<string, number>();
  for (const { sku, qty } of items) wanted.set(sku, (wanted.get(sku) ?? 0) + qty);

  const cart: PricedCart = {
    lines: [],
    unavailable: [],
    adjusted: [],
    subtotal: 0,
    discount: 0,
    coupon: null,
    total: 0,
  };

  for (const [sku, requested] of wanted) {
    const found = bySku.get(sku);
    if (!found || found.variant.stock === 0) {
      cart.unavailable.push(sku);
      continue;
    }
    const { product, variant } = found;
    const maxQty = Math.min(variant.stock ?? MAX_QTY, MAX_QTY);
    const qty = Math.min(requested, maxQty);
    if (qty < requested) cart.adjusted.push(sku);
    const lineTotal = qty * variant.price;
    cart.subtotal += lineTotal;
    cart.lines.push({
      sku,
      name: product.name,
      condition: variant.condition,
      href: variantHref(product.slug, variant.condition),
      image: variant.images[0] ?? null,
      qty,
      maxQty,
      unitPrice: variant.price,
      lineTotal,
    });
  }

  const coupon = couponCode ? await db.coupons.findByCode(couponCode.trim().toUpperCase()) : null;
  if (coupon) {
    cart.discount = couponDiscount(coupon, cart.subtotal);
    if (cart.discount > 0) cart.coupon = coupon.code;
  }
  cart.total = cart.subtotal - cart.discount;
  return cart;
}

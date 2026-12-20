"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CartButton } from "@/components/layout/cart-button";
import { ZaloLink } from "@/components/ui/contact-links";
import { Icon } from "@/components/ui/icons";
import { conditions } from "@/lib/conditions";
import { discountPercent } from "@/lib/format";
import { ProductPhoto } from "./product-photo";
import { useVariant } from "./variant-context";

const overlayButton = "flex size-11 items-center justify-center rounded-full bg-white shadow-card";

export function Gallery() {
  const { product, variant } = useVariant();
  const router = useRouter();
  const [selected, setSelected] = useState(0);
  const images = variant.images;
  const current = images[selected] ?? images[0] ?? null;
  const discount = discountPercent(variant.price, variant.compareAtPrice);

  async function share() {
    const data = { title: product.headline, url: window.location.href };
    try {
      if (navigator.share) await navigator.share(data);
      else await navigator.clipboard.writeText(data.url);
    } catch {
      // khách đóng bảng chia sẻ
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="relative aspect-square overflow-hidden bg-mist-200 max-md:-mx-4 md:rounded-[20px] md:border md:border-line lg:aspect-[5/4]">
        <ProductPhoto image={current} sizes="(min-width: 1024px) 620px, 100vw" priority whole />
        <div className="absolute inset-x-3 top-3 flex justify-between md:hidden">
          <button type="button" aria-label="Quay lại" onClick={() => router.back()} className={overlayButton}>
            <Icon name="back" />
          </button>
          <span className="flex gap-2">
            <button type="button" aria-label="Chia sẻ" onClick={share} className={overlayButton}>
              <Icon name="share" />
            </button>
            <CartButton className="rounded-full bg-white shadow-card" />
          </span>
        </div>
        <div className="absolute bottom-3 left-3 flex gap-1.5 md:top-4 md:bottom-auto md:left-4">
          {discount > 0 && (
            <span className="rounded-full bg-action px-3 py-1.5 text-xs font-bold text-white">-{discount}%</span>
          )}
          <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${conditions[variant.condition].badgeClass}`}>
            {conditions[variant.condition].label}
          </span>
        </div>
      </div>
      {images.length > 1 && (
        <div className="grid grid-cols-5 gap-2">
          {images.map((image, i) => (
            <button
              key={image.src}
              type="button"
              aria-label={image.alt}
              aria-pressed={image === current}
              onClick={() => setSelected(i)}
              className="relative aspect-square overflow-hidden rounded-xl border-2 border-line aria-pressed:border-action"
            >
              <ProductPhoto image={image} sizes="120px" />
            </button>
          ))}
        </div>
      )}
      {images.length === 0 && (
        <p className="text-sm leading-[21px] text-body">
          Muốn xem ảnh, tem và số seri của đúng máy này?{" "}
          <ZaloLink placement="product_gallery" className="font-bold text-link underline">
            Nhắn Zalo để nhận ngay
          </ZaloLink>
        </p>
      )}
    </div>
  );
}

import Link from "next/link";
import { CallLink } from "@/components/ui/contact-links";
import { Icon } from "@/components/ui/icons";
import { discountPercent } from "@/lib/format";
import type { ListingItem } from "@/lib/types";
import { AddToCartButton } from "./add-to-cart-button";
import { ConditionBadge } from "./condition-badge";
import { Price } from "./price";
import { ProductPhoto } from "./product-photo";

/** Càng ít máy, thanh càng đầy */
function stockBarWidth(stock: number) {
  return `${Math.max(20, 100 - stock * 10)}%`;
}

export function ProductCard({
  item,
  layout = "catalog",
  showStockBar = false,
  className = "",
}: {
  item: ListingItem;
  /** catalog: ảnh 4:3, có nút thêm giỏ · featured: ảnh vuông · compact: thẻ nhỏ không có nút */
  layout?: "catalog" | "featured" | "compact";
  showStockBar?: boolean;
  className?: string;
}) {
  const discount = discountPercent(item.price, item.compareAtPrice);
  const soldOut = item.stock === 0;
  const tags = layout === "catalog" && item.stock ? [...item.highlights, `Còn ${item.stock}`] : item.highlights;

  return (
    <article
      className={`group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-white transition duration-300 hover:-translate-y-1 hover:border-action/40 hover:shadow-card md:rounded-[18px] ${className}`}
    >
      <div
        className={`relative overflow-hidden [&>img]:transition-transform [&>img]:duration-500 group-hover:[&>img]:scale-105 ${layout === "featured" ? "aspect-square" : "aspect-square md:aspect-[4/3]"}`}
      >
        <ProductPhoto image={item.image} sizes="(min-width: 1024px) 290px, (min-width: 768px) 33vw, 50vw" />
        <div className="absolute top-2 left-2 flex flex-wrap gap-1 md:top-2.5 md:left-2.5 lg:top-3 lg:left-3">
          {discount > 0 && (
            <span className="rounded-full bg-action px-2.5 py-1 text-[11px] font-bold text-white lg:text-xs">
              -{discount}%
            </span>
          )}
          <ConditionBadge condition={item.condition} className="shadow-sm" />
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-2.5 md:gap-2 md:p-3 lg:p-4">
        <h3 className="text-sm leading-[19px] font-bold md:text-[15px] lg:text-base lg:leading-[22px]">
          {/* Lớp phủ giúp bấm cả thẻ mà trình đọc màn hình chỉ thấy một liên kết */}
          <Link href={item.href} className="no-underline after:absolute after:inset-0">
            <span className="lg:hidden">{item.shortName}</span>
            <span className="hidden lg:inline">{item.name}</span>
          </Link>
        </h3>
        {layout !== "compact" && (
          <div className="flex flex-wrap gap-1.5 text-[11px] text-body lg:text-xs">
            {tags.map((tag) => (
              <span key={tag} className="rounded-md bg-mist px-2 py-[3px]">
                {tag}
              </span>
            ))}
          </div>
        )}
        <div className="mt-auto pt-1">
          <Price price={item.price} compareAt={item.compareAtPrice} />
        </div>
        {showStockBar && !!item.stock && item.stock <= 5 && (
          <div className="flex flex-col gap-1">
            <span className="h-1.5 rounded-full bg-action-100">
              <span className="block h-full rounded-full bg-action" style={{ width: stockBarWidth(item.stock) }} />
            </span>
            <span className="text-[11px] font-semibold text-action-700 lg:text-xs">Chỉ còn {item.stock} máy</span>
          </div>
        )}
        {layout !== "compact" && (
          <div className="relative z-10 flex gap-1.5 lg:gap-2">
            <CallLink
              placement="product_card"
              className="btn h-11 flex-1 rounded-[10px]! btn-primary gap-1.5! px-2! text-[13px] whitespace-nowrap md:text-sm"
            >
              <Icon name="phone" size={16} className="shrink-0" />
              {layout === "featured" ? "Gọi đặt hàng" : "Gọi đặt"}
            </CallLink>
            {layout === "catalog" &&
              (soldOut ? (
                <span className="btn hidden h-11 flex-1 rounded-[10px]! bg-line px-2! text-sm text-muted md:inline-flex">
                  Hết hàng
                </span>
              ) : (
                <AddToCartButton
                  sku={item.sku}
                  name={item.name}
                  condition={item.condition}
                  price={item.price}
                  className="btn hidden h-11 flex-1 rounded-[10px]! btn-outline px-1! text-sm whitespace-nowrap md:inline-flex"
                >
                  Thêm giỏ
                </AddToCartButton>
              ))}
          </div>
        )}
      </div>
    </article>
  );
}

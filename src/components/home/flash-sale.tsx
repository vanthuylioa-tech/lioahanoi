"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ProductCard } from "@/components/product/product-card";
import { Icon } from "@/components/ui/icons";
import { discountPercent } from "@/lib/format";
import type { ListingItem } from "@/lib/types";

const tabs: { id: string; label: string; match: (i: ListingItem) => boolean }[] = [
  { id: "all", label: "Tất cả", match: () => true },
  { id: "1", label: "1 pha", match: (i) => i.phase === 1 },
  { id: "3", label: "3 pha", match: (i) => i.phase === 3 },
  { id: "sale", label: "Đang giảm giá", match: (i) => discountPercent(i.price, i.compareAtPrice) > 0 },
];

/**
 * Khối sản phẩm có nút lọc 1 pha / 3 pha / đang giảm giá. Web hàng mới dùng cho "Máy mới có sẵn";
 * tiêu đề và link "Xem tất cả" truyền vào, mặc định vẫn là giá thanh lý như lioacu.
 */
export function FlashSale({
  items,
  endsAt,
  title = "Giá thanh lý hôm nay",
  href = "/gia-thanh-ly",
  groupLabel = "Lọc máy thanh lý",
}: {
  items: ListingItem[];
  endsAt: string | null;
  title?: string;
  href?: string;
  groupLabel?: string;
}) {
  const [tab, setTab] = useState(tabs[0]);
  const visible = items.filter(tab.match).slice(0, 8);
  if (items.length === 0) return null;

  return (
    <section data-reveal="block" className="overflow-hidden rounded-[20px] border border-line bg-white">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 panel-brand sheen px-4 py-3.5 text-white lg:px-6">
        <h2 className="flex items-center gap-2 text-lg font-extrabold lg:text-[22px]">
          <Icon name="bolt" filled size={22} className="hero-blink shrink-0 text-volt" />
          {title}
        </h2>
        {endsAt && <Countdown endsAt={endsAt} />}
        <Link href={href} className="ml-auto text-sm font-semibold underline">
          Xem tất cả
        </Link>
      </div>
      <div className="flex flex-col gap-4 p-3 md:p-4 lg:p-6">
        <div role="group" aria-label={groupLabel} className="no-scrollbar flex gap-2 overflow-x-auto">
          {tabs.map((t) => (
            <button key={t.id} type="button" className="chip" aria-pressed={tab.id === t.id} onClick={() => setTab(t)}>
              {t.label}
            </button>
          ))}
        </div>
        <div data-reveal="items" className="grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
          {visible.map((item) => (
            <ProductCard key={item.sku} item={item} layout="featured" showStockBar />
          ))}
        </div>
      </div>
    </section>
  );
}

export function Countdown({ endsAt }: { endsAt: string }) {
  const end = new Date(endsAt).getTime();
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setLeft(Math.max(0, Math.floor((end - Date.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [end]);

  if (!left) return null;
  const days = Math.floor(left / 86400);
  const parts = [Math.floor((left % 86400) / 3600), Math.floor((left % 3600) / 60), left % 60];
  return (
    <span className="flex items-center gap-1.5 text-sm font-semibold tabular-nums">
      Kết thúc sau {days > 0 && `${days} ngày`}
      {parts.map((n, i) => (
        <span key={i} className="rounded-md bg-coal px-2 py-1">
          {String(n).padStart(2, "0")}
        </span>
      ))}
    </span>
  );
}

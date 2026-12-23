import type { ReactNode } from "react";
import { Countdown } from "@/components/home/flash-sale";
import { ProductCard } from "@/components/product/product-card";
import { ZaloLink } from "@/components/ui/contact-links";
import { Icon, type IconName } from "@/components/ui/icons";
import { noel } from "@/content/noel";
import { site, warrantyText } from "@/content/site";
import type { ListingItem } from "@/lib/types";

/** Vị trí, cỡ và nhịp rơi của từng bông tuyết: ghi cố định để máy chủ và trình duyệt vẽ giống nhau */
const snow = [
  { left: "4%", size: 5, duration: 9, delay: -2 },
  { left: "13%", size: 3, duration: 12, delay: -7 },
  { left: "22%", size: 6, duration: 10, delay: -4 },
  { left: "34%", size: 4, duration: 13, delay: -10 },
  { left: "45%", size: 3, duration: 9, delay: -6 },
  { left: "55%", size: 5, duration: 11, delay: -1 },
  { left: "66%", size: 4, duration: 12, delay: -8 },
  { left: "76%", size: 6, duration: 10, delay: -5 },
  { left: "87%", size: 3, duration: 13, delay: -3 },
  { left: "95%", size: 5, duration: 9, delay: -9 },
];

function PineTree() {
  return (
    <svg viewBox="0 0 48 60" aria-hidden="true" className="h-14 w-11 shrink-0 lg:h-18 lg:w-14">
      <rect x="20.5" y="48" width="7" height="10" rx="1.5" fill="#8a5a34" />
      <path d="M24 8 38 26H31L42 40H34L46 52H2L14 40H6L17 26H10Z" fill="#2f9e68" />
      <path d="M24 8 38 26H31L42 40H34L46 52H24Z" fill="#23855a" />
      <path d="m24 1 2.2 4.6 5 .7-3.6 3.5.9 5L24 12.4l-4.5 2.4.9-5L16.8 6.3l5-.7Z" className="fill-volt" />
      <circle cx="20" cy="24" r="2.2" fill="#ff6b5e" />
      <circle cx="29" cy="33" r="2.2" className="fill-volt" />
      <circle cx="17" cy="38" r="2.2" fill="#fff" />
      <circle cx="34" cy="47" r="2.2" fill="#ff6b5e" />
      <circle cx="13" cy="48" r="2.2" className="fill-volt" />
    </svg>
  );
}

/** Khu Sale Noel. `children` là ô thêm vào cuối lưới máy. */
export function NoelSale({ items, children }: { items: ListingItem[]; children?: ReactNode }) {
  if (items.length === 0) return null;
  const perks: { icon: IconName; text: string }[] = [
    ...(site.freeShipping ? [{ icon: "truck" as const, text: "Miễn phí giao hàng" }] : []),
    { icon: "shield", text: warrantyText },
    { icon: "pin", text: `Xem máy tại ${site.stores.length} cửa hàng Hà Nội` },
  ];

  return (
    <section
      id="noel"
      aria-labelledby="noel-title"
      data-reveal="block"
      className="panel-noel relative overflow-hidden rounded-[24px] p-3 text-white md:p-5 lg:p-7"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {snow.map((s) => (
          <span
            key={s.left}
            className="snowflake"
            style={{
              left: s.left,
              width: s.size,
              height: s.size,
              animationDuration: `${s.duration}s`,
              animationDelay: `${s.delay}s`,
            }}
          />
        ))}
      </div>

      <div className="relative flex flex-col gap-4 lg:gap-6">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 px-1 pt-1">
          <div className="flex min-w-0 items-center gap-3 lg:gap-4">
            <PineTree />
            <div className="flex min-w-0 flex-col gap-1">
              <h2 id="noel-title" className="text-[26px] leading-8 font-extrabold text-volt lg:text-4xl lg:leading-11">
                {noel.title}
              </h2>
              <p className="text-sm leading-5 text-white/90 lg:text-base lg:leading-6">{noel.intro}</p>
            </div>
          </div>
          <div className="lg:ml-auto">
            <Countdown endsAt={noel.endsAt} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-ink md:gap-4 lg:grid-cols-4">
          {items.map((item) => (
            <ProductCard key={item.sku} item={item} layout="featured" showStockBar />
          ))}
          {children}
        </div>

        <div className="flex flex-col gap-3 px-1 pb-1 md:flex-row md:items-center md:justify-between">
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
            {perks.map((p) => (
              <li key={p.text} className="flex items-center gap-2">
                <Icon name={p.icon} size={18} className="shrink-0 text-volt" />
                {p.text}
              </li>
            ))}
          </ul>
          <ZaloLink placement="noel" className="btn btn-volt h-12 shrink-0">
            Nhắn Zalo giữ máy
          </ZaloLink>
        </div>
        {!site.priceIncludesVat && <p className="px-1 text-xs text-white/80">Giá chưa gồm thuế VAT.</p>}
      </div>
    </section>
  );
}

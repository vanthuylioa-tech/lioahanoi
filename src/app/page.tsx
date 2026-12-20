import type { Metadata } from "next";
import Link from "next/link";
import { LeadForm } from "@/components/forms/lead-form";
import { Finder } from "@/components/home/finder";
import { ClearanceArt, StabilizerArt, TradeInArt } from "@/components/home/hero-art";
import { BannerSlide, Slide } from "@/components/home/hero-slides";
import { FactoryArt, HouseArt, ShopArt } from "@/components/home/need-art";
import { HeroCarousel } from "@/components/home/hero-carousel";
import { FlashSale } from "@/components/home/flash-sale";
import { ShopShell } from "@/components/layout/shop-shell";
import { CallLink, ZaloLink } from "@/components/ui/contact-links";
import { FaqList } from "@/components/ui/faq-list";
import { Icon, type IconName } from "@/components/ui/icons";
import { JsonLd } from "@/components/ui/json-ld";
import { SectionTitle } from "@/components/ui/section-title";
import { StoreCards } from "@/components/ui/store-cards";
import { homeFaq } from "@/content/faq";
import { site, usedSiteUrl } from "@/content/site";
import { formatShortVnd } from "@/lib/format";
import { homeSchema } from "@/lib/structured-data";
import type { ListingItem } from "@/lib/types";
import { getListing } from "@/server/catalog";
import { db } from "@/server/repositories";

/** Đọc MySQL mỗi lần mở: máy build không nối được MySQL nên không dựng sẵn được */
export const dynamic = "force-dynamic";
export const metadata: Metadata = { alternates: { canonical: "/" } };

/** `external`: link sang web máy cũ lioacu.com, mở tab mới */
const shortcuts: { label: string; href: string; icon: IconName; note?: string; tile?: string; external?: boolean }[] = [
  { label: "Ổn áp 1 pha", href: "/on-ap-lioa-1-pha", icon: "onePhase" },
  { label: "Ổn áp 3 pha khô", href: "/on-ap-3-pha-kho", icon: "threePhase" },
  { label: "3 pha ngâm dầu", href: "/on-ap-3-pha-ngam-dau", icon: "oil" },
  { label: "Biến áp hạ áp", href: "/bien-ap-ha-ap-3-pha", icon: "transformer" },
  { label: "Ổ cắm · Dây cáp", href: "/o-cam-day-cap", icon: "socket" },
  { label: "Chọn công suất", href: "/chon-cong-suat", icon: "pulse", note: "Tính theo thiết bị", tile: "bg-coal text-volt" },
  { label: "Thu cũ đổi mới", href: "/thu-mua-may-cu", icon: "rotate", note: "Trừ tiền vào máy mới", tile: "bg-coal text-volt" },
  {
    label: "Máy cũ giá rẻ ↗",
    href: usedSiteUrl("home-shortcut"),
    icon: "tag",
    note: "Sang web LIOA Cũ",
    tile: "bg-volt text-coal",
    external: true,
  },
];

const needs = [
  {
    title: "Hộ gia đình",
    Art: HouseArt,
    range: "3 – 10kVA",
    text: "Điều hoà, tủ lạnh, bình nóng lạnh, TV.",
    href: "/on-ap-lioa-1-pha",
  },
  {
    title: "Cửa hàng · Văn phòng",
    Art: ShopArt,
    range: "10 – 30kVA",
    text: "Tủ đông, máy tính, điều hoà nhiều phòng.",
    href: "/on-ap-lioa-1-pha",
  },
  {
    title: "Nhà xưởng 3 pha",
    Art: FactoryArt,
    range: "30 – 2000kVA",
    text: "Máy CNC, máy nén khí, dây chuyền sản xuất.",
    href: "/on-ap-3-pha-kho",
  },
];

const promises: { icon: IconName; title: string; text: string }[] = [
  { icon: "shield", title: "Hàng mới 100%", text: "Nguyên đai nguyên kiện, còn nguyên tem nhãn và số seri của hãng." },
  { icon: "tag", title: "Giá chiết khấu", text: "Báo giá rõ từng máy trước khi đặt, không phát sinh." },
  { icon: "bolt", title: "Chạy thử trước khi giao", text: "Cắm tải chạy thử, quay video gửi bạn qua Zalo." },
  { icon: "truck", title: "Giao, lắp & bảo hành", text: "Giao toàn quốc, lắp đặt tận nơi, bảo hành tại cửa hàng." },
];

export default async function HomePage() {
  const [listing, banners] = await Promise.all([getListing(), db.banners.listLive().catch(() => [])]);
  const available = listing.filter((i) => i.stock !== 0);
  const discountOf = (i: ListingItem) => (i.compareAtPrice ? Math.round((1 - i.price / i.compareAtPrice) * 100) : 0);
  /** Khối "Máy mới có sẵn": máy có ảnh lên trước, rồi máy đang giảm nhiều */
  const showcase = [...available].sort((a, b) => Number(!!b.image) - Number(!!a.image) || discountOf(b) - discountOf(a));
  const reviews = site.googleReviews;
  /** "79 máy · từ 1,9tr" dưới tên danh mục */
  const summary = (href: string) => {
    const items = available.filter((i) => `/${i.categorySlug}` === href);
    return items.length > 0
      ? `${items.length} máy · từ ${formatShortVnd(Math.min(...items.map((i) => i.price)))}`
      : "Liên hệ báo giá";
  };
  const allStats: { icon: IconName; value: string | null; label: string }[] = [
    { icon: "award", value: "34 năm", label: "Thương hiệu LIOA" },
    { icon: "globe", value: "50+ nước", label: "LIOA xuất khẩu" },
    { icon: "pin", value: `${site.stores.length} cửa hàng`, label: "Tại Hà Nội" },
    {
      icon: "truck",
      value: site.deliveredCount && `${site.deliveredCount} máy`,
      label: "Đã giao",
    },
  ];
  const stats = allStats.filter((s) => s.value);

  return (
    <ShopShell>
      <main>
        <section className="bg-linear-to-b from-mist-200 to-mist pt-4 pb-24 text-white md:pt-6 lg:pb-28">
          <div className="container-page">
            <HeroCarousel>
              <Slide art={<StabilizerArt />}>
                <h1 className="text-[28px] leading-[36px] font-extrabold md:text-[40px] md:leading-[48px] lg:text-5xl lg:leading-[56px]">
                  Ổn áp LIOA chính hãng — <span className="text-volt">hàng mới 100%, giá chiết khấu</span>
                </h1>
                <p className="max-w-[540px] text-[15px] leading-6 text-white/85 md:text-lg md:leading-7">
                  Nguyên đai nguyên kiện, đủ dòng 1 pha, 3 pha, biến áp. Xem máy tại {site.stores.length} cửa hàng Hà Nội hoặc
                  nhận video chạy tải qua Zalo.
                </p>
                <div className="hidden gap-3 md:flex">
                  <CallLink placement="hero" className="btn sheen h-13 btn-white">
                    <Icon name="phone" size={18} className="ring-phone shrink-0" />
                    Gọi {site.hotline.display}
                  </CallLink>
                  <ZaloLink placement="hero" className="btn h-13 btn-zalo">
                    Chat Zalo
                  </ZaloLink>
                </div>
              </Slide>
              {banners.map((b, i) => (
                <BannerSlide key={b.id} banner={b} eager={i === 0} />
              ))}
              <Slide art={<TradeInArt />} tag="Thu cũ đổi mới">
                <p className="text-[28px] leading-[36px] font-extrabold md:text-[40px] md:leading-[48px] lg:text-5xl lg:leading-[56px]">
                  Lên đời máy mới, <span className="text-volt">máy cũ trừ thẳng vào tiền</span>
                </p>
                <p className="max-w-[540px] text-[15px] leading-6 text-white/85 md:text-lg md:leading-7">
                  Thu ổn áp LIOA, Standa cũ tại Hà Nội, trừ vào giá máy mới bạn chọn. Gửi ảnh máy qua Zalo để nhận báo giá.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Link href="/thu-mua-may-cu" className="btn h-13 btn-volt">
                    Xem cách thu mua →
                  </Link>
                  <ZaloLink placement="hero-trade-in" className="btn h-13 btn-zalo">
                    Gửi ảnh qua Zalo
                  </ZaloLink>
                </div>
              </Slide>
              <Slide art={<ClearanceArt discount={0} />} tag={`Máy cũ · ${site.usedSite.name}`}>
                <p className="text-[28px] leading-[36px] font-extrabold md:text-[40px] md:leading-[48px] lg:text-5xl lg:leading-[56px]">
                  Cần rẻ hơn? <span className="text-volt">Xem máy cũ đã chạy tải</span>
                </p>
                <p className="max-w-[540px] text-[15px] leading-6 text-white/85 md:text-lg md:leading-7">
                  Ổn áp tồn kho, siêu lướt và đã qua sử dụng của cùng hệ thống cửa hàng, bán trên web{" "}
                  {new URL(site.usedSite.url).host}. Máy nào cũng chạy tải trước khi giao.
                </p>
                <a href={usedSiteUrl("home-hero")} target="_blank" rel="noopener" className="btn h-13 self-start btn-volt">
                  Xem máy cũ giá rẻ ↗
                </a>
              </Slide>
            </HeroCarousel>
          </div>
        </section>

        <div className="container-page relative -mt-16 flex flex-col gap-10 pb-12 lg:-mt-18 lg:gap-16 lg:pb-16">
          <nav
            aria-label="Danh mục nổi bật"
            data-reveal="items"
            className="grid grid-cols-2 gap-1.5 rounded-[24px] border border-line bg-white p-2 shadow-card md:gap-2 md:p-3 lg:grid-cols-4 lg:p-4"
          >
            {shortcuts.map((s) => (
              <Link
                key={s.href}
                href={s.href}
                {...(s.external && { target: "_blank", rel: "noopener" })}
                className="group flex items-center gap-2.5 rounded-2xl p-2 no-underline transition-colors hover:bg-action-50 md:gap-3.5 md:p-3"
              >
                <span
                  className={`flex size-12 shrink-0 items-center justify-center rounded-2xl shadow-[inset_0_1px_0_rgb(255_255_255/0.3)] transition duration-300 group-hover:scale-105 group-hover:-rotate-4 md:size-15 ${s.tile ?? "bg-linear-to-br from-[#3a78d4] to-action-700 text-white"}`}
                >
                  <Icon name={s.icon} size={28} strokeWidth={1.8} className="shrink-0 max-md:size-6" />
                </span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <b className="text-[13px] leading-[18px] md:text-base md:leading-[22px]">{s.label}</b>
                  <span className="text-[11px] leading-4 text-body md:text-[13px]">{s.note ?? summary(s.href)}</span>
                </span>
              </Link>
            ))}
          </nav>

          <Finder items={available.map(({ phase, kva }) => ({ phase, kva }))} />

          <dl
            data-reveal="items"
            className="-mt-4 flex divide-x divide-line rounded-[20px] border border-line bg-white py-4 lg:-mt-8 lg:py-6"
          >
            {stats.map((s) => (
              <div key={s.label} className="flex flex-1 items-center justify-center gap-4 px-2 text-center md:text-left">
                <span className="hidden size-13 items-center justify-center rounded-full bg-action-50 text-action md:flex">
                  <Icon name={s.icon} size={26} strokeWidth={1.8} />
                </span>
                <div className="flex flex-col-reverse">
                  <dt className="text-xs text-body md:text-sm">{s.label}</dt>
                  <dd className="text-lg font-extrabold text-action md:text-2xl lg:text-[28px]">{s.value}</dd>
                </div>
              </div>
            ))}
          </dl>

          <FlashSale
            items={showcase}
            endsAt={site.flashSaleEndsAt}
            title="Máy mới có sẵn"
            href="/on-ap-lioa-1-pha"
            groupLabel="Lọc máy mới"
          />

          <section className="flex flex-col gap-5">
            <SectionTitle eyebrow="Gợi ý nhanh">Chọn công suất theo nhu cầu</SectionTitle>
            <div data-reveal="items" className="grid gap-3 md:grid-cols-3 md:gap-4">
              {needs.map((n) => (
                <Link
                  key={n.title}
                  href={n.href}
                  className="group flex flex-col overflow-hidden rounded-[20px] border border-line bg-white no-underline transition duration-300 hover:-translate-y-1 hover:border-action/40 hover:shadow-card"
                >
                  <span className="bg-linear-to-b from-action-50 to-action-100 px-6 pt-5">
                    <n.Art />
                  </span>
                  <span className="flex flex-1 flex-col gap-1.5 p-5 lg:p-6">
                    <span className="text-sm font-semibold text-body">{n.title}</span>
                    <b className="text-2xl font-extrabold text-action lg:text-[28px] lg:leading-9">{n.range}</b>
                    <span className="text-[15px] leading-6 text-body">{n.text}</span>
                    <span className="mt-auto pt-2 text-sm font-bold text-action-700">
                      Xem máy <span className="inline-block transition-transform group-hover:translate-x-1">→</span>
                    </span>
                  </span>
                </Link>
              ))}
            </div>
            <p className="rounded-[14px] bg-volt-50 px-4 py-3.5 text-[15px] leading-6 text-volt-800">
              <b>Mẹo tính nhanh:</b> tổng công suất thiết bị dùng cùng lúc × 1,5. Thiết bị có động cơ (điều hoà, máy
              bơm, máy nén) × 2–3.{" "}
              <Link href="/chon-cong-suat" className="font-bold underline">
                Tính ngay
              </Link>
            </p>
          </section>

          <section className="flex flex-col gap-7 rounded-[24px] border border-line bg-white p-5 md:p-8 lg:gap-10 lg:p-10">
            <SectionTitle eyebrow="4 cam kết">Mua LIOA chính hãng, yên tâm từ lúc đặt</SectionTitle>
            <ol data-reveal="items" className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 lg:gap-8">
              {promises.map((s, i) => (
                <li
                  key={s.title}
                  className="relative flex gap-4 not-last:after:absolute not-last:after:border-dashed not-last:after:border-action/35 max-md:not-last:after:top-16 max-md:not-last:after:-bottom-5 max-md:not-last:after:left-7 max-md:not-last:after:border-l-2 lg:flex-col lg:not-last:after:top-8 lg:not-last:after:right-[-24px] lg:not-last:after:left-20 lg:not-last:after:border-t-2"
                >
                  <span className="relative flex size-14 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-[#3a78d4] to-action-700 text-white lg:size-16">
                    <Icon name={s.icon} size={28} strokeWidth={1.8} />
                    <span className="absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full bg-volt text-xs font-extrabold text-coal ring-3 ring-white">
                      {i + 1}
                    </span>
                  </span>
                  <span className="flex flex-col gap-1">
                    <b className="text-lg">{s.title}</b>
                    <span className="text-[15px] leading-6 text-body">{s.text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </section>

          <aside
            data-reveal="block"
            className="flex flex-col gap-4 rounded-[20px] border-2 border-dashed border-volt bg-volt-50 p-5 md:flex-row md:items-center md:gap-6 md:p-6"
          >
            <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-volt text-coal">
              <Icon name="tag" size={28} strokeWidth={1.8} />
            </span>
            <div className="flex flex-1 flex-col gap-1">
              <b className="text-lg leading-6 lg:text-xl">Ngân sách hạn chế? Xem máy cũ giá mềm hơn</b>
              <p className="text-[15px] leading-6 text-body">
                Cùng {site.stores.length} cửa hàng ở Hà Nội, máy tồn kho, siêu lướt và đã qua sử dụng được bán riêng trên{" "}
                <b className="text-ink">{site.usedSite.name}</b>: kiểm tra tải trước khi giao, có video máy thật.
              </p>
            </div>
            <a
              href={usedSiteUrl("home-band")}
              target="_blank"
              rel="noopener"
              className="btn sheen h-12 shrink-0 btn-volt md:px-6!"
            >
              Xem máy cũ tại {new URL(site.usedSite.url).host} ↗
            </a>
          </aside>

          {reviews && (
            <section className="grid gap-6 rounded-[20px] border border-line bg-white p-5 lg:grid-cols-[260px_1fr] lg:p-8">
              <div className="flex flex-col gap-2">
                <h2 className="text-xl font-bold">Đánh giá trên Google</h2>
                <b className="text-5xl font-extrabold">{reviews.rating.toString().replace(".", ",")}</b>
                <span className="text-sm text-body">{reviews.count} đánh giá</span>
                {(["5★", "4★", "3★", "1–2★"] as const).map((label, i) => (
                  <span key={label} className="flex items-center gap-2 text-xs">
                    <span className="w-8">{label}</span>
                    <span className="h-1.5 flex-1 rounded-full bg-mist-200">
                      <span
                        className="block h-full rounded-full bg-star"
                        style={{ width: `${reviews.breakdown[i]}%` }}
                      />
                    </span>
                  </span>
                ))}
                <a href={reviews.url} target="_blank" rel="noopener" className="text-sm font-bold text-link underline">
                  Xem trên Google Maps
                </a>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {reviews.quotes.map((q) => (
                  <blockquote key={q.author} className="flex flex-col gap-2 rounded-[14px] bg-mist p-4">
                    <p className="text-[15px] leading-6">“{q.text}”</p>
                    <footer className="text-[13px] text-body">
                      <b className="text-ink">{q.author}</b> · {q.context}
                    </footer>
                  </blockquote>
                ))}
              </div>
            </section>
          )}

          <div data-reveal="items" className="grid gap-10 lg:grid-cols-2 lg:gap-8">
            <section className="flex flex-col gap-4">
              <SectionTitle eyebrow="Giải đáp">Câu hỏi thường gặp</SectionTitle>
              <FaqList items={homeFaq} />
            </section>
            <section className="flex flex-col gap-4">
              <SectionTitle eyebrow={`${site.stores.length} địa chỉ Hà Nội`}>Xem máy tại cửa hàng</SectionTitle>
              <StoreCards />
            </section>
          </div>

          <section data-reveal="block" className="grid items-center gap-5 rounded-[20px] panel-brand p-5 text-white md:p-8 lg:grid-cols-[1fr_1.2fr] lg:gap-10 lg:p-10">
            <div className="flex flex-col gap-2">
              <h2 className="text-2xl leading-8 font-extrabold lg:text-[32px] lg:leading-10">
                Không chắc cần bao nhiêu kVA?
              </h2>
              <p className="text-[15px] leading-6">Để lại số điện thoại, kỹ thuật viên gọi lại tính giúp, miễn phí.</p>
            </div>
            <LeadForm
              kind="goi-lai"
              submitLabel="Gọi lại cho tôi"
              submitClassName="btn-volt"
              className="grid gap-3 sm:grid-cols-[1fr_auto]"
            />
          </section>
        </div>
        <JsonLd data={homeSchema(available.slice(0, 24))} />
      </main>
    </ShopShell>
  );
}

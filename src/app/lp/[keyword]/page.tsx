import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Assistant } from "@/components/assistant/assistant";
import { HoldButton } from "@/components/forms/hold-button";
import { LeadForm } from "@/components/forms/lead-form";
import { ContactBar } from "@/components/layout/contact-bar";
import { Logo } from "@/components/layout/logo";
import { ConditionBadge } from "@/components/product/condition-badge";
import { Price } from "@/components/product/price";
import { ProductPhoto } from "@/components/product/product-photo";
import { CallLink, ZaloLink } from "@/components/ui/contact-links";
import { Icon } from "@/components/ui/icons";
import { getLanding, pickLandingItems, usedLandingPath } from "@/content/landings";
import { SectionTitle } from "@/components/ui/section-title";
import { site, usedSiteUrl, warrantyText } from "@/content/site";
import { conditions } from "@/lib/conditions";
import { formatVnd } from "@/lib/format";
import { getListing } from "@/server/catalog";

export const revalidate = 600;

interface Props {
  params: Promise<{ keyword: string }>;
}

/** Không dựng sẵn lúc build (máy build không nối được MySQL): dựng lần đầu khi có người mở, giữ theo `revalidate` */
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const landing = getLanding((await params).keyword);
  if (!landing) return {};
  // Trang quảng cáo trùng nội dung với danh mục nên không cho lên kết quả tìm kiếm tự nhiên
  return { title: landing.title, description: landing.intro, robots: { index: false, follow: true } };
}

/** Cột: máy mới tại web này · máy cũ bên lioacu.com · hàng trôi nổi */
const compare = [
  ["Tình trạng", "Mới 100%, nguyên đai nguyên kiện", "Đã qua sử dụng, đã kiểm tra", "Khó kiểm chứng"],
  ["Giá", "Giá chiết khấu, báo trước khi đặt", "Rẻ hơn, tuỳ tình trạng máy", "Thấp, khó so sánh"],
  ["Kiểm tra tải", "Chạy thử, có video đúng máy", "Chạy tải, có video đúng máy", "Thường không có"],
  ["Bảo hành", warrantyText, "Theo từng máy", "Không rõ ràng"],
  ["Lắp đặt", "Giao, lắp và nghiệm thu", "Giao, lắp và nghiệm thu", "Thường tự lắp"],
];

const steps = [
  ["Gọi hoặc gửi Zalo", "Cho biết thiết bị đang dùng, gửi ảnh tủ điện nếu có."],
  ["Khảo sát tải", "Kỹ thuật viên tính công suất và chọn dòng máy."],
  ["Báo giá & video", "Nhận giá cùng video chạy tải của đúng máy."],
  ["Giao lắp, nghiệm thu", "Đấu nối, đo điện áp ra rồi mới bàn giao."],
];

export default async function LandingPage({ params }: Props) {
  const keyword = (await params).keyword;
  const usedPath = usedLandingPath(keyword);
  if (usedPath) redirect(usedSiteUrl("lp-redirect", usedPath));
  const landing = getLanding(keyword);
  if (!landing) notFound();
  const items = pickLandingItems(landing, await getListing());
  const [before, after] = landing.h1.split(landing.highlight);
  const heroImage = items.find((i) => i.image)?.image;
  const fromPrice = items.length > 0 ? Math.min(...items.map((i) => i.price)) : null;

  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="container-page flex h-16 items-center gap-3 lg:h-18">
          <Logo tagline href={null} />
          <CallLink placement="landing_header" className="btn ml-auto h-11 btn-primary px-3.5! text-[15px] whitespace-nowrap">
            <Icon name="phone" size={18} />
            {site.hotline.display}
          </CallLink>
          <ZaloLink placement="landing_header" className="btn hidden h-11 btn-zalo px-4! text-[15px] md:inline-flex">
            Zalo
          </ZaloLink>
        </div>
      </header>

      <main>
        <section data-active="true" className="panel-brand text-white">
          <div className="container-page grid items-center gap-7 py-7 md:py-10 lg:grid-cols-[1.2fr_1fr] lg:gap-14 lg:py-16">
            <div className="hero-text flex flex-col gap-4 lg:gap-5">
              <h1 className="text-[30px] leading-[38px] font-extrabold md:text-[40px] md:leading-[48px] lg:text-5xl lg:leading-[56px]">
                {before}
                <span className="text-volt">{landing.highlight}</span>
                {after}
              </h1>
              {fromPrice && (
                <p className="text-xl font-bold">
                  Giá từ <span className="text-volt tabular-nums">{formatVnd(fromPrice)}</span>
                </p>
              )}
              <p className="max-w-[560px] text-[15px] leading-6 text-white/85 md:text-lg md:leading-7">{landing.intro}</p>
              <ul className="grid gap-2.5 text-[15px] leading-6 md:grid-cols-2">
                {landing.ticks.map((t) => (
                  <li key={t} className="flex gap-2.5">
                    <Icon name="check" size={20} strokeWidth={3} className="mt-0.5 shrink-0 text-volt" />
                    {t}
                  </li>
                ))}
              </ul>
              {heroImage && (
                <div className="relative aspect-[16/9] overflow-hidden rounded-[20px]">
                  <Image src={heroImage.src} alt={heroImage.alt} fill priority sizes="(min-width: 1024px) 600px, 100vw" className="object-cover" />
                </div>
              )}
            </div>
            <div id="bao-gia" className="relative scroll-mt-4 rounded-[20px] bg-white p-5 text-ink shadow-float lg:p-7">
              <h2 className="mb-4 text-xl font-extrabold lg:text-2xl">Nhận báo giá</h2>
              <LeadForm
                kind="bao-gia"
                fields={["name", "capacity", "province", "product"]}
                capacityOptions={landing.capacityOptions}
                products={items.map((i) => ({ sku: i.sku, label: `${i.shortName} – ${conditions[i.condition].short}` }))}
                submitLabel="Gửi yêu cầu báo giá"
              />
            </div>
          </div>
        </section>

        <div className="container-page flex flex-col gap-10 py-8 lg:gap-16 lg:py-14">
          {site.customerLogos.length > 0 && (
            <section aria-label="Khách hàng" className="flex flex-wrap items-center justify-center gap-8">
              {site.customerLogos.map((l) => (
                <Image key={l.name} src={l.src} alt={l.name} width={130} height={44} className="h-11 w-auto object-contain" />
              ))}
            </section>
          )}

          {items.length > 0 && (
            <section className="flex flex-col gap-4 lg:gap-6">
              <SectionTitle eyebrow="Còn hàng">Máy đang có sẵn</SectionTitle>
              <div className="grid grid-cols-2 gap-2.5 md:gap-4 lg:grid-cols-4">
                {items.map((i) => (
                  <article key={i.sku} className="relative flex flex-col overflow-hidden rounded-[20px] border border-line bg-white transition duration-300 hover:-translate-y-1 hover:border-action/40 hover:shadow-card">
                    <div className="relative aspect-[4/3]">
                      <ProductPhoto image={i.image} sizes="(min-width: 1024px) 290px, 50vw" />
                      <ConditionBadge condition={i.condition} className="absolute top-2.5 left-2.5" />
                    </div>
                    <div className="flex flex-1 flex-col gap-2 p-3 lg:p-4">
                      <h3 className="text-sm leading-5 font-bold lg:text-base">
                        <Link href={i.href} className="no-underline after:absolute after:inset-0">
                          {i.shortName}
                        </Link>
                      </h3>
                      <div className="mt-auto">
                        <Price price={i.price} compareAt={i.compareAtPrice} />
                      </div>
                      <HoldButton sku={i.sku} name={i.shortName} />
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          <section className="flex flex-col gap-4 lg:gap-6">
            <SectionTitle eyebrow="Minh bạch">So sánh trước khi mua</SectionTitle>
            <div className="overflow-x-auto rounded-[18px] border border-line bg-white" tabIndex={0} role="region" aria-label="Bảng so sánh">
              <table className="w-full min-w-[620px] text-left text-[15px] leading-6">
                <thead>
                  <tr className="border-b border-line">
                    <td className="p-4" />
                    <th scope="col" className="bg-action p-4 text-white">Máy tại {site.name}</th>
                    <th scope="col" className="p-4">
                      <a href={usedSiteUrl("lp-compare")} target="_blank" rel="noopener" className="underline">
                        Máy cũ · {site.usedSite.name} ↗
                      </a>
                    </th>
                    <th scope="col" className="p-4">Máy trôi nổi</th>
                  </tr>
                </thead>
                <tbody>
                  {compare.map(([label, ours, used, other]) => (
                    <tr key={label} className="border-b border-line last:border-0">
                      <th scope="row" className="p-4 font-semibold">{label}</th>
                      <td className="bg-action-50 p-4 font-semibold">{ours}</td>
                      <td className="p-4 text-body">{used}</td>
                      <td className="p-4 text-body">{other}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="flex flex-col gap-4 lg:gap-6">
            <SectionTitle eyebrow="Quy trình">4 bước nhận máy</SectionTitle>
            <ol data-reveal="items" className="grid gap-3 md:grid-cols-2 lg:grid-cols-4 lg:gap-4">
              {steps.map(([title, text], i) => (
                <li key={title} className="flex flex-col gap-2 rounded-[18px] border border-line bg-white p-5">
                  <span className="flex size-9 items-center justify-center rounded-full bg-action font-extrabold text-white">{i + 1}</span>
                  <b className="text-lg">{title}</b>
                  <span className="text-[15px] leading-6 text-body">{text}</span>
                </li>
              ))}
            </ol>
          </section>

          <section className="flex flex-col items-start gap-4 rounded-[20px] panel-brand p-6 text-white lg:flex-row lg:items-center lg:justify-between lg:p-10">
            <div className="flex flex-col gap-1">
              <h2 className="text-2xl font-extrabold lg:text-[32px] lg:leading-10">Cần máy gấp?</h2>
              <p>Gọi để hỏi máy còn hàng và thời gian giao.</p>
            </div>
            <CallLink placement="landing_cta" className="btn h-14 btn-white text-lg">
              <Icon name="phone" />
              {site.hotline.display}
            </CallLink>
          </section>
        </div>
      </main>

      <footer className="bg-coal py-6 text-[13px] leading-[22px] text-coal-100 max-lg:pb-36">
        <div className="container-page flex flex-wrap justify-between gap-3">
          <span>
            {site.legalName}
            {site.taxCode && ` · MST ${site.taxCode}`}
          </span>
          <Link href="/chinh-sach/bao-mat" className="underline">
            Chính sách bảo mật
          </Link>
        </div>
      </footer>
      <ContactBar quoteHref="#bao-gia" />
      <Assistant />
    </>
  );
}

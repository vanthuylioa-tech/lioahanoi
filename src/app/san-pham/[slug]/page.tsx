import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ShopShell } from "@/components/layout/shop-shell";
import { BuyBox } from "@/components/product/buy-box";
import { Gallery } from "@/components/product/gallery";
import { Inspection } from "@/components/product/inspection";
import { ProductBody } from "@/components/product/product-body";
import { ProductBottomBar, SectionNav } from "@/components/product/product-bars";
import { ProductCard } from "@/components/product/product-card";
import { VariantProvider } from "@/components/product/variant-context";
import { VideoPanel } from "@/components/product/video-panel";
import { Viewer3D } from "@/components/product/viewer-3d";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { FaqList } from "@/components/ui/faq-list";
import { Icon, type IconName } from "@/components/ui/icons";
import { JsonLd } from "@/components/ui/json-ld";
import { SectionTitle } from "@/components/ui/section-title";
import { getCategory } from "@/content/categories";
import { onePhaseFaq, threePhaseFaq } from "@/content/faq";
import { shippingText, site, usedSiteUrl, warrantyText } from "@/content/site";
import { formatInputRange, formatKva, formatVnd } from "@/lib/format";
import { machineOf } from "@/lib/machine/look";
import { hasRealVideo, stillOf, videosOf } from "@/lib/product-media";
import { productSchema, videoSchemas } from "@/lib/structured-data";
import { getProduct, getRelated } from "@/server/catalog";

export const revalidate = 600;

interface Props {
  params: Promise<{ slug: string }>;
}

const loadProduct = cache(getProduct);

/**
 * Không dựng sẵn lúc build: máy build không nối được MySQL. Mỗi trang dựng lần đầu khi có người mở,
 * đọc từ MySQL, rồi giữ theo `revalidate`.
 */
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await loadProduct((await params).slug);
  if (!product) return {};
  const from = Math.min(...product.variants.map((v) => v.price));
  const description = `${product.headline}. Giá từ ${formatVnd(from)}, đã test tải, xem máy tại 3 cửa hàng Hà Nội.`;
  return {
    title: product.headline,
    description,
    alternates: { canonical: `/san-pham/${product.slug}` },
    openGraph: { title: product.headline, description, images: product.variants[0]?.images[0]?.src },
  };
}

const sections = [
  { id: "thong-so", label: "Thông số" },
  { id: "kiem-dinh", label: "Tình trạng" },
  { id: "bao-hanh", label: "Bảo hành" },
  { id: "hoi-dap", label: "Hỏi đáp" },
];

const promises: { icon: IconName; text: string }[] = [
  { icon: "award", text: "Mới 100%, nguyên đai nguyên kiện" },
  { icon: "shield", text: warrantyText },
  { icon: "truck", text: shippingText },
];

export default async function ProductPage({ params }: Props) {
  const product = await loadProduct((await params).slug);
  if (!product || product.variants.length === 0) notFound();

  const related = await getRelated(product);
  const category = getCategory(product.categorySlug);
  const specs = [
    ["Công suất", product.kva && formatKva(product.kva)],
    ["Số pha", product.phase && `${product.phase} pha`],
    ["Điện áp vào", formatInputRange(product.inputMin, product.inputMax)],
    ["Điện áp ra", product.output],
    ["Cuộn dây", product.winding],
    ["Kích thước", product.dimensions],
    ["Trọng lượng", product.weightKg && `${product.weightKg}kg`],
    ["Thương hiệu", product.brand],
    ["Mã máy", product.model],
  ].filter((row): row is [string, string] => !!row[1]);

  return (
    <VariantProvider product={product}>
      <ShopShell mobileHeader={{ kind: "none" }} bottomBar={<ProductBottomBar />}>
        <main>
          <div className="container-page flex flex-col gap-4 pb-8 md:py-5 lg:gap-6 lg:pb-12">
            <Breadcrumb
              className="max-md:hidden"
              items={[
                ...(category ? [{ name: category.name, href: `/${category.slug}` }] : []),
                { name: product.name, href: `/san-pham/${product.slug}` },
              ]}
            />
            <div className="grid items-start gap-5 lg:grid-cols-[1.15fr_1fr] lg:gap-10">
              <div className="flex min-w-0 flex-col gap-4">
                <Gallery />
                <ul className="hidden grid-cols-3 gap-3 lg:grid">
                  {promises.map((p) => (
                    <li key={p.text} className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-white p-4 text-center text-sm leading-5 font-semibold">
                      <span className="flex size-11 items-center justify-center rounded-full bg-action-50 text-action">
                        <Icon name={p.icon} size={22} />
                      </span>
                      {p.text}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex min-w-0 flex-col gap-3">
                <BuyBox />
                {/* Mồi sang web máy cũ: cùng danh mục, cùng công suất nếu có */}
                <a
                  href={usedSiteUrl(
                    "product",
                    `/${product.categorySlug}${product.kva ? `?kva=${product.kva}` : ""}`,
                  )}
                  target="_blank"
                  rel="noopener"
                  className="group flex items-center gap-3 rounded-2xl border-[1.5px] border-dashed border-volt bg-volt-50 px-4 py-3 text-[15px] leading-6 no-underline"
                >
                  <Icon name="tag" size={22} className="shrink-0 text-volt-800" />
                  <span className="flex-1 text-body">
                    Muốn tiết kiệm hơn? Xem{" "}
                    <b className="text-ink">máy cũ{product.kva ? ` ${formatKva(product.kva)}` : ""}</b> đã chạy tải tại{" "}
                    {site.usedSite.name}
                  </span>
                  <span className="font-bold text-volt-800 transition-transform group-hover:translate-x-1">↗</span>
                </a>
              </div>
            </div>
            <div className="grid gap-4 lg:mt-4 lg:grid-cols-2 lg:gap-6">
              <Viewer3D product={product} machine={machineOf(product)} still={stillOf(product)} />
              <VideoPanel videos={videosOf(product)} real={hasRealVideo(product)} />
            </div>
          </div>

          <SectionNav sections={sections} />

          <div className="container-page flex flex-col gap-10 py-8 lg:gap-14 lg:py-12">
            <section id="thong-so" className="grid gap-5 lg:grid-cols-[1.4fr_1fr] lg:gap-8">
              <div className="flex flex-col gap-4">
                <SectionTitle eyebrow="Chi tiết máy">Thông số kỹ thuật</SectionTitle>
                <dl className="overflow-hidden rounded-[20px] border border-line bg-white">
                  {specs.map(([label, value]) => (
                    <div
                      key={label}
                      className="grid min-h-12 grid-cols-[130px_1fr] items-center gap-3 px-4 py-2.5 text-[15px] odd:bg-mist lg:grid-cols-[200px_1fr] lg:px-5"
                    >
                      <dt className="text-body">{label}</dt>
                      <dd className="font-semibold">{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div className="flex flex-col gap-4">
                {product.suitableFor.length > 0 && (
                  <>
                    <SectionTitle eyebrow="Dùng ở đâu">Phù hợp cho</SectionTitle>
                    <ul className="flex flex-col gap-3 rounded-[20px] border border-line bg-white p-5 text-[15px]">
                      {product.suitableFor.map((text) => (
                        <li key={text} className="flex gap-2.5">
                          <Icon name="check" size={20} strokeWidth={3} className="text-success" />
                          {text}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                {product.description && (
                  <p className="text-[15px] leading-[26px] text-body lg:text-base">{product.description}</p>
                )}
                <Link href="/chon-cong-suat" className="btn btn-volt h-12 self-start">
                  Chưa chắc công suất? Tính thử
                </Link>
              </div>
            </section>

            {product.body.length > 0 && (
              <section id="gioi-thieu" className="flex flex-col gap-4">
                <SectionTitle eyebrow="Bài viết">Giới thiệu sản phẩm</SectionTitle>
                <ProductBody blocks={product.body} />
              </section>
            )}

            <section id="kiem-dinh" className="flex flex-col gap-4">
              <SectionTitle eyebrow="Hàng mới chính hãng">Tình trạng máy</SectionTitle>
              <Inspection />
            </section>

            <section id="bao-hanh" className="flex flex-col gap-4">
              <SectionTitle eyebrow="Yên tâm mua">Bảo hành &amp; đổi trả</SectionTitle>
              <div data-reveal="items" className="grid gap-3 md:grid-cols-3 lg:gap-4">
                {([
                  ["shield", warrantyText, "Mang máy tới một trong 3 cửa hàng, hoặc gọi để được hướng dẫn."],
                  [
                    "rotate",
                    site.exchangeDays ? `Đổi máy trong ${site.exchangeDays} ngày` : "Hỗ trợ đổi máy khi lỗi kỹ thuật",
                    "Áp dụng khi lỗi do máy, không do đấu sai điện hoặc quá tải.",
                  ],
                  ["truck", shippingText, "Kỹ thuật viên đấu nối, đo điện áp ra trước khi bàn giao."],
                ] satisfies [IconName, string, string][]).map(([icon, title, text]) => (
                  <div key={title} className="flex flex-col gap-1.5 rounded-[20px] border border-line bg-white p-5 transition duration-300 hover:-translate-y-1 hover:shadow-card lg:p-6">
                    <span className="mb-2 flex size-12 items-center justify-center rounded-2xl bg-linear-to-br from-[#3a78d4] to-action-700 text-white">
                      <Icon name={icon} size={24} />
                    </span>
                    <b className="text-[17px] leading-6">{title}</b>
                    <span className="text-[15px] leading-6 text-body">{text}</span>
                  </div>
                ))}
              </div>
            </section>

            <section id="hoi-dap" className="flex flex-col gap-4">
              <SectionTitle eyebrow="Giải đáp">Hỏi đáp</SectionTitle>
              <FaqList items={product.phase === 3 ? threePhaseFaq : onePhaseFaq} />
            </section>

            {related.length > 0 && (
              <section className="flex flex-col gap-4">
                <SectionTitle eyebrow="Xem thêm">Máy tương tự</SectionTitle>
                <div data-reveal="items" className="grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-4">
                  {related.map((item) => (
                    <ProductCard key={item.sku} item={item} layout="compact" />
                  ))}
                </div>
              </section>
            )}
          </div>
          <JsonLd data={productSchema(product)} />
          {videoSchemas(product).map((schema) => (
            <JsonLd key={schema.embedUrl ?? schema.contentUrl} data={schema} />
          ))}
        </main>
      </ShopShell>
    </VariantProvider>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CatalogView } from "@/components/catalog/catalog-view";
import { CapacityLinks } from "@/components/catalog/capacity-links";
import { CategoryHero } from "@/components/catalog/category-hero";
import { PageBody } from "@/components/layout/page-hero";
import { ShopShell } from "@/components/layout/shop-shell";
import { CallLink, ZaloLink } from "@/components/ui/contact-links";
import { FaqList } from "@/components/ui/faq-list";
import { Icon } from "@/components/ui/icons";
import { JsonLd } from "@/components/ui/json-ld";
import { SectionTitle } from "@/components/ui/section-title";
import { getArticle } from "@/content/articles";
import { getCategory } from "@/content/categories";
import { onePhaseFaq, threePhaseFaq } from "@/content/faq";
import { usedSiteUrl } from "@/content/site";
import { capacityGroups, categoryMeta, pageTitle } from "@/lib/seo";
import { itemListSchema } from "@/lib/structured-data";
import { getCategoryListing } from "@/server/catalog";

export const revalidate = 600;

interface Props {
  params: Promise<{ "danh-muc": string }>;
}

/** Không dựng sẵn lúc build (máy build không nối được MySQL): dựng lần đầu khi có người mở, giữ theo `revalidate` */
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = getCategory((await params)["danh-muc"]);
  if (!category) return {};
  const { title, description } = categoryMeta(category, await getCategoryListing(category.slug));
  return {
    title: pageTitle(title),
    description,
    alternates: { canonical: `/${category.slug}` },
  };
}

export default async function CategoryPage({ params }: Props) {
  const category = getCategory((await params)["danh-muc"]);
  if (!category) notFound();
  const items = await getCategoryListing(category.slug);
  // Web hàng mới thường không có máy thanh lý: chuyển khách sang trang thanh lý của lioacu.com
  if (category.clearanceOnly && items.length === 0) redirect(usedSiteUrl("clearance-empty", `/${category.slug}`));

  return (
    <ShopShell mobileHeader={{ kind: "title", title: category.navName, backHref: "/" }}>
      <main>
        <CategoryHero category={category} items={items} />
        <PageBody>
        {items.length > 0 ? (
          <CatalogView items={items} />
        ) : (
          <div className="flex flex-col items-start gap-4 rounded-[24px] border border-line bg-white p-6 shadow-card lg:p-8">
            <b className="text-xl">Danh mục đang cập nhật trên web</b>
            <p className="max-w-[560px] text-[15px] leading-6 text-body">
              Kho có thể vẫn có máy bạn cần. Nhắn Zalo hoặc gọi để hỏi hàng và nhận báo giá.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <CallLink placement="category_empty" className="btn h-12 btn-primary">
                Gọi hỏi hàng
              </CallLink>
              <ZaloLink placement="category_empty" className="btn h-12 btn-zalo">
                Nhắn Zalo
              </ZaloLink>
            </div>
          </div>
        )}

        <CapacityLinks title={`Giá ${category.name} theo công suất`} groups={capacityGroups(category, items)} />

        {category.guide && (
          <section className="grid gap-5 rounded-[24px] border border-line bg-white p-5 lg:grid-cols-[1fr_300px] lg:gap-10 lg:p-8">
            <div className="flex flex-col gap-3">
              <SectionTitle eyebrow="Tư vấn chọn máy">{category.guide.title}</SectionTitle>
              {category.guide.body.map((text) => (
                <p key={text} className="text-[15px] leading-[26px] text-body">
                  {text}
                </p>
              ))}
              {category.guide.articles?.map((slug) => {
                const article = getArticle(slug);
                return (
                  article && (
                    <Link key={slug} href={`/tu-van/${slug}`} className="text-[15px] font-semibold">
                      {article.title}
                    </Link>
                  )
                );
              })}
            </div>
            <div className="flex flex-col items-start justify-center gap-3 rounded-2xl bg-volt-50 p-5 text-volt-800">
              <Icon name="pulse" size={30} />
              <b className="text-lg text-ink">Chưa biết cần bao nhiêu kVA?</b>
              <Link href={category.slug.includes("3-pha") ? "/bao-gia" : "/chon-cong-suat"} className="btn btn-volt h-12 w-full">
                {category.slug.includes("3-pha") ? "Nhờ khảo sát tải" : "Tính công suất"}
              </Link>
            </div>
          </section>
        )}

        {category.capacityName && (
          <section className="flex flex-col gap-4">
            <SectionTitle eyebrow="Giải đáp">Câu hỏi thường gặp</SectionTitle>
            <FaqList items={category.slug.includes("3-pha") ? threePhaseFaq : onePhaseFaq} />
          </section>
        )}
        {items.length > 0 && <JsonLd data={itemListSchema(items, category.name)} />}
        </PageBody>
      </main>
    </ShopShell>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { CapacityLinks } from "@/components/catalog/capacity-links";
import { CatalogView } from "@/components/catalog/catalog-view";
import { CategoryArt } from "@/components/catalog/category-hero";
import { PageBody, PageHero } from "@/components/layout/page-hero";
import { ShopShell } from "@/components/layout/shop-shell";
import { FaqList } from "@/components/ui/faq-list";
import { JsonLd } from "@/components/ui/json-ld";
import { SectionTitle } from "@/components/ui/section-title";
import { getCategory } from "@/content/categories";
import { capacityFaq, capacityGroups, capacityMeta, capacityName, isIndexable, pageTitle, parseCapacitySlug } from "@/lib/seo";
import { itemListSchema } from "@/lib/structured-data";
import { getCategoryListing } from "@/server/catalog";

export const revalidate = 600;

interface Props {
  params: Promise<{ "danh-muc": string; "cong-suat": string }>;
}

/** Không dựng sẵn lúc build (máy build không nối được MySQL): dựng lần đầu khi có người mở, giữ theo `revalidate` */
export function generateStaticParams() {
  return [];
}

/** null nếu không có danh mục, công suất viết sai dạng, hoặc web chưa từng có máy công suất đó */
const load = cache(async (categorySlug: string, capacity: string) => {
  const category = getCategory(categorySlug);
  const kva = parseCapacitySlug(capacity);
  if (!category?.capacityName || !kva) return null;
  const all = await getCategoryListing(category.slug);
  const items = all.filter((i) => i.kva === kva);
  if (items.length === 0) return null;
  return { category, kva, items, groups: capacityGroups(category, all), path: `/${category.slug}/${capacity}` };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { "danh-muc": categorySlug, "cong-suat": capacity } = await params;
  const page = await load(categorySlug, capacity);
  if (!page) return {};
  const { title, description } = capacityMeta(page.category, page.kva, page.items);
  const group = page.groups.find((g) => g.kva === page.kva);
  return {
    title: pageTitle(title),
    description,
    alternates: { canonical: page.path },
    ...(!(group && isIndexable(group)) && { robots: { index: false, follow: true } }),
  };
}

export default async function CapacityPage({ params }: Props) {
  const { "danh-muc": categorySlug, "cong-suat": capacity } = await params;
  const page = await load(categorySlug, capacity);
  if (!page) notFound();
  const { category, kva, items, groups, path } = page;
  const name = capacityName(category, kva);

  return (
    <ShopShell mobileHeader={{ kind: "title", title: name, backHref: `/${category.slug}` }}>
      <main>
        <PageHero
          crumbs={[
            { name: category.name, href: `/${category.slug}` },
            { name, href: path },
          ]}
          title={name}
          intro={capacityMeta(category, kva, items).description}
          facts={[
            { icon: "bolt", text: "Test tải trước khi giao" },
            { icon: "truck", text: "Giao & lắp đặt tận nơi" },
          ]}
          art={<CategoryArt category={category} items={items} />}
        />
        <PageBody>
          <CatalogView items={items} />
          <section className="flex flex-col gap-4">
            <SectionTitle eyebrow="Giải đáp">Hỏi đáp về {name}</SectionTitle>
            <FaqList items={capacityFaq(category, kva, items)} />
          </section>
          <CapacityLinks title="Xem công suất khác" groups={groups} current={kva} />
          <JsonLd data={itemListSchema(items, name)} />
        </PageBody>
      </main>
    </ShopShell>
  );
}

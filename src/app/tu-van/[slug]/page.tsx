import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { IconArt, PageBody, PageHero } from "@/components/layout/page-hero";
import { ShopShell } from "@/components/layout/shop-shell";
import { ProductBody } from "@/components/product/product-body";
import { CallLink, ZaloLink } from "@/components/ui/contact-links";
import { JsonLd } from "@/components/ui/json-ld";
import { articles, getArticle } from "@/content/articles";
import { articleSchema } from "@/lib/structured-data";

export const dynamicParams = false;

interface Props {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return articles.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const article = getArticle((await params).slug);
  if (!article) return {};
  return {
    title: article.title,
    description: article.description,
    alternates: { canonical: `/tu-van/${article.slug}` },
    openGraph: { type: "article", title: article.title, description: article.description, images: "/opengraph-image.png" },
  };
}

export default async function ArticlePage({ params }: Props) {
  const article = getArticle((await params).slug);
  if (!article) notFound();
  const others = articles.filter((a) => a.slug !== article.slug);

  return (
    <ShopShell mobileHeader={{ kind: "title", title: "Tư vấn", backHref: "/tu-van" }}>
      <main>
        <PageHero
          crumbs={[
            { name: "Tư vấn chọn máy", href: "/tu-van" },
            { name: article.title, href: `/tu-van/${article.slug}` },
          ]}
          title={article.title}
          intro={article.description}
          art={<IconArt name="chat" />}
        />
        <PageBody>
          <article>
            <ProductBody blocks={article.blocks} headingLevel="h2" />
          </article>
          <div className="flex flex-wrap gap-2.5">
            {article.links.map((l) => (
              <Link key={l.href} href={l.href} className="btn btn-volt h-12">
                {l.label}
              </Link>
            ))}
            <CallLink placement="article" className="btn h-12 btn-primary">
              Gọi tư vấn
            </CallLink>
            <ZaloLink placement="article" className="btn h-12 btn-zalo">
              Nhắn Zalo
            </ZaloLink>
          </div>
          <section className="flex flex-col gap-3">
            <h2 className="text-xl font-extrabold">Bài khác</h2>
            <ul className="flex flex-col gap-2 text-[15px] leading-6">
              {others.map((a) => (
                <li key={a.slug}>
                  <Link href={`/tu-van/${a.slug}`} className="font-semibold">
                    {a.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <JsonLd data={articleSchema(article)} />
        </PageBody>
      </main>
    </ShopShell>
  );
}

import type { Metadata } from "next";
import { IconArt } from "@/components/layout/page-hero";
import { SimplePage } from "@/components/layout/simple-page";
import { SearchForm } from "@/components/layout/search-form";
import { ProductCard } from "@/components/product/product-card";
import { ZaloLink } from "@/components/ui/contact-links";
import { site, usedSiteUrl } from "@/content/site";
import { searchListing } from "@/server/catalog";

export const metadata: Metadata = { title: "Tìm kiếm", robots: { index: false } };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const raw = (await searchParams).q;
  const query = (Array.isArray(raw) ? raw[0] : (raw ?? "")).trim().slice(0, 100);
  const items = query ? await searchListing(query) : [];

  return (
    <SimplePage title="Tìm kiếm" href="/tim-kiem" art={<IconArt name="search" />}>
      <div className="flex flex-col gap-3 rounded-[20px] border border-line bg-white p-4 shadow-card lg:p-6">
        <SearchForm defaultValue={query} className="flex-none" />
        {query && (
          <p className="text-body">
            <b className="text-lg font-extrabold text-action">{items.length}</b> kết quả cho “{query}”
          </p>
        )}
      </div>
      {items.length > 0 && (
        <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
          {items.map((item) => (
            <ProductCard key={item.sku} item={item} />
          ))}
        </div>
      )}
      {query && items.length === 0 && (
        <div className="flex flex-col items-start gap-3 rounded-[18px] border border-line bg-white p-6">
          <p className="text-[15px] leading-6 text-body">
            Thử gõ ngắn hơn, ví dụ “DRI 10kVA” hoặc “3 pha”. Hoặc nhắn Zalo để chúng tôi tìm máy giúp.
          </p>
          <div className="flex flex-wrap gap-3">
            <ZaloLink placement="search_empty" className="btn h-12 btn-zalo">Nhắn Zalo tìm máy</ZaloLink>
            <a
              href={usedSiteUrl("search-empty", `/tim-kiem?q=${encodeURIComponent(query)}`)}
              target="_blank"
              rel="noopener"
              className="btn h-12 btn-volt"
            >
              Tìm “{query}” trong máy cũ tại {site.usedSite.name} ↗
            </a>
          </div>
        </div>
      )}
    </SimplePage>
  );
}

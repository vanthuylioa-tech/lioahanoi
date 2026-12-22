import type { Metadata } from "next";
import { IconArt } from "@/components/layout/page-hero";
import { SimplePage } from "@/components/layout/simple-page";
import { SearchForm } from "@/components/layout/search-form";
import { ProductCard } from "@/components/product/product-card";
import { ZaloLink } from "@/components/ui/contact-links";
import { parseNeeds } from "@/lib/assistant";
import { formatKva } from "@/lib/format";
import { nextSizeUp } from "@/lib/listing";
import { getListing, searchListing } from "@/server/catalog";

export const metadata: Metadata = { title: "Tìm kiếm", robots: { index: false } };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const raw = (await searchParams).q;
  const query = (Array.isArray(raw) ? raw[0] : (raw ?? "")).trim().slice(0, 100);
  const items = query ? await searchListing(query) : [];
  // Tìm "5kva" mà web chưa có cỡ đó: gợi ý ổn áp cỡ lớn hơn gần nhất thay vì để trang trống
  const { kva, phase } = parseNeeds(query);
  const larger =
    query && items.length === 0 && kva
      ? nextSizeUp((await getListing()).filter((i) => i.categorySlug.startsWith("on-ap") && i.phase === (phase ?? 1)), kva)
      : [];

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
          </div>
        </div>
      )}
      {larger[0]?.kva && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-extrabold">Cỡ lớn hơn gần nhất đang có: {formatKva(larger[0].kva)}</h2>
          <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
            {larger.map((item) => (
              <ProductCard key={item.sku} item={item} />
            ))}
          </div>
        </section>
      )}
    </SimplePage>
  );
}

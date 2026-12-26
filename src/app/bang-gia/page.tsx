import type { Metadata } from "next";
import Link from "next/link";
import { IconArt } from "@/components/layout/page-hero";
import { SimplePage } from "@/components/layout/simple-page";
import { JsonLd } from "@/components/ui/json-ld";
import { isHanoiSite, shippingText, site, vatText } from "@/content/site";
import { formatInputRange, formatVnd } from "@/lib/format";
import { groupPriceList } from "@/lib/price-list";
import { priceListSchema } from "@/lib/structured-data";
import { getListing } from "@/server/catalog";

/** Đọc MySQL mỗi lần mở: máy build không nối được MySQL nên không dựng sẵn được */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: isHanoiSite ? "Bảng giá ổn áp LIOA tại Hà Nội" : "Bảng giá ổn áp LIOA chính hãng, hàng mới",
  description:
    "Bảng giá ổn áp, biến áp LIOA mới 100% đang có hàng: ổn áp 1 pha, 3 pha, ngâm dầu, biến áp hạ áp. Cập nhật theo kho.",
  alternates: { canonical: "/bang-gia" },
};

export default async function PriceListPage() {
  const groups = groupPriceList(await getListing());
  const items = groups.flatMap((g) => g.items);

  return (
    <SimplePage
      title="Bảng giá ổn áp LIOA"
      href="/bang-gia"
      art={<IconArt name="tag" />}
      intro={`Giá từng máy mới đang có hàng, tính bằng đồng Việt Nam. ${vatText}. ${shippingText}.`}
    >
      {groups.length === 0 && (
        <p className="rounded-[18px] border border-line bg-white p-6 text-body">Bảng giá đang cập nhật. Gọi hotline để hỏi giá.</p>
      )}
      {groups.map(({ category, items }) => (
        <section key={category.slug} className="overflow-hidden rounded-[18px] border border-line bg-white shadow-card">
          <h2 className="px-4 py-3.5 text-xl font-extrabold lg:text-2xl">
            <Link href={`/${category.slug}`} className="no-underline hover:underline">
              {category.name}
            </Link>
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[14px] leading-5 lg:text-[15px]">
              <thead className="bg-mist text-[13px] text-body">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Máy</th>
                  <th className="px-4 py-2.5 font-semibold max-md:hidden">Điện áp vào</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Giá</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((item) => (
                  <tr key={item.sku}>
                    <td className="px-4 py-2.5">
                      <Link href={item.href} className="font-semibold text-ink">
                        {item.name}
                      </Link>
                      <span className="block text-[13px] text-body md:hidden">{formatInputRange(item.inputMin, item.inputMax)}</span>
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap text-body max-md:hidden">{formatInputRange(item.inputMin, item.inputMax) || "–"}</td>
                    <td className="px-4 py-2.5 text-right font-extrabold whitespace-nowrap text-action tabular-nums">
                      {formatVnd(item.price)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
      <JsonLd data={priceListSchema(items, `Bảng giá ổn áp ${site.name}`, "/bang-gia")} />
    </SimplePage>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { IconArt } from "@/components/layout/page-hero";
import { SimplePage } from "@/components/layout/simple-page";
import { categories } from "@/content/categories";
import { policies } from "@/content/policies";
import { site, storeAddress } from "@/content/site";

export const metadata: Metadata = {
  title: { absolute: `Giới thiệu ${site.name}` },
  description: `${site.legalName}: ${site.description}`,
  alternates: { canonical: "/gioi-thieu" },
};

export default function AboutPage() {
  const sections = [
    {
      heading: "Chúng tôi là ai",
      body: [
        `${site.name} là web bán hàng của ${site.legalName}, chuyên ổn áp, biến áp LIOA chính hãng, hàng mới 100% nguyên đai nguyên kiện cho gia đình, cửa hàng, văn phòng và nhà xưởng.`,
        `Khách xem máy, chạy thử và mua trực tiếp tại ${site.stores.length} cửa hàng ở Hà Nội, hoặc đặt trên web và nhận hàng toàn quốc.`,
      ],
    },
    {
      heading: "Sản phẩm",
      body: [categories.filter((c) => !c.clearanceOnly).map((c) => c.name).join(", ") + "."],
    },
    {
      heading: "Cửa hàng",
      body: site.stores.map((s) => `${site.name} ${s.name}: ${storeAddress(s)}.`),
    },
  ];
  return (
    <SimplePage title="Giới thiệu" href="/gioi-thieu" intro={site.description} art={<IconArt name="shield" />}>
      <article className="flex flex-col gap-7 rounded-[24px] border border-line bg-white p-5 shadow-card lg:p-10">
        {sections.map((s) => (
          <section key={s.heading} className="flex flex-col gap-2 border-l-[3px] border-action pl-4 lg:pl-6">
            <h2 className="text-lg font-extrabold lg:text-xl">{s.heading}</h2>
            {s.body.map((text) => (
              <p key={text} className="max-w-[860px] text-[15px] leading-[26px] text-body">{text}</p>
            ))}
          </section>
        ))}
        <section className="flex flex-col gap-2 border-l-[3px] border-action pl-4 lg:pl-6">
          <h2 className="text-lg font-extrabold lg:text-xl">Liên hệ</h2>
          <p className="max-w-[860px] text-[15px] leading-[26px] text-body">
            Hotline <a href={`tel:${site.hotline.tel}`}>{site.hotline.display}</a> ·{" "}
            <a href={`tel:${site.hotline2.tel}`}>{site.hotline2.display}</a> · <a href={site.zaloUrl}>Zalo</a> ·{" "}
            <Link href="/cua-hang">Bản đồ cửa hàng</Link>
          </p>
          <p className="max-w-[860px] text-[15px] leading-[26px] text-body">
            {policies.map((p, i) => (
              <span key={p.slug}>
                {i > 0 && " · "}
                <Link href={`/chinh-sach/${p.slug}`}>{p.title}</Link>
              </span>
            ))}
          </p>
        </section>
      </article>
    </SimplePage>
  );
}

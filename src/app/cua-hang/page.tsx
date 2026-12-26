import type { Metadata } from "next";
import { IconArt } from "@/components/layout/page-hero";
import { SimplePage } from "@/components/layout/simple-page";
import { CallLink, ZaloLink } from "@/components/ui/contact-links";
import { Icon } from "@/components/ui/icons";
import { JsonLd } from "@/components/ui/json-ld";
import { isHanoiSite, site, storeAddress, storeDirectionsUrl } from "@/content/site";
import { localBusinessSchema } from "@/lib/structured-data";

export const metadata: Metadata = {
  title: isHanoiSite ? "3 cửa hàng ổn áp LIOA ở Hà Nội: địa chỉ, chỉ đường" : "Cửa hàng ổn áp LIOA chính hãng, địa chỉ xem máy",
  description: `3 cửa hàng ổn áp LIOA tại Hà Nội: Hà Đông, 1031 Giải Phóng, KĐT Thanh Hà. Mở cửa tất cả các ngày.`,
  alternates: { canonical: "/cua-hang" },
};

export default function StoresPage() {
  return (
    <SimplePage
      title="Cửa hàng & liên hệ"
      href="/cua-hang"
      art={<IconArt name="pin" />}
      intro="Mở cửa tất cả các ngày. Gọi trước để chúng tôi chuẩn bị sẵn máy và cắm tải cho bạn xem."
    >
      <div data-reveal="items" className="grid gap-4 lg:grid-cols-3 lg:gap-5">
        {site.stores.map((s, i) => (
          <section
            key={s.id}
            id={s.id}
            className="flex flex-col overflow-hidden rounded-[24px] border border-line bg-white shadow-card transition duration-300 hover:-translate-y-1"
          >
            <span className="relative flex h-28 items-center justify-center bg-[linear-gradient(#fff_2px,transparent_2px),linear-gradient(90deg,#fff_2px,transparent_2px)] bg-size-[38px_38px] bg-action-100 lg:h-36">
              <span className="hero-float flex size-16 items-center justify-center rounded-full bg-action text-white shadow-float">
                <Icon name="pin" size={32} />
              </span>
            </span>
            <span className="flex flex-1 flex-col gap-2 p-5 lg:p-6">
              <span className="text-[13px] font-bold text-action">Cửa hàng {i + 1}</span>
              <h2 className="text-xl font-extrabold">{s.name}</h2>
              <span className="text-[15px] leading-6 text-body">{storeAddress(s)}</span>
              <a href={storeDirectionsUrl(s)} target="_blank" rel="noopener" className="btn btn-outline mt-auto h-12">
                <Icon name="pin" size={18} className="shrink-0" />
                Chỉ đường
              </a>
            </span>
          </section>
        ))}
      </div>
      <section className="panel-brand flex flex-col gap-4 rounded-[24px] p-5 text-white md:flex-row md:items-center md:justify-between lg:p-8">
        <span className="flex flex-col gap-1">
          <span className="text-[15px] text-white/90">Gọi trước khi đến</span>
          <b className="text-xl font-extrabold lg:text-[28px] lg:leading-9">
            {site.hotline.display} · {site.hotline2.display}
          </b>
        </span>
        <span className="flex gap-2.5">
          <CallLink placement="stores" className="btn h-13 btn-white">
            <Icon name="phone" size={18} className="ring-phone shrink-0" />
            Gọi ngay
          </CallLink>
          <ZaloLink placement="stores" className="btn h-13 btn-zalo" />
        </span>
      </section>
      <JsonLd data={localBusinessSchema()} />
    </SimplePage>
  );
}

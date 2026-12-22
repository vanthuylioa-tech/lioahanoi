import Link from "next/link";
import { CallLink, ZaloLink } from "@/components/ui/contact-links";
import { categories } from "@/content/categories";
import { supportLinks } from "@/content/navigation";
import { site, storeAddress, usedSiteUrl, vatText } from "@/content/site";
import { LogoMark } from "./logo";

export function Footer() {
  const linkClass = "text-coal-100 no-underline transition-colors hover:text-volt";
  return (
    <footer className="border-t-4 border-action bg-coal text-[13px] leading-[22px] text-coal-100 max-lg:pb-36 lg:text-sm">
      <div className="container-page grid gap-8 py-8 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr] lg:gap-10 lg:pt-12">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2.5 text-white">
            <LogoMark light className="h-12" />
            <b className="text-[17px] font-extrabold">{site.logoText}</b>
          </div>
          <p>
            {site.legalName}. Chuyên ổn áp, biến áp LIOA chính hãng, hàng mới 100% cho gia đình, cửa hàng, nhà
            xưởng.
          </p>
          <p className="text-coal-300">
            {site.taxCode && `MST: ${site.taxCode} · `}Mở cửa tất cả các ngày trong tuần
          </p>
        </div>
        <nav aria-label="Sản phẩm" className="flex flex-col gap-2">
          <b className="text-white">Sản phẩm</b>
          {categories.filter((c) => !c.clearanceOnly).map((c) => (
            <Link key={c.slug} href={`/${c.slug}`} className={linkClass}>
              {c.name}
            </Link>
          ))}
          <a href={usedSiteUrl("footer")} target="_blank" rel="noopener" className="font-semibold text-volt no-underline hover:underline">
            Máy cũ, thanh lý: {new URL(site.usedSite.url).host} ↗
          </a>
        </nav>
        <nav aria-label="Hỗ trợ" className="flex flex-col gap-2">
          <b className="text-white">Hỗ trợ</b>
          {supportLinks.filter((l) => l.href !== "/cua-hang").map((l) => (
            <Link key={l.href} href={l.href} className={linkClass}>
              {l.label}
            </Link>
          ))}
          {/* /about, /contact, /privacy: đường dẫn trợ lý AI dò để biết đây là doanh nghiệp thật (next.config.ts) */}
          <Link href="/about" className={linkClass}>
            Giới thiệu
          </Link>
          <Link href="/contact" className={linkClass}>
            Cửa hàng & liên hệ
          </Link>
          <Link href="/privacy" className={linkClass}>
            Chính sách bảo mật
          </Link>
        </nav>
        <div className="flex flex-col gap-2.5">
          <b className="text-white">Cửa hàng</b>
          {site.stores.map((s) => (
            <span key={s.id}>{storeAddress(s)}</span>
          ))}
          <span className="font-bold text-volt">
            <CallLink placement="footer" className="no-underline" /> · {site.hotline2.display}
          </span>
        </div>
      </div>
      <div className="border-t border-white/12">
        <div className="container-page flex flex-wrap justify-between gap-3 py-4 text-[13px] text-coal-300">
          <span>
            © {new Date().getFullYear()} {site.name} · {new URL(site.url).host} · {vatText}
          </span>
          <span className="flex gap-5">
            {site.facebookUrl && (
              <a href={site.facebookUrl} className="underline">
                Facebook
              </a>
            )}
            <ZaloLink placement="footer" className="underline">
              Zalo
            </ZaloLink>
            <Link href="/cua-hang" className="underline">
              Bản đồ
            </Link>
          </span>
        </div>
      </div>
    </footer>
  );
}

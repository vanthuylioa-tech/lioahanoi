import Link from "next/link";
import { CallLink, ZaloLink } from "@/components/ui/contact-links";
import { Icon } from "@/components/ui/icons";
import { site, usedSiteUrl } from "@/content/site";
import { CartButton } from "./cart-button";
import { Logo } from "./logo";
import { MainNav } from "./main-nav";
import { MobileMenu } from "./mobile-menu";
import { SearchForm } from "./search-form";

/**
 * Kiểu đầu trang trên điện thoại (tablet và desktop luôn như nhau):
 * - full: logo + ô tìm kiếm
 * - title: nút quay lại + tên trang
 * - none: không có, dành cho trang sản phẩm có nút nổi trên ảnh
 */
export type MobileHeader = { kind: "full" } | { kind: "title"; title: string; backHref: string } | { kind: "none" };

export function Header({ mobile }: { mobile: MobileHeader }) {
  return (
    <header className="border-b border-line bg-white lg:border-0 max-md:has-data-[mobile=none]:border-0">
      <div className="hidden bg-coal-700 text-xs text-white/90 md:block lg:text-[13px]">
        <div className="container-page flex h-9 items-center justify-between lg:h-10">
          <span className="lg:hidden">3 cửa hàng Hà Nội · mở cửa tất cả các ngày</span>
          <span className="hidden lg:inline">
            3 cửa hàng tại Hà Nội: Hà Đông · Giải Phóng · KĐT Thanh Hà — mở cửa tất cả các ngày
          </span>
          <span className="flex items-center gap-4">
            <span className="hidden font-semibold text-volt xl:inline">Hàng mới 100% · nguyên đai nguyên kiện</span>
            <a href={usedSiteUrl("top-bar")} target="_blank" rel="noopener" className="text-white/90 underline-offset-2 hover:underline">
              Tìm máy cũ giá rẻ hơn? <b className="text-white">Xem {site.usedSite.name} →</b>
            </a>
          </span>
        </div>
      </div>

      <div data-mobile={mobile.kind} className="md:hidden">
        {mobile.kind === "full" && (
          <div className="flex flex-col gap-2.5 px-4 pt-2.5 pb-3">
            <div className="flex items-center gap-2.5">
              <MobileMenu className="-ml-2.5" />
              <Logo />
              <span className="ml-auto">
                <CartButton />
              </span>
            </div>
            <SearchForm className="flex-none" />
          </div>
        )}
        {mobile.kind === "title" && (
          <div className="flex h-15 items-center gap-1 px-2">
            <Link href={mobile.backHref} aria-label="Quay lại" className="flex size-11 items-center justify-center">
              <Icon name="back" size={22} />
            </Link>
            <b className="flex-1 truncate">{mobile.title}</b>
            <Link href="/tim-kiem" aria-label="Tìm kiếm" className="flex size-11 items-center justify-center">
              <Icon name="search" />
            </Link>
            <CartButton className="mr-1" />
          </div>
        )}
      </div>

      <div className="container-page hidden items-center gap-3 py-3 md:flex lg:h-18 lg:gap-4 lg:py-0 xl:gap-6">
        <MobileMenu className="rounded-xl border-[1.5px] border-line lg:hidden" />
        <Logo tagline />
        <SearchForm />
        <CallLink placement="header" className="btn sheen hidden h-11 btn-primary px-4! text-[15px] lg:inline-flex">
          <Icon name="phone" size={18} className="ring-phone shrink-0" />
          <span className="whitespace-nowrap">{site.hotline.display}</span>
        </CallLink>
        <ZaloLink placement="header" className="btn hidden h-11 btn-zalo px-4! text-[15px] lg:inline-flex">
          Zalo
        </ZaloLink>
        <CartButton />
      </div>

      <MainNav />
    </header>
  );
}

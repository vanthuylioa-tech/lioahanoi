import type { Metadata } from "next";
import Link from "next/link";
import { Checkout } from "@/components/checkout/checkout";
import { Logo } from "@/components/layout/logo";
import { CallLink } from "@/components/ui/contact-links";
import { Icon } from "@/components/ui/icons";
import { site } from "@/content/site";

export const metadata: Metadata = { title: "Giỏ hàng", robots: { index: false } };

export default function CartPage() {
  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="container-page flex h-16 items-center gap-3 lg:h-18">
          <Logo tagline />
          <Link href="/" className="ml-6 hidden text-sm text-link underline md:block">
            Tiếp tục mua hàng
          </Link>
          <CallLink placement="checkout_header" className="ml-auto flex min-h-11 items-center gap-2 font-bold whitespace-nowrap no-underline">
            <Icon name="phone" size={18} className="text-action" />
            {site.hotline.display}
          </CallLink>
        </div>
      </header>
      <main className="container-page flex flex-col gap-5 py-5 pb-32 lg:gap-8 lg:py-8 lg:pb-16">
        <Checkout />
      </main>
    </>
  );
}

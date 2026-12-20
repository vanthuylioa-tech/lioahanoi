"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/icons";
import { categories } from "@/content/categories";
import { categoryIcons } from "@/content/navigation";
import { usedSiteUrl } from "@/content/site";

const tools = [
  { href: "/chon-cong-suat", label: "Chọn công suất" },
  { href: "/sua-chua-on-ap", label: "Sửa chữa" },
  { href: "/cua-hang", label: "Cửa hàng" },
];

const linkClass =
  "relative flex h-full items-center shrink-0 gap-1.5 px-2 no-underline transition-colors hover:bg-white/12 xl:px-2.5 " +
  "after:absolute after:inset-x-2 after:bottom-0 after:h-[3px] after:origin-left after:scale-x-0 after:rounded-t-full after:bg-volt after:transition-transform after:duration-300 " +
  "hover:after:scale-x-100 aria-[current]:bg-white/12 aria-[current]:after:scale-x-100";

/**
 * Thanh danh mục xanh trên desktop; mục đang xem có gạch vàng. Web này bán hàng mới nên không hiện
 * "Giá thanh lý"; thay vào đó là nút vàng mời khách muốn mua rẻ sang web máy cũ lioacu.com.
 */
export function MainNav() {
  const pathname = usePathname();
  const current = (href: string) => (pathname === href ? "page" : undefined);
  return (
    <div className="hidden bg-action text-white lg:block">
      <nav
        aria-label="Danh mục chính"
        className="container-page flex h-12 items-center text-[13px] font-semibold whitespace-nowrap xl:text-sm"
      >
        <span className="-ml-2 flex h-full items-center xl:-ml-2.5">
        {categories
          .filter((c) => !c.clearanceOnly)
          .map((c) => {
            const href = `/${c.slug}`;
            return (
              <Link key={c.slug} href={href} aria-current={current(href)} className={linkClass}>
                <Icon name={categoryIcons[c.slug] ?? "bolt"} size={17} className="hidden shrink-0 xl:block" />
                {c.navName}
              </Link>
            );
          })}
        <a
          href={usedSiteUrl("menu")}
          target="_blank"
          rel="noopener"
          className="btn sheen btn-volt ml-1.5 h-8 shrink-0 gap-1.5! rounded-full! px-3.5!"
        >
          <Icon name="tag" size={15} />
          Máy cũ giá rẻ ↗
        </a>
        </span>
        <span className="-mr-2 ml-auto flex h-full xl:-mr-2.5">
          {tools.map((t) => (
            <Link key={t.href} href={t.href} aria-current={current(t.href)} className={linkClass}>
              {t.label}
            </Link>
          ))}
        </span>
      </nav>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/ui/icons";
import { Sheet } from "@/components/ui/sheet";
import { categories } from "@/content/categories";
import { categoryIcons, supportLinks } from "@/content/navigation";
import { site, usedSiteUrl } from "@/content/site";

export function MobileMenu({ className = "" }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const linkClass = "flex min-h-13 items-center gap-3 border-b border-line font-semibold text-ink no-underline";
  return (
    <>
      <button
        type="button"
        aria-label="Mở menu"
        onClick={() => setOpen(true)}
        className={`flex size-11 shrink-0 items-center justify-center text-action ${className}`}
      >
        <Icon name="menu" size={24} />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Danh mục" side="left">
        <nav onClick={() => setOpen(false)} className="flex flex-col">
          {categories.filter((c) => !c.clearanceOnly).map((c) => (
            <Link key={c.slug} href={`/${c.slug}`} className={linkClass}>
              <span className="flex size-9 items-center justify-center rounded-lg bg-action-50 text-action">
                <Icon name={categoryIcons[c.slug] ?? "bolt"} size={18} />
              </span>
              {c.navName}
            </Link>
          ))}
          <a
            href={usedSiteUrl("mobile-menu")}
            target="_blank"
            rel="noopener"
            className="my-3 flex items-center gap-3 rounded-xl bg-volt-50 p-3 text-volt-800 no-underline"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-volt text-coal">
              <Icon name="tag" size={18} />
            </span>
            <span className="flex flex-col">
              <b className="text-ink">Máy cũ giá rẻ ↗</b>
              <span className="text-[13px]">Tồn kho, siêu lướt, đã chạy tải — {new URL(site.usedSite.url).host}</span>
            </span>
          </a>
          {supportLinks.map((l) => (
            <Link key={l.href} href={l.href} className={`${linkClass} font-medium! text-body!`}>
              {l.label}
            </Link>
          ))}
        </nav>
      </Sheet>
    </>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/ui/icons";
import { Sheet } from "@/components/ui/sheet";
import { categories } from "@/content/categories";
import { categoryIcons, supportLinks } from "@/content/navigation";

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
          {categories.map((c) => (
            <Link key={c.slug} href={`/${c.slug}`} className={`${linkClass} ${c.clearanceOnly ? "text-action!" : ""}`}>
              <span className="flex size-9 items-center justify-center rounded-lg bg-action-50 text-action">
                <Icon name={categoryIcons[c.slug] ?? "bolt"} size={18} />
              </span>
              {c.navName}
            </Link>
          ))}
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

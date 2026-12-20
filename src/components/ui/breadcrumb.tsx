import Link from "next/link";
import { Fragment } from "react";
import { breadcrumbSchema } from "@/lib/structured-data";
import { JsonLd } from "./json-ld";

export interface Crumb {
  name: string;
  href: string;
}

export function Breadcrumb({ items, className = "", onDark = false }: { items: Crumb[]; className?: string; onDark?: boolean }) {
  const all = [{ name: "Trang chủ", href: "/" }, ...items];
  return (
    <>
      <nav aria-label="Breadcrumb" className={`text-xs ${onDark ? "text-white/85" : "text-body"} md:text-[13px] lg:text-sm ${className}`}>
        {all.map((item, i) => (
          <Fragment key={item.href}>
            {i > 0 && " › "}
            {i < all.length - 1 ? (
              <Link href={item.href} className={onDark ? "text-white underline" : "text-link underline hover:text-link-800"}>
                {item.name}
              </Link>
            ) : (
              <span aria-current="page">{item.name}</span>
            )}
          </Fragment>
        ))}
      </nav>
      <JsonLd data={breadcrumbSchema(all)} />
    </>
  );
}

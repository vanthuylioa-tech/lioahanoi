import Link from "next/link";
import { site } from "@/content/site";

/** Logo riêng của cửa hàng: đồng hồ điện và tia sét. Cùng hình với src/app/icon.png và logo trên Google Ads. */
export function LogoMark({ className = "", light = false }: { className?: string; light?: boolean }) {
  return (
    <svg viewBox="0 0 600 600" className={`w-auto shrink-0 ${className}`} aria-hidden="true">
      <circle cx="300" cy="300" r={light ? 284 : 290} fill="#0f3d8c" stroke="#fff" strokeWidth={light ? 20 : 0} />
      <g fill="none" strokeWidth="44" strokeLinecap="round">
        <path d="M135.5 395A190 190 0 1 1 464.5 395" stroke="#fff" />
        <path d="M441.2 172.9A190 190 0 0 1 464.5 395" stroke="#d8262b" />
      </g>
      <path d="M331.9 173L224.6 341.2H291.3L265.2 463L375.4 283.2H308.7Z" fill="#ffc21a" />
    </svg>
  );
}

export function Logo({ tagline = false, href = "/" }: { tagline?: boolean; href?: string | null }) {
  const content = (
    <>
      <LogoMark className="h-10 md:h-11 lg:h-13" />
      <span className="flex flex-col leading-[1.15]">
        <b className="text-[17px] font-extrabold whitespace-nowrap text-action lg:text-xl">{site.name}</b>
        {tagline && (
          <span className="hidden text-[11px] font-semibold whitespace-nowrap text-body lg:block">
            Ổn áp · Biến áp chính hãng
          </span>
        )}
      </span>
    </>
  );
  const className = "flex shrink-0 items-center gap-2.5 no-underline lg:gap-3";
  return href ? (
    <Link href={href} className={className} aria-label={`${site.name} – Trang chủ`}>
      {content}
    </Link>
  ) : (
    <span className={className}>{content}</span>
  );
}

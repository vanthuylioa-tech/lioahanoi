import Link from "next/link";
import { site } from "@/content/site";

/** Logo LiOA vẽ lại theo nét trên lioacu.com, không khung */
export function LogoMark({ className = "", light = false }: { className?: string; light?: boolean }) {
  return (
    <svg viewBox="8 8 886 366" className={`w-auto shrink-0 ${className}`} aria-hidden="true">
      <g fill={light ? "#fff" : "#e2383a"} fillRule="evenodd">
        <path d="M10 25H131V55Q103 55 103 80V222H126Q148 221 162 204L198 158L232 171L196 262H10V230Q36 230 36 205V80Q36 55 10 55Z" />
        <circle cx="290.5" cy="44" r="34.5" />
        <path d="M238 99L308 83Q322 81 322 94V203Q322 226 349 226V262H238V230Q264 229 264 205V152Q264 129 238 129Z" />
        <path d="M489 15A134 126 0 0 1 489 267A134 126 0 0 1 489 15ZM489 54A60 87 0 0 0 489 228A60 87 0 0 0 489 54Z" />
        <path d="M731 25H787L857 203Q867 229 891 230V262H768V231Q800 230 792 211L781 187H710L700 211Q692 230 731 231V262H622V230Q646 228 656 205ZM745 93L725 144H764Z" />
      </g>
      <text x="12" y="367" fill={light ? "#fff" : "#17509f"} fontFamily="Arial, Helvetica, sans-serif" fontSize="72" fontWeight="700" textLength="656" lengthAdjust="spacingAndGlyphs">
        For now &amp; Forever!
      </text>
    </svg>
  );
}

export function Logo({ tagline = false, href = "/" }: { tagline?: boolean; href?: string | null }) {
  const content = (
    <>
      <LogoMark className="h-10 md:h-11 lg:h-13" />
      <span className="flex flex-col leading-[1.15]">
        <b className="text-[17px] font-extrabold whitespace-nowrap text-action lg:text-xl">{site.logoText}</b>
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

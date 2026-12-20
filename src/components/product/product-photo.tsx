import Image from "next/image";
import type { ProductImage } from "@/lib/types";

/** Ảnh sản phẩm; khi chưa có ảnh thật thì hiện hình minh hoạ và ghi rõ là minh hoạ. */
export function ProductPhoto({
  image,
  sizes,
  priority = false,
  showLabel = true,
  whole = false,
}: {
  image: ProductImage | null;
  sizes: string;
  priority?: boolean;
  showLabel?: boolean;
  /** Hiện trọn máy, không cắt: ảnh dọc không bị phóng to nên không mờ; chỗ trống hai bên lót chính ảnh đó làm nhoè */
  whole?: boolean;
}) {
  if (image && whole) {
    return (
      <>
        <Image src={image.src} alt="" aria-hidden fill sizes="64px" className="scale-110 object-cover opacity-50 blur-2xl" />
        <Image src={image.src} alt={image.alt} fill sizes={sizes} priority={priority} className="object-contain" />
      </>
    );
  }
  if (image) {
    return <Image src={image.src} alt={image.alt} fill sizes={sizes} priority={priority} className="object-cover" />;
  }
  return (
    <span className="absolute inset-0 flex flex-col items-center justify-center bg-mist-200 text-muted">
      <svg viewBox="40 60 220 225" className="h-3/5 w-3/5" aria-hidden="true">
        <ellipse cx="150" cy="262" rx="110" ry="14" fill="#211A1C" opacity="0.1" />
        <polygon points="70,90 190,70 250,100 130,120" fill="#ECE5E3" />
        <polygon points="70,90 130,120 130,255 70,225" fill="#D9CFCC" />
        <polygon points="130,120 250,100 250,235 130,255" fill="#fff" />
        <circle cx="190" cy="160" r="32" fill="#fff" stroke="#211A1C" strokeWidth="4" />
        <path d="M168 164a22 22 0 0 1 44 0" fill="none" stroke="#D9261C" strokeWidth="3" />
        <path d="m190 164 14-18" stroke="#211A1C" strokeWidth="3" strokeLinecap="round" />
        <rect x="150" y="208" width="80" height="20" rx="4" fill="#211A1C" />
      </svg>
      {showLabel && <span className="mt-1 text-[11px] md:text-xs">Ảnh thật đang cập nhật</span>}
    </span>
  );
}

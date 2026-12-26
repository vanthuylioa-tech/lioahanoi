"use client";

/** next/image xin ảnh thu nhỏ ở /media/…?w=, thay cho bộ nén có sẵn của Next (nén nhiều ảnh cùng lúc, deploy là mất kho ảnh) */
export default function imageLoader({ src, width }: { src: string; width: number }) {
  return src.startsWith("/media/") ? `${src}?w=${width}` : src;
}

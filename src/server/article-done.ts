import "server-only";
import { site } from "@/content/site";
import { conditions } from "@/lib/conditions";
import { formatVnd } from "@/lib/format";
import { isIntroVideo, stillOf } from "@/lib/product-media";
import type { Product } from "@/lib/types";

/** Phần còn thiếu của bài viết từ tin Telegram, null khi đã đủ để báo lên nhóm */
export function missingParts(product: Pick<Product, "look" | "stillImage" | "videos">) {
  const missing = [
    !product.look && "hồ sơ 3D",
    !stillOf(product) && "ảnh 3D",
    !product.videos.some(isIntroVideo) && "video giới thiệu",
  ].filter(Boolean);
  return missing.length > 0 ? missing.join(", ") : null;
}

/** Tin bot trả lời dưới tin gốc trong nhóm "viết bài". Bài đang ẩn thì đưa link duyệt, vì khách chưa mở được link bài. */
export function articleMessage(product: Pick<Product, "slug" | "name" | "variants">, published: boolean, { note, updated }: { note?: string | null; updated?: boolean } = {}) {
  const prices = product.variants.map((v) => `${conditions[v.condition].short}: ${formatVnd(v.price)}`);
  return [
    `✅ ${updated ? "Đã cập nhật ảnh cho bài có sẵn" : "Đã viết xong"}: ${product.name}`,
    ...prices,
    "",
    published
      ? `Link bài: ${site.url}/san-pham/${product.slug}`
      : `Bài đang ẩn. Xem lại và bấm hiện: ${site.url}/quan-tri/san-pham/${product.slug}\nLink bài (mở được sau khi bấm hiện): ${site.url}/san-pham/${product.slug}`,
    ...(note ? ["", `Cần xem lại: ${note}`, ...(published ? [`Sửa hoặc ẩn bài: ${site.url}/quan-tri/san-pham/${product.slug}`] : [])] : []),
  ].join("\n");
}

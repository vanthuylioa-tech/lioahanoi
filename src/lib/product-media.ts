import type { Product, ProductVideo } from "@/lib/types";

/**
 * Ảnh 3D và video giới thiệu của mọi máy nằm trong MEDIA_DIR, đường dẫn lưu trong MySQL
 * (product.stillImage, video giới thiệu nằm cùng product.videos). Dựng bằng `npm run media -- <slug>`.
 */
export const INTRO_VIDEO_TITLE = "Video giới thiệu";
export const isIntroVideo = (v: ProductVideo) => v.title === INTRO_VIDEO_TITLE;

export function stillOf(product: Pick<Product, "stillImage">): string | null {
  return product.stillImage ?? null;
}

/** Video quay máy thật (trang quản trị, nhóm Telegram) đứng trước, sau đó là video giới thiệu dựng sẵn */
export function videosOf(product: Pick<Product, "videos">): ProductVideo[] {
  return [...product.videos.filter((v) => !isIntroVideo(v)), ...product.videos.filter(isIntroVideo)];
}

/** Có video quay máy thật không (không tính video giới thiệu dựng sẵn) */
export const hasRealVideo = (product: Pick<Product, "videos">) => product.videos.some((v) => !isIntroVideo(v));

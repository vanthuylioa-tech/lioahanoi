/** Các cỡ ảnh web dùng (px). next.config.ts và /media/…?w= cùng đọc ở đây; cỡ khác bị từ chối để không ai làm đầy ổ đĩa. */
export const DEVICE_SIZES = [640, 828, 1080, 1200, 1920];
export const SMALL_SIZES = [64, 128, 256, 384];

export function isImageWidth(width: number) {
  return DEVICE_SIZES.includes(width) || SMALL_SIZES.includes(width);
}

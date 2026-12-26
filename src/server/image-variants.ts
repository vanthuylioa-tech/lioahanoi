import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, readdir, rename, rm, stat } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { DEVICE_SIZES, SMALL_SIZES } from "@/lib/image-sizes";
import { mediaRoot } from "./media";

/**
 * Ảnh thu nhỏ, nén một lần rồi giữ trên ổ đĩa. Hostinger cho ít RAM nhưng CPU và ổ đĩa gần như rảnh, nên:
 * - mỗi lúc chỉ nén một ảnh, một luồng;
 * - lưu trong MEDIA_DIR/.cache: deploy không mất, các web chung MEDIA_DIR chỉ phải nén một lần;
 * - lúc rảnh thì nén sẵn (warmImageVariants), khách mở trang không phải chờ.
 */
export type VariantFormat = "avif" | "webp";

const CACHE_DIR = ".cache";
/** Nén sẵn mọi cỡ, cỡ điện thoại và máy tính hay dùng nhất làm trước */
const COMMON_WIDTHS = [640, 384, 1080, 128];
const WARM_WIDTHS = [...new Set([...COMMON_WIDTHS, ...DEVICE_SIZES, ...SMALL_SIZES])];
const SOURCE = /\.(webp|jpe?g|png|avif)$/i;

// Không giữ ảnh đã giải nén trong RAM, không chia ảnh cho nhiều luồng
sharp.cache(false);
sharp.concurrency(1);

let queue: Promise<unknown> = Promise.resolve();
const running = new Map<string, Promise<string>>();

/** Xếp hàng: việc sau chờ việc trước xong, kể cả khi việc trước lỗi */
function enqueue<T>(job: () => Promise<T>): Promise<T> {
  const result = queue.then(job, job);
  queue = result.catch(() => {});
  return result;
}

const modified = async (file: string) => (await stat(file).catch(() => null))?.mtimeMs ?? null;

/** Đường dẫn file ảnh rộng `width` của ảnh gốc `source` (nằm trong MEDIA_DIR); chưa có thì nén */
export async function imageVariant(source: string, width: number, format: VariantFormat): Promise<string> {
  const root = mediaRoot();
  const target = path.join(root, CACHE_DIR, `w${width}`, `${path.relative(root, source)}.${format}`);
  const [made, original] = await Promise.all([modified(target), modified(source)]);
  if (made !== null && original !== null && made >= original) return target;

  // Nhiều khách mở cùng một ảnh thì chờ chung một lần nén
  let job = running.get(target);
  if (!job) {
    job = enqueue(async () => {
      await mkdir(path.dirname(target), { recursive: true });
      const temp = `${target}.${randomBytes(4).toString("hex")}.tmp`;
      try {
        const image = sharp(source).rotate().resize({ width, withoutEnlargement: true });
        await (format === "avif" ? image.avif({ quality: 50, effort: 3 }) : image.webp({ quality: 75 })).toFile(temp);
        // Đổi tên sau khi ghi xong, để web khác không đọc phải file dở
        await rename(temp, target);
      } finally {
        await rm(temp, { force: true });
      }
      return target;
    }).finally(() => running.delete(target));
    running.set(target, job);
  }
  return job;
}

/** Nén sẵn mọi ảnh trong MEDIA_DIR, lần lượt từng ảnh. Ảnh hỏng thì bỏ qua. */
export async function warmImageVariants(pauseMs = 200) {
  const root = mediaRoot();
  const entries = await readdir(root, { recursive: true, withFileTypes: true }).catch(() => []);
  const sources = entries
    .filter((e) => e.isFile() && SOURCE.test(e.name) && !e.name.startsWith("."))
    .map((e) => path.join(e.parentPath, e.name))
    .filter((file) => !path.relative(root, file).split(path.sep).some((part) => part.startsWith(".")));
  for (const width of WARM_WIDTHS) {
    for (const source of sources) {
      await imageVariant(source, width, "avif").catch(() => {});
      await new Promise((resolve) => setTimeout(resolve, pauseMs));
    }
  }
}

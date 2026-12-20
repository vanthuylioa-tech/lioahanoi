import "server-only";
import { randomBytes } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdir, rename, rm, stat } from "node:fs/promises";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as WebReadableStream } from "node:stream/web";
import sharp from "sharp";
import { slugify } from "@/lib/slug";
import type { MediaKind } from "./repositories/types";

/**
 * Nơi lưu file tải lên (ảnh, mô hình 3D, video). Đặt NGOÀI thư mục code để deploy lại không mất,
 * ví dụ trên Hostinger: MEDIA_DIR=/home/u164005334/lioa-media
 * Không đặt thì dùng .data/media trong thư mục web (chỉ hợp khi chạy thử trên máy).
 */
export function mediaRoot() {
  return path.resolve(process.env.MEDIA_DIR || path.join(/* turbopackIgnore: true */ process.cwd(), ".data/media"));
}

const MB = 1024 * 1024;

export const MEDIA_TYPES: Record<string, { kind: MediaKind; mime: string; maxBytes: number }> = {
  jpg: { kind: "image", mime: "image/jpeg", maxBytes: 20 * MB },
  jpeg: { kind: "image", mime: "image/jpeg", maxBytes: 20 * MB },
  png: { kind: "image", mime: "image/png", maxBytes: 20 * MB },
  webp: { kind: "image", mime: "image/webp", maxBytes: 20 * MB },
  avif: { kind: "image", mime: "image/avif", maxBytes: 20 * MB },
  glb: { kind: "model", mime: "model/gltf-binary", maxBytes: 80 * MB },
  usdz: { kind: "model", mime: "model/vnd.usdz+zip", maxBytes: 80 * MB },
  mp4: { kind: "video", mime: "video/mp4", maxBytes: 300 * MB },
  webm: { kind: "video", mime: "video/webm", maxBytes: 300 * MB },
  mov: { kind: "video", mime: "video/quicktime", maxBytes: 300 * MB },
};

export class MediaError extends Error {}

/**
 * Ghi luồng tải lên xuống ổ đĩa, không giữ cả file trong RAM. Ảnh được nén sang WebP rộng tối đa 2400px.
 * Trả về đường dẫn tương đối trong MEDIA_DIR.
 */
export async function saveUpload(originalName: string, body: ReadableStream<Uint8Array>) {
  const ext = path.extname(originalName).slice(1).toLowerCase();
  const type = MEDIA_TYPES[ext];
  if (!type) throw new MediaError(`Không nhận đuôi .${ext || "?"}. Nhận: ${Object.keys(MEDIA_TYPES).join(", ")}`);

  const now = new Date();
  const folder = `${type.kind}/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  const base = `${slugify(path.basename(originalName, path.extname(originalName)))}-${randomBytes(4).toString("hex")}`;
  const root = mediaRoot();
  await mkdir(path.join(root, folder), { recursive: true });
  const temp = path.join(root, folder, `.${base}.upload`);

  let size = 0;
  const limit = new Transform({
    transform(chunk: Buffer, _enc, done) {
      size += chunk.length;
      if (size > type.maxBytes) done(new MediaError(`File quá lớn, tối đa ${type.maxBytes / MB} MB`));
      else done(null, chunk);
    },
  });

  try {
    await pipeline(Readable.fromWeb(body as WebReadableStream<Uint8Array>), limit, createWriteStream(temp));
    if (size === 0) throw new MediaError("File rỗng");

    if (type.kind === "image") {
      const rel = `${folder}/${base}.webp`;
      // Ảnh đã là WebP và không quá to thì giữ nguyên, nén lại chỉ làm ảnh xấu đi
      const meta = await sharp(temp)
        .metadata()
        .catch(() => {
          throw new MediaError("File ảnh hỏng hoặc không đúng định dạng");
        });
      if (meta.format === "webp" && (meta.width ?? 0) <= 2400 && (meta.height ?? 0) <= 2400 && !meta.orientation) {
        await rename(temp, path.join(root, rel));
        return { kind: type.kind, path: rel, mime: "image/webp", sizeBytes: size };
      }
      const info = await sharp(temp)
        .rotate()
        .resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 82 })
        .toFile(path.join(root, rel))
        .catch(() => {
          throw new MediaError("File ảnh hỏng hoặc không đúng định dạng");
        });
      return { kind: type.kind, path: rel, mime: "image/webp", sizeBytes: info.size };
    }
    const rel = `${folder}/${base}.${ext}`;
    await rename(temp, path.join(root, rel));
    return { kind: type.kind, path: rel, mime: type.mime, sizeBytes: size };
  } finally {
    await rm(temp, { force: true });
  }
}

/** Đường dẫn trên ổ đĩa của /media/<parts>, hoặc null nếu lọt ra ngoài MEDIA_DIR hay không có file */
export async function resolveMediaFile(parts: string[]) {
  const root = mediaRoot();
  const file = path.resolve(root, ...parts);
  if (!file.startsWith(root + path.sep) || parts.some((p) => p.startsWith("."))) return null;
  const info = await stat(file).catch(() => null);
  if (!info?.isFile()) return null;
  const ext = path.extname(file).slice(1).toLowerCase();
  return { file, size: info.size, mime: MEDIA_TYPES[ext]?.mime ?? "application/octet-stream", mtime: info.mtime };
}

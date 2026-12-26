import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import { isImageWidth } from "@/lib/image-sizes";
import { imageVariant, type VariantFormat } from "@/server/image-variants";
import { resolveMediaFile } from "@/server/media";

const stream = (file: string, range?: { start: number; end: number }) =>
  Readable.toWeb(createReadStream(file, range)) as ReadableStream<Uint8Array>;

/** Ảnh thu nhỏ /media/…?w=640: AVIF nếu trình duyệt đọc được, không thì WebP. null nếu ảnh gốc không nén được. */
async function resized(request: Request, source: string, width: number) {
  const format: VariantFormat = request.headers.get("accept")?.includes("image/avif") ? "avif" : "webp";
  try {
    const file = await imageVariant(source, width, format);
    return new Response(stream(file), {
      headers: {
        "Content-Type": `image/${format}`,
        "Content-Length": String((await stat(file)).size),
        "Cache-Control": "public, max-age=31536000, immutable",
        Vary: "Accept",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Không nén được ảnh, trả ảnh gốc", source, error);
    return null;
  }
}

/**
 * Phát file tải lên từ MEDIA_DIR. Hỗ trợ Range để tua video và để trình xem 3D tải dần.
 * Tên file có đuôi ngẫu nhiên và không bao giờ bị ghi đè, nên cho trình duyệt giữ lâu.
 */
export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const found = await resolveMediaFile((await params).path);
  if (!found) return new Response("Không có file", { status: 404 });

  const width = new URL(request.url).searchParams.get("w");
  if (width !== null && found.mime.startsWith("image/")) {
    if (!isImageWidth(Number(width))) return new Response("Cỡ ảnh không hợp lệ", { status: 400 });
    const small = await resized(request, found.file, Number(width));
    if (small) return small;
  }

  const headers = new Headers({
    "Content-Type": found.mime,
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=31536000, immutable",
    "Last-Modified": found.mtime.toUTCString(),
    "X-Content-Type-Options": "nosniff",
  });

  const range = request.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/);
  let start = 0;
  let end = found.size - 1;
  if (range && (range[1] || range[2])) {
    if (range[1]) {
      start = Number(range[1]);
      if (range[2]) end = Math.min(Number(range[2]), end);
    } else {
      start = Math.max(found.size - Number(range[2]), 0);
    }
    if (start > end || start >= found.size) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${found.size}` } });
    }
    headers.set("Content-Range", `bytes ${start}-${end}/${found.size}`);
  }
  headers.set("Content-Length", String(end - start + 1));

  return new Response(stream(found.file, { start, end }), { status: range && (range[1] || range[2]) ? 206 : 200, headers });
}

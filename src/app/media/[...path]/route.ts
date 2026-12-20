import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
import { resolveMediaFile } from "@/server/media";

/**
 * Phát file tải lên từ MEDIA_DIR. Hỗ trợ Range để tua video và để trình xem 3D tải dần.
 * Tên file có đuôi ngẫu nhiên và không bao giờ bị ghi đè, nên cho trình duyệt giữ lâu.
 */
export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const found = await resolveMediaFile((await params).path);
  if (!found) return new Response("Không có file", { status: 404 });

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

  const stream = Readable.toWeb(createReadStream(found.file, { start, end })) as ReadableStream<Uint8Array>;
  return new Response(stream, { status: range && (range[1] || range[2]) ? 206 : 200, headers });
}

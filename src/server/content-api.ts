import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { site } from "@/content/site";
import type { InboxPost } from "@/lib/types";
import { fail } from "./http";

/**
 * API cho Claude (chạy trên máy người quản lý) đọc tin nhóm "viết bài" và thêm sản phẩm.
 * Gửi kèm header  Authorization: Bearer <CONTENT_API_KEY>  (ít nhất 24 ký tự, đặt ở biến môi trường).
 * Trả về phản hồi lỗi nếu khoá sai, hoặc null khi được phép.
 */
export function checkContentKey(request: Request) {
  const key = process.env.CONTENT_API_KEY;
  if (!key || key.length < 24) return fail(503, "Chưa đặt CONTENT_API_KEY (ít nhất 24 ký tự) trên máy chủ");
  const given = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(key).digest();
  return timingSafeEqual(a, b) ? null : fail(401, "Sai CONTENT_API_KEY");
}

/** Gộp chữ, đổi đường dẫn file thành link đầy đủ để tải về xem */
export function inboxForApi(post: InboxPost) {
  return {
    id: post.id,
    status: post.status,
    author: post.authorName,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
    productSlug: post.productSlug,
    text: post.items
      .map((i) => i.text)
      .filter(Boolean)
      .join("\n\n"),
    images: post.items.filter((i) => i.media?.kind === "image").map((i) => i.media!.src),
    videos: post.items.filter((i) => i.media?.kind === "video").map((i) => i.media!.src),
    /** Từng tin nhắn theo thứ tự gửi: chữ nằm dưới ảnh nào là của máy đó, kể cả khi bị ghép sang tin bên cạnh */
    messages: post.items.map((i) => ({ messageId: i.messageId, text: i.text, media: i.media?.src ?? null })),
    baseUrl: site.url,
  };
}

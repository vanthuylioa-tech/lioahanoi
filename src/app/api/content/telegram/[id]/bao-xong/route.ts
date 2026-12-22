import { revalidatePath } from "next/cache";
import { z } from "zod";
import { articleMessage, missingParts } from "@/server/article-done";
import { checkContentKey } from "@/server/content-api";
import { fail, ok, parseBody } from "@/server/http";
import { db } from "@/server/repositories";
import { sendTelegramMessage } from "@/server/telegram";

const doneSchema = z.object({
  /** false: giữ bài ở dạng ẩn, chỉ gửi link duyệt */
  publish: z.boolean().default(true),
  /** true: máy trùng, chỉ cập nhật ảnh vào bài đã có */
  updated: z.boolean().default(false),
  /** Điều chủ shop cần xem lại: số tự tra, tình trạng tự xếp… */
  note: z.string().trim().max(1000).nullish(),
});

/** POST /api/content/telegram/12/bao-xong — bài đủ phần chữ, 3D, video thì cho hiện trên web và gửi link vào nhóm "viết bài", trả lời đúng tin gốc */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = checkContentKey(request);
  if (denied) return denied;
  const { data, response } = await parseBody(request, doneSchema);
  if (response) return response;

  const id = Number((await params).id);
  const post = Number.isInteger(id) ? await db.inbox.get(id) : null;
  if (!post) return fail(404, "Không có tin này");
  const found = post.productSlug ? await db.admin.getProductForEdit(post.productSlug) : null;
  if (!found) return fail(409, "Tin này chưa có bài viết");
  const missing = missingParts(found.product);
  if (missing) return fail(409, `Bài chưa xong, còn thiếu: ${missing}`);

  const published = found.published || data.publish;
  if (published && !found.published) {
    await db.admin.setProductPublished(found.product.slug, true);
    revalidatePath("/", "layout");
  }

  const photo = post.items.find((i) => i.media) ?? post.items[0]; // trả lời dưới ảnh máy, không dưới tin chữ
  try {
    await sendTelegramMessage(post.chatId, articleMessage(found.product, published, data), photo?.messageId);
  } catch (error) {
    return fail(502, `${published ? "Bài đã hiện trên web nhưng chưa" : "Chưa"} gửi được Telegram: ${error instanceof Error ? error.message : error}`);
  }
  return ok({ id: post.id, slug: found.product.slug, published });
}

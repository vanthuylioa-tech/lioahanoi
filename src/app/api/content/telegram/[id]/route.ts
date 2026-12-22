import { z } from "zod";
import { checkContentKey, inboxForApi } from "@/server/content-api";
import { fail, ok, parseBody } from "@/server/http";
import { db } from "@/server/repositories";

const statusSchema = z.object({
  status: z.enum(["moi", "da-viet", "bo"]),
  /** Máy trùng: nối tin vào bài đã có, để báo link bài đó lên nhóm */
  productSlug: z.string().trim().min(1).max(160).optional(),
});

async function find(params: Promise<{ id: string }>) {
  const id = Number((await params).id);
  return Number.isInteger(id) ? db.inbox.get(id) : null;
}

/** GET /api/content/telegram/12 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = checkContentKey(request);
  if (denied) return denied;
  const post = await find(params);
  return post ? ok(inboxForApi(post)) : fail(404, "Không có tin này");
}

/**
 * PATCH /api/content/telegram/12
 *   {"status": "bo"} — bỏ qua tin không phải máy để bán
 *   {"status": "da-viet", "productSlug": "..."} — tin trùng máy đã có, ảnh đã đưa vào bài cũ
 */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = checkContentKey(request);
  if (denied) return denied;
  const post = await find(params);
  if (!post) return fail(404, "Không có tin này");
  const { data, response } = await parseBody(request, statusSchema);
  if (response) return response;
  if (data.productSlug && !(await db.admin.getProductForEdit(data.productSlug))) return fail(404, "Không có sản phẩm này");
  await db.inbox.setStatus(post.id, data.status, data.productSlug);
  return ok({ id: post.id, status: data.status });
}

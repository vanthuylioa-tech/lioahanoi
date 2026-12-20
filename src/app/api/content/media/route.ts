import { checkContentKey } from "@/server/content-api";
import { fail, ok } from "@/server/http";
import { MediaError, saveUpload } from "@/server/media";
import { db } from "@/server/repositories";

/**
 * PUT /api/content/media?name=<tên file>, thân request là nội dung file (khoá CONTENT_API_KEY).
 * `npm run media -- --api` tải ảnh 3D và video giới thiệu lên thư mục ảnh của web (MEDIA_DIR), không vào git.
 */
export async function PUT(request: Request) {
  const denied = checkContentKey(request);
  if (denied) return denied;
  if (!db.admin.writable) return fail(503, "Web chưa nối MySQL");
  const name = new URL(request.url).searchParams.get("name")?.slice(0, 200);
  if (!name || !request.body) return fail(400, "Thiếu file");
  try {
    const saved = await saveUpload(name, request.body);
    const record = await db.admin.addMedia({ ...saved, originalName: name, createdAt: new Date().toISOString() });
    return ok({ url: `/media/${record.path}` }, 201);
  } catch (error) {
    if (error instanceof MediaError) return fail(422, error.message);
    console.error("Không lưu được file từ npm run media", error);
    return fail(500, "Không lưu được file");
  }
}

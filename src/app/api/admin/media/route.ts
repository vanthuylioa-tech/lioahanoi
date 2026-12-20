import { assertAdmin } from "@/server/admin-auth";
import { fail, ok } from "@/server/http";
import { MediaError, saveUpload } from "@/server/media";
import { db } from "@/server/repositories";

/**
 * PUT /api/admin/media?name=<tên file gốc>, thân request là nội dung file.
 * Gửi thẳng file (không dùng form) để máy chủ ghi dần xuống ổ đĩa. Dùng PUT nên trình duyệt
 * chặn trang lạ gửi hộ (cần preflight CORS), cookie đăng nhập không bị lợi dụng.
 */
export async function PUT(request: Request) {
  try {
    await assertAdmin();
  } catch {
    return fail(401, "Phiên đăng nhập đã hết. Vui lòng đăng nhập lại.");
  }
  if (!db.admin.writable) return fail(409, "Chưa nối MySQL nên chưa tải file lên được.");
  const name = new URL(request.url).searchParams.get("name")?.slice(0, 200);
  if (!name || !request.body) return fail(400, "Thiếu file");

  try {
    const saved = await saveUpload(name, request.body);
    const record = await db.admin.addMedia({ ...saved, originalName: name, createdAt: new Date().toISOString() });
    return ok({ ...record, url: `/media/${record.path}` }, 201);
  } catch (error) {
    if (error instanceof MediaError) return fail(422, error.message);
    console.error("Không lưu được file tải lên", error);
    return fail(500, "Không lưu được file. Thử lại sau.");
  }
}

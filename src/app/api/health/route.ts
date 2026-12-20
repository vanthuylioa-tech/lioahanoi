import { db } from "@/server/repositories";

export const dynamic = "force-dynamic";

/** Kiểm tra nhanh sau khi deploy: web đang dùng MySQL hay bản cục bộ, đọc được bao nhiêu sản phẩm */
export async function GET() {
  const storage = db.admin.writable ? "mysql" : "local";
  try {
    const products = (await db.catalog.listProducts()).length;
    return Response.json({ ok: true, storage, products }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Kiểm tra sức khoẻ thất bại", error);
    return Response.json({ ok: false, storage }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

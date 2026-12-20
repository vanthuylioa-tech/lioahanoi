import { randomUUID } from "node:crypto";
import { quoteSchema } from "@/lib/schemas";
import { fail, isRateLimited, ok, parseBody } from "@/server/http";
import { after } from "next/server";
import { notifyStaff, quoteMessage } from "@/server/notify";
import { db } from "@/server/repositories";

/** POST /api/quotes — form báo giá, gọi lại, thu mua máy cũ */
export async function POST(request: Request) {
  if (isRateLimited(request, "quotes")) {
    return fail(429, "Bạn gửi quá nhiều lần. Vui lòng thử lại sau ít phút hoặc gọi hotline.");
  }
  const { data, response } = await parseBody(request, quoteSchema);
  if (response) return response;

  const id = randomUUID();
  const { contact_ref: trap, ...quote } = data;
  if (trap) return ok({ id }, 201);

  const record = { id, createdAt: new Date().toISOString(), ...quote };
  try {
    await db.quotes.create(record);
  } catch (error) {
    console.error("Không lưu được yêu cầu báo giá", error);
    return fail(500, "Chưa gửi được yêu cầu. Vui lòng thử lại hoặc gọi hotline.");
  }
  after(() => notifyStaff(quoteMessage(record)));
  return ok({ id }, 201);
}

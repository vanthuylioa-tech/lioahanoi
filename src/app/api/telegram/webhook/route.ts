import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { webhookSecret } from "@/server/telegram";
import { handleTelegramUpdate, type TgUpdate } from "@/server/telegram-inbox";

const same = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

/** POST /api/telegram/webhook — Telegram gọi mỗi khi có tin trong nhóm có bot */
export async function POST(request: Request) {
  const secret = webhookSecret();
  const given = request.headers.get("x-telegram-bot-api-secret-token") ?? "";
  if (!secret || !same(given, secret)) return new NextResponse(null, { status: 401 });

  let update: TgUpdate;
  try {
    update = (await request.json()) as TgUpdate;
  } catch {
    return NextResponse.json({ ok: true });
  }
  try {
    await handleTelegramUpdate(update);
  } catch (error) {
    // Vẫn trả 200: báo lỗi thì Telegram gửi lại mãi một tin và các tin sau bị kẹt
    console.error("Lỗi xử lý tin Telegram", update.update_id, error);
  }
  return NextResponse.json({ ok: true });
}

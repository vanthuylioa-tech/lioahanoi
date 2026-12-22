import "server-only";
import { createHash } from "node:crypto";
import { site } from "@/content/site";

/**
 * Một bot Telegram dùng cho hai nhóm:
 *  - TELEGRAM_CHAT_ID: nhóm báo đơn hàng, giỏ hàng, form khách gửi (bot chỉ gửi tin vào đây)
 *  - TELEGRAM_INBOX_CHAT_ID: nhóm viết bài, kỹ thuật viên đăng máy mới (bot đọc tin ở đây qua webhook)
 */
export const telegramToken = () => process.env.TELEGRAM_BOT_TOKEN || null;
export const inboxChatId = () => process.env.TELEGRAM_INBOX_CHAT_ID || null;

/** Bot API chỉ cho bot tải file tới 20 MB */
export const TELEGRAM_MAX_DOWNLOAD = 20 * 1024 * 1024;

export class TelegramError extends Error {}

export async function callTelegram<T = unknown>(method: string, params: Record<string, unknown> = {}): Promise<T> {
  const token = telegramToken();
  if (!token) throw new TelegramError("Chưa đặt TELEGRAM_BOT_TOKEN");
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
    signal: AbortSignal.timeout(15_000),
  });
  const body = (await res.json().catch(() => null)) as { ok: boolean; result?: T; description?: string } | null;
  if (!body?.ok) throw new TelegramError(`Telegram ${method}: ${body?.description ?? `HTTP ${res.status}`}`);
  return body.result as T;
}

/** Mã bí mật Telegram gửi kèm mỗi lần gọi webhook. Lấy từ token nên không cần thêm biến môi trường. */
export function webhookSecret() {
  const token = telegramToken();
  return token ? createHash("sha256").update(`lioa-telegram-webhook:${token}`).digest("hex") : null;
}

export const webhookUrl = () => `${site.url}/api/telegram/webhook`;

export async function connectWebhook() {
  await callTelegram("setWebhook", {
    url: webhookUrl(),
    secret_token: webhookSecret(),
    allowed_updates: ["message", "edited_message"],
    max_connections: 4,
  });
}

export interface TelegramStatus {
  bot: { username: string; readsAllGroupMessages: boolean } | null;
  webhook: { url: string; pending: number; lastError: string | null } | null;
  error: string | null;
}

/** Cho trang quản trị: bot nào, webhook trỏ đâu, lỗi gần nhất */
export async function telegramStatus(): Promise<TelegramStatus> {
  if (!telegramToken()) return { bot: null, webhook: null, error: "Chưa đặt TELEGRAM_BOT_TOKEN" };
  try {
    const [me, hook] = await Promise.all([
      callTelegram<{ username: string; can_read_all_group_messages?: boolean }>("getMe"),
      callTelegram<{ url: string; pending_update_count: number; last_error_message?: string; last_error_date?: number }>(
        "getWebhookInfo",
      ),
    ]);
    return {
      bot: { username: me.username, readsAllGroupMessages: Boolean(me.can_read_all_group_messages) },
      webhook: {
        url: hook.url,
        pending: hook.pending_update_count,
        lastError: hook.last_error_message
          ? `${hook.last_error_message} (${new Date((hook.last_error_date ?? 0) * 1000).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })})`
          : null,
      },
      error: null,
    };
  } catch (error) {
    return { bot: null, webhook: null, error: error instanceof Error ? error.message : String(error) };
  }
}

/** Telegram từ chối tin dài quá 4096 ký tự */
const MAX_MESSAGE = 4096;

/** Cắt tin dài thành nhiều tin, ưu tiên cắt ở chỗ xuống dòng để không đứt giữa tên máy */
export function splitMessage(text: string, max = MAX_MESSAGE) {
  const parts: string[] = [];
  let rest = text;
  while (rest.length > max) {
    const newline = rest.lastIndexOf("\n", max);
    const cut = newline > 0 ? newline : max;
    parts.push(rest.slice(0, cut));
    rest = rest.slice(newline > 0 ? cut + 1 : cut);
  }
  return [...parts, rest].filter((part) => part.trim());
}

export async function sendTelegramMessage(chatId: string, text: string, replyTo?: number) {
  // Gửi lần lượt để các phần đến đúng thứ tự
  for (const [i, part] of splitMessage(text).entries()) {
    await callTelegram("sendMessage", {
      chat_id: chatId,
      text: part,
      disable_web_page_preview: true,
      ...(replyTo && i === 0 && { reply_parameters: { message_id: replyTo, allow_sending_without_reply: true } }),
    });
  }
}

/** Thả cảm xúc vào tin để kỹ thuật viên biết web đã nhận, không thêm tin nhắn làm rối nhóm */
export async function reactTo(chatId: string, messageId: number, emoji = "👍") {
  await callTelegram("setMessageReaction", {
    chat_id: chatId,
    message_id: messageId,
    reaction: [{ type: "emoji", emoji }],
  }).catch((error) => console.warn("Không thả được cảm xúc Telegram", error));
}

/** Luồng tải file Telegram (ảnh, video) theo file_id */
export async function downloadTelegramFile(fileId: string) {
  const file = await callTelegram<{ file_path?: string; file_size?: number }>("getFile", { file_id: fileId });
  if (!file.file_path) throw new TelegramError("Telegram không trả đường dẫn file");
  const res = await fetch(`https://api.telegram.org/file/bot${telegramToken()}/${file.file_path}`, {
    signal: AbortSignal.timeout(120_000),
  });
  if (!res.ok || !res.body) throw new TelegramError(`Tải file Telegram lỗi HTTP ${res.status}`);
  return { body: res.body, filePath: file.file_path };
}

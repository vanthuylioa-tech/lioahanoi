import "server-only";
import type { InboxItem, InboxPost } from "@/lib/types";
import { MEDIA_TYPES, saveUpload } from "./media";
import { db } from "./repositories";
import { downloadTelegramFile, inboxChatId, reactTo, sendTelegramMessage, TELEGRAM_MAX_DOWNLOAD } from "./telegram";

/**
 * Nhận tin từ nhóm Telegram "viết bài" và gom thành từng máy (InboxPost):
 *  - Ảnh cùng một album (gửi một lần nhiều ảnh) thuộc cùng một máy.
 *  - Trả lời (reply) vào tin của máy nào thì bổ sung cho máy đó.
 *  - Trong 10 phút, cùng một người: ảnh không chú thích bổ sung cho máy vừa đăng;
 *    chữ trước rồi ảnh sau (hoặc ảnh trước rồi chữ sau) cũng gộp thành một máy.
 *  - Chữ chỉ có giá ("Giá 15 triệu") gửi dưới ảnh là giá của máy ngay phía trên. Đã có ảnh, có chữ bên dưới
 *    mà lại gửi ảnh mới thì là máy mới.
 *  - Tin có cả ảnh và chú thích, khi máy trước đã có đủ ảnh và chữ, là máy mới.
 * Ảnh, video tải về MEDIA_DIR ngay, vì link file Telegram chỉ sống khoảng một giờ.
 */

interface TgFile {
  file_id: string;
  file_size?: number;
  file_name?: string;
  mime_type?: string;
}

export interface TgMessage {
  message_id: number;
  date: number;
  chat: { id: number; type: string; title?: string };
  from?: { id: number; is_bot: boolean; first_name: string; last_name?: string; username?: string };
  media_group_id?: string;
  text?: string;
  caption?: string;
  photo?: (TgFile & { width: number; height: number })[];
  video?: TgFile;
  document?: TgFile;
  reply_to_message?: { message_id: number };
}

export interface TgUpdate {
  update_id: number;
  message?: TgMessage;
  edited_message?: TgMessage;
}

const MERGE_WINDOW_MS = 10 * 60_000;
const MB = 1024 * 1024;

// Album đến thành nhiều lần gọi webhook gần như cùng lúc: xử lý lần lượt để không tách thành nhiều máy
let queue: Promise<unknown> = Promise.resolve();

export function handleTelegramUpdate(update: TgUpdate) {
  const run = queue.then(() => processUpdate(update));
  queue = run.catch(() => {});
  return run;
}

/** "Giá 15 triệu", "8tr5", "12,500": chỉ có giá, không tả máy nào */
export function isPriceOnly(text: string) {
  const rest = text
    .toLowerCase()
    .normalize("NFC")
    .replace(/\d+(?:[.,]\d+)*\s*(?:triệu|tr|củ|k|đ|₫|vnđ|vnd)?(?![\p{L}])\s*\d*/gu, " ")
    .replace(/(?<!\p{L})(?:giá|bán|thanh lý|là|chỉ|còn|rưỡi|nhé|ạ)(?!\p{L})/gu, " ")
    .replace(/[^\p{L}\p{N}]/gu, "");
  return /\d/.test(text) && rest === "";
}

const messageText = (m: TgMessage) => (m.text ?? m.caption ?? "").trim() || null;

function authorName(from: NonNullable<TgMessage["from"]>) {
  return [from.first_name, from.last_name].filter(Boolean).join(" ") || from.username || String(from.id);
}

async function processUpdate(update: TgUpdate) {
  const edited = update.edited_message;
  const msg = update.message ?? edited;
  if (!msg) return;
  const chatId = String(msg.chat.id);
  const text = messageText(msg);

  // Lấy chat id để điền vào biến môi trường: gõ /chatid trong nhóm
  if (text && /^\/chatid(@\w+)?$/i.test(text)) {
    await sendTelegramMessage(chatId, `Chat id của nhóm này: ${chatId}`, msg.message_id);
    return;
  }
  if (chatId !== inboxChatId() || !msg.from || msg.from.is_bot || text?.startsWith("/")) return;

  if (edited) {
    const post = await db.inbox.findByMessage(chatId, msg.message_id);
    if (!post) return;
    const items = post.items.map((i) => (i.messageId === msg.message_id ? { ...i, text } : i));
    await db.inbox.saveItems(post.id, items, new Date().toISOString());
    return;
  }

  // Telegram gửi lại khi web trả lời chậm: bỏ tin đã lưu
  if (await db.inbox.findByMessage(chatId, msg.message_id)) return;

  const saved = await saveMessageMedia(msg);
  if (!text && !saved.media && !saved.problem) return; // nhãn dán, tin hệ thống…
  const item: InboxItem = {
    messageId: msg.message_id,
    mediaGroupId: msg.media_group_id ?? null,
    text: [text, saved.problem && `[${saved.problem}]`].filter(Boolean).join("\n") || null,
    media: saved.media,
  };

  const now = new Date().toISOString();
  const post = await pickPost(chatId, String(msg.from.id), msg, item);
  if (post) {
    await db.inbox.saveItems(post.id, [...post.items, item], now);
  } else {
    await db.inbox.create({
      chatId,
      authorId: String(msg.from.id),
      authorName: authorName(msg.from),
      items: [item],
      status: "moi",
      productSlug: null,
      createdAt: now,
      updatedAt: now,
    });
    await reactTo(chatId, msg.message_id);
  }
  if (saved.problem) await sendTelegramMessage(chatId, saved.problem, msg.message_id).catch(() => {});
}

/** Máy mà tin này bổ sung vào, hoặc null nếu là máy mới */
export async function pickPost(
  chatId: string,
  authorId: string,
  msg: Pick<TgMessage, "media_group_id" | "reply_to_message">,
  item: Pick<InboxItem, "text" | "media">,
): Promise<InboxPost | null> {
  if (msg.media_group_id) {
    const album = await db.inbox.findByMediaGroup(chatId, msg.media_group_id);
    if (album) return album;
  }
  if (msg.reply_to_message) {
    const replied = await db.inbox.findByMessage(chatId, msg.reply_to_message.message_id);
    if (replied) return replied;
  }
  const since = new Date(Date.now() - MERGE_WINDOW_MS).toISOString();
  const recent = await db.inbox.findRecentByAuthor(chatId, authorId, since);
  if (!recent) return null;
  const recentHasText = recent.items.some((i) => i.text);
  const recentHasMedia = recent.items.some((i) => i.media);
  const hasMedia = Boolean(item.media);
  const last = recent.items.at(-1);
  if (hasMedia && !item.text && recentHasMedia && last && !last.media) return null; // máy trước đã có ảnh rồi chữ: ảnh này là máy mới
  if (hasMedia && !item.text) return recent; // ảnh gửi thêm, không chú thích
  if (hasMedia && !recentHasMedia) return recent; // chữ trước, ảnh sau
  if (!hasMedia && item.text && !recentHasText) return recent; // ảnh trước, chữ sau
  if (!hasMedia && item.text && recentHasMedia && isPriceOnly(item.text)) return recent; // giá gửi riêng ngay dưới máy
  return null;
}

function pickFile(msg: TgMessage): { file: TgFile; kind: "image" | "video"; ext: string } | null {
  if (msg.photo?.length) return { file: msg.photo[msg.photo.length - 1], kind: "image", ext: "jpg" };
  if (msg.video) return { file: msg.video, kind: "video", ext: extension(msg.video, "mp4") };
  const doc = msg.document;
  if (doc?.mime_type?.startsWith("image/")) return { file: doc, kind: "image", ext: extension(doc, "jpg") };
  if (doc?.mime_type?.startsWith("video/")) return { file: doc, kind: "video", ext: extension(doc, "mp4") };
  return null;
}

function extension(file: TgFile, fallback: string) {
  const fromName = file.file_name?.split(".").pop()?.toLowerCase();
  if (fromName && MEDIA_TYPES[fromName]) return fromName;
  const fromMime = file.mime_type?.split("/")[1]?.replace("quicktime", "mov").replace("jpeg", "jpg");
  return fromMime && MEDIA_TYPES[fromMime] ? fromMime : fromName || fallback;
}

async function saveMessageMedia(msg: TgMessage): Promise<{ media: InboxItem["media"]; problem: string | null }> {
  const picked = pickFile(msg);
  if (!picked) return { media: null, problem: null };
  const label = picked.kind === "image" ? "Ảnh" : "Video";
  if ((picked.file.file_size ?? 0) > TELEGRAM_MAX_DOWNLOAD) {
    return {
      media: null,
      problem: `${label} ${Math.round(picked.file.file_size! / MB)} MB, quá 20 MB nên bot không tải được. Gửi bản ngắn hơn, hoặc tải lên trang quản trị → Thư viện file.`,
    };
  }
  if (!MEDIA_TYPES[picked.ext]) {
    return { media: null, problem: `${label} đuôi .${picked.ext} web chưa nhận. Gửi lại dạng ảnh thường (JPG) hoặc MP4.` };
  }
  try {
    const { body } = await downloadTelegramFile(picked.file.file_id);
    const name = `telegram-${msg.chat.id}-${msg.message_id}.${picked.ext}`;
    const saved = await saveUpload(name, body);
    if (db.admin.writable) {
      await db.admin.addMedia({ ...saved, originalName: name, createdAt: new Date().toISOString() });
    }
    return { media: { kind: picked.kind, src: `/media/${saved.path}` }, problem: null };
  } catch (error) {
    console.error("Không lưu được file Telegram", error);
    return { media: null, problem: `${label} chưa lưu được, gửi lại giúp.` };
  }
}

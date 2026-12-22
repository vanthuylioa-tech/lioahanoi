import { beforeEach, describe, expect, it, vi } from "vitest";
import type { InboxPost } from "@/lib/types";
import type { InboxRepository } from "./repositories/types";

// Hộp thư trong bộ nhớ thay cho MySQL
const posts: InboxPost[] = [];
const inbox: InboxRepository = {
  list: async () => [...posts].reverse(),
  get: async (id) => posts.find((p) => p.id === id) ?? null,
  findByMediaGroup: async (chat, g) =>
    [...posts].reverse().find((p) => p.chatId === chat && p.items.some((i) => i.mediaGroupId === g)) ?? null,
  findByMessage: async (chat, m) =>
    [...posts].reverse().find((p) => p.chatId === chat && p.items.some((i) => i.messageId === m)) ?? null,
  findRecentByAuthor: async (chat, author, since) =>
    [...posts].reverse().find((p) => p.chatId === chat && p.authorId === author && p.status === "moi" && p.updatedAt >= since) ??
    null,
  create: async (post) => {
    const created = { ...post, id: posts.length + 1 };
    posts.push(created);
    return created;
  },
  saveItems: async (id, items, updatedAt) => {
    Object.assign(posts.find((p) => p.id === id)!, { items, updatedAt });
  },
  setStatus: async () => {},
};

vi.mock("./repositories", () => ({ db: { inbox, admin: { writable: false } } }));
vi.mock("./media", () => ({
  MEDIA_TYPES: { jpg: {}, mp4: {}, png: {} },
  saveUpload: vi.fn(async (name: string) => ({ kind: "image", path: `image/2026/12/${name}`, mime: "image/webp", sizeBytes: 1 })),
}));
const sent: string[] = [];
vi.mock("./telegram", () => ({
  TELEGRAM_MAX_DOWNLOAD: 20 * 1024 * 1024,
  inboxChatId: () => "-100",
  downloadTelegramFile: async () => ({ body: new ReadableStream(), filePath: "photos/x.jpg" }),
  sendTelegramMessage: async (_chat: string, text: string) => void sent.push(text),
  reactTo: async () => {},
}));

const { handleTelegramUpdate, isPriceOnly } = await import("./telegram-inbox");

let nextId = 1;
function send(fields: Record<string, unknown>, { chat = -100, user = 7 } = {}) {
  const message = {
    message_id: nextId++,
    date: 0,
    chat: { id: chat, type: "supergroup" },
    from: { id: user, is_bot: false, first_name: "Thợ", last_name: `Số ${user}` },
    ...fields,
  };
  return handleTelegramUpdate({ update_id: message.message_id, message } as never);
}
const photo = { photo: [{ file_id: "small", width: 90, height: 90 }, { file_id: "big", width: 1280, height: 960, file_size: 200_000 }] };

beforeEach(() => {
  posts.length = 0;
  sent.length = 0;
});

describe("nhóm Telegram viết bài", () => {
  it("album có chú thích thành một máy", async () => {
    await send({ ...photo, media_group_id: "A", caption: "DRI 10kVA loại A, 5tr" });
    await send({ ...photo, media_group_id: "A" });
    await send({ ...photo, media_group_id: "A" });
    expect(posts).toHaveLength(1);
    expect(posts[0].items.filter((i) => i.media)).toHaveLength(3);
    expect(posts[0].authorName).toBe("Thợ Số 7");
  });

  it("hai album có chú thích liên tiếp là hai máy", async () => {
    await send({ ...photo, media_group_id: "A", caption: "Máy 1" });
    await send({ ...photo, media_group_id: "A" });
    await send({ ...photo, media_group_id: "B", caption: "Máy 2" });
    await send({ ...photo, media_group_id: "B" });
    expect(posts.map((p) => p.items.length)).toEqual([2, 2]);
  });

  it("chữ trước ảnh sau, hoặc ảnh trước chữ sau, gộp làm một", async () => {
    await send({ text: "SH 20kVA siêu lướt" });
    await send({ ...photo, media_group_id: "A" });
    await send({ ...photo, media_group_id: "A" });
    await send({ ...photo, media_group_id: "B" }, { user: 8 });
    await send({ text: "Ổn áp 3 pha 30kVA" }, { user: 8 });
    expect(posts).toHaveLength(2);
    expect(posts.map((p) => p.items.length)).toEqual([3, 2]);
  });

  it("giá gửi riêng dưới ảnh là của máy phía trên, ảnh sau đó là máy mới", async () => {
    // Loạt tin thật của nhóm lioacu ngày 22/12/2026
    await send({ ...photo, caption: "THANH LÝ ỔN ÁP LiOA 1 PHA 30KVA, mã DRI-30000" });
    await send({ text: "Giá 15 triệu" });
    await send(photo);
    await send({ text: "THANH LÝ ỔN ÁP LiOA 1 PHA 15KVA. Giá bán : 8,500" });
    await send({ ...photo, caption: "Lioa 3pha 30kva hàng đã qua sử dụng.\nGiá 12,500. Bảo hành 36 tháng" });
    await send({ ...photo, media_group_id: "C", caption: "Lioa 3pha 30kva. Hàng siêu lướt. Giá 15 triệu" });
    await send({ ...photo, media_group_id: "C" });
    expect(posts.map((p) => p.items.filter((i) => i.media).length)).toEqual([1, 1, 1, 2]);
    expect(posts[0].items.map((i) => i.text)).toContain("Giá 15 triệu");
    expect(posts[1].items.map((i) => i.text).join()).toContain("8,500");
    expect(posts[2].items.map((i) => i.text).join()).toContain("12,500");
  });

  it("nhận ra tin chỉ có giá", () => {
    for (const t of ["Giá 15 triệu", "giá bán: 8,500", "8tr5", "12.500.000đ", "Giá 15 triệu nhé ạ"]) expect(isPriceOnly(t), t).toBe(true);
    for (const t of ["SH 20kVA siêu lướt", "Lioa 3pha 30kva giá 15 triệu", "DRI 10000", "10kva", "ok", "Máy 1"]) expect(isPriceOnly(t), t).toBe(false);
  });

  it("trả lời vào tin cũ thì bổ sung cho máy đó, sửa chú thích thì cập nhật", async () => {
    await send({ ...photo, caption: "Máy 1" });
    const first = posts[0].items[0].messageId;
    await send({ ...photo, caption: "Máy 2" });
    await send({ text: "Máy 1 giá 4tr5", reply_to_message: { message_id: first } });
    expect(posts[0].items.map((i) => i.text)).toEqual(["Máy 1", "Máy 1 giá 4tr5"]);
    await handleTelegramUpdate({
      update_id: 99,
      edited_message: { message_id: first, date: 0, chat: { id: -100, type: "supergroup" }, from: { id: 7, is_bot: false, first_name: "Thợ" }, caption: "Máy 1 DRII" },
    });
    expect(posts[0].items[0].text).toBe("Máy 1 DRII");
  });

  it("bỏ qua nhóm khác, lệnh, tin gửi lại; video quá 20MB thì báo", async () => {
    await send({ text: "tin nhóm đơn hàng" }, { chat: -200 });
    await send({ text: "/start" });
    expect(posts).toHaveLength(0);
    await send({ video: { file_id: "v", file_size: 50 * 1024 * 1024, mime_type: "video/mp4" }, caption: "Video test tải" });
    expect(posts[0].items[0].text).toContain("quá 20 MB");
    expect(sent[0]).toContain("quá 20 MB");
    const again = { update_id: 1, message: { message_id: posts[0].items[0].messageId, date: 0, chat: { id: -100, type: "group" }, from: { id: 7, is_bot: false, first_name: "Thợ" }, text: "x" } };
    await handleTelegramUpdate(again);
    expect(posts[0].items).toHaveLength(1);
  });

  it("/chatid trả lời số nhóm ở bất kỳ nhóm nào", async () => {
    await send({ text: "/chatid@LIOA_Cu_Don_Hang_bot" }, { chat: -555 });
    expect(sent).toEqual(["Chat id của nhóm này: -555"]);
  });
});

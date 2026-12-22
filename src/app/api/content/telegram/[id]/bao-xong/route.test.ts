import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { site } from "@/content/site";
import { INTRO_VIDEO_TITLE } from "@/lib/product-media";

const KEY = "k".repeat(30);
const product = {
  slug: "may-a", name: "Ổn áp LIOA DRII 15kVA", look: { shape: "half", body: "brown" } as object | null, stillImage: "/media/image/a.webp" as string | null,
  videos: [{ title: INTRO_VIDEO_TITLE }], variants: [{ condition: "loai-a", price: 8_500_000 }],
};
let post: object | null;
let found: { product: typeof product; published: boolean };

const setProductPublished = vi.fn();
const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("@/server/repositories", () => ({
  db: { inbox: { get: async () => post }, admin: { getProductForEdit: async () => found, setProductPublished } },
}));
const { POST } = await import("./route");

const sent: Record<string, unknown>[] = [];
let telegramOk = true;
const call = (body: object = {}, key = KEY) =>
  POST(new Request("http://x", { method: "POST", headers: { authorization: `Bearer ${key}` }, body: JSON.stringify(body) }), {
    params: Promise.resolve({ id: "5" }),
  });

beforeEach(() => {
  sent.length = 0;
  setProductPublished.mockClear();
  revalidatePath.mockClear();
  telegramOk = true;
  post = { id: 5, chatId: "-100", productSlug: "may-a", items: [{ messageId: 41, text: "Giá 15 triệu" }, { messageId: 42, media: {} }] };
  found = { product: { ...product }, published: false };
  vi.stubEnv("CONTENT_API_KEY", KEY);
  vi.stubEnv("TELEGRAM_BOT_TOKEN", "thu");
  vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
    sent.push(JSON.parse(String(init?.body)));
    return Response.json(telegramOk ? { ok: true, result: {} } : { ok: false, description: "chat not found" });
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

it("bài xong: cho hiện trên web rồi gửi link, trả lời dưới ảnh máy", async () => {
  expect((await (await call()).json()).data.published).toBe(true);
  expect(setProductPublished).toHaveBeenCalledWith("may-a", true);
  expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
  expect(sent[0]).toMatchObject({ chat_id: "-100", reply_parameters: { message_id: 42 } });
  expect(sent[0].text).toContain(`Link bài: ${site.url}/san-pham/may-a`);
});

it("publish false: giữ ẩn, gửi link duyệt, giá và điều cần xem lại", async () => {
  expect((await call({ publish: false, note: "kích thước lấy từ bảng tra" })).status).toBe(200);
  expect(setProductPublished).not.toHaveBeenCalled();
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({ chat_id: "-100", reply_parameters: { message_id: 42 } });
  const text = String(sent[0].text);
  expect(text).toContain(`${site.url}/quan-tri/san-pham/may-a`);
  expect(text).toContain("8.500.000");
  expect(text).toContain("Cần xem lại: kích thước lấy từ bảng tra");
});

it("bài đang hiện: chỉ gửi link bài", async () => {
  found.published = true;
  await call();
  expect(sent[0].text).toContain(`${site.url}/san-pham/may-a`);
  expect(sent[0].text).not.toContain("quan-tri");
});

it("máy trùng: báo đã cập nhật ảnh, không báo viết bài mới", async () => {
  found.published = true;
  await call({ updated: true });
  expect(sent[0].text).toContain("Đã cập nhật ảnh cho bài có sẵn: Ổn áp LIOA DRII 15kVA");
  expect(sent[0].text).not.toContain("Đã viết xong");
});

it("bài chưa xong, chưa có bài, sai khoá thì không gửi", async () => {
  found.product.videos = [];
  found.product.stillImage = null;
  const res = await call();
  expect(res.status).toBe(409);
  expect((await res.json()).error).toContain("ảnh 3D, video giới thiệu");
  post = { ...post, productSlug: null };
  expect((await call()).status).toBe(409);
  post = null;
  expect((await call()).status).toBe(404);
  expect((await call({}, "sai")).status).toBe(401);
  expect(setProductPublished).not.toHaveBeenCalled();
  expect(sent).toHaveLength(0);
});

it("Telegram báo lỗi thì trả lỗi, không coi là đã gửi", async () => {
  telegramOk = false;
  expect((await call()).status).toBe(502);
});

import { beforeEach, expect, it, vi } from "vitest";

const KEY = "k".repeat(30);
const setStatus = vi.fn();
vi.mock("@/server/repositories", () => ({
  db: {
    inbox: { get: async (id: number) => (id === 5 ? { id: 5 } : null), setStatus },
    admin: { getProductForEdit: async (slug: string) => (slug === "may-a" ? {} : null) },
  },
}));
const { PATCH } = await import("./route");
const call = (body: object, id = "5") =>
  PATCH(new Request("http://x", { method: "PATCH", headers: { authorization: `Bearer ${KEY}` }, body: JSON.stringify(body) }), {
    params: Promise.resolve({ id }),
  });

beforeEach(() => {
  setStatus.mockClear();
  vi.stubEnv("CONTENT_API_KEY", KEY);
});

it("tin trùng được nối vào bài đã có", async () => {
  expect((await call({ status: "da-viet", productSlug: "may-a" })).status).toBe(200);
  expect(setStatus).toHaveBeenCalledWith(5, "da-viet", "may-a");
});

it("bỏ tin thì giữ nguyên bài đang nối; bài không có thật thì từ chối", async () => {
  await call({ status: "bo" });
  expect(setStatus).toHaveBeenLastCalledWith(5, "bo", undefined);
  expect((await call({ status: "da-viet", productSlug: "khong-co" })).status).toBe(404);
  expect(setStatus).toHaveBeenCalledTimes(1);
});

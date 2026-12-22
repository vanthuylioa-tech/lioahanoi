import { afterEach, expect, it, vi } from "vitest";
import type { Order } from "@/lib/types";
import { orderMessage } from "./notify";
import { sendTelegramMessage, splitMessage } from "./telegram";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

it("tin ngắn giữ nguyên, dòng quá dài vẫn cắt được", () => {
  expect(splitMessage("Đơn 1\nMáy A")).toEqual(["Đơn 1\nMáy A"]);
  expect(splitMessage("abcdefg", 3)).toEqual(["abc", "def", "g"]);
  expect(splitMessage("ab\ncd\nef", 5)).toEqual(["ab\ncd", "ef"]);
});

it("đơn 50 loại máy gửi thành nhiều tin, đúng thứ tự, đủ mọi máy", async () => {
  vi.stubEnv("TELEGRAM_BOT_TOKEN", "thu");
  const sent: string[] = [];
  vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
    sent.push(JSON.parse(String(init?.body)).text);
    return Response.json({ ok: true, result: {} });
  });
  const lines = Array.from({ length: 50 }, (_, i) => ({ sku: `SP${i}`, name: "Ổn áp LIOA ".repeat(15), qty: 1, unitPrice: 1_000_000 }));
  const order: Order = {
    code: "NL1", createdAt: "2026-12-22T00:00:00Z", payment: "cod", invoice: null, lines,
    customer: { name: "Khách", phone: "0988230699", address: "1 Phố", province: "Hà Nội", note: null },
    fulfilment: { method: "delivery", storeId: null },
    subtotal: 50_000_000, discount: 0, coupon: null, total: 50_000_000,
  };
  const { text } = orderMessage(order);
  await sendTelegramMessage("1", text);
  expect(sent.length).toBeGreaterThan(1);
  expect(sent.every((part) => part.length <= 4096)).toBe(true);
  expect(sent.join("\n")).toBe(text);
});

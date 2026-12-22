import { afterEach, expect, it, vi } from "vitest";
import { seedProducts } from "@/test/sample-products";
import { db } from "@/server/repositories";
import { POST } from "./route";

const call = { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "search_products", arguments: { query: "10kva" } } };
const send = (body: unknown) => POST(new Request("https://x.test/api/mcp", { method: "POST", body: JSON.stringify(body) }));

afterEach(() => vi.restoreAllMocks());

it("nhận lô vừa phải, từ chối lô quá lớn mà không đọc MySQL", async () => {
  const list = vi.spyOn(db.catalog, "listProducts").mockResolvedValue(seedProducts);
  const fine = await send([call, { ...call, id: 2 }]);
  expect(fine.status).toBe(200);
  expect(await fine.json()).toHaveLength(2);

  list.mockClear();
  expect((await send(Array(21).fill(call))).status).toBe(400);
  expect((await send([])).status).toBe(400);
  expect(list).not.toHaveBeenCalled();
});

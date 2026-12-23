import { describe, expect, it } from "vitest";
import type { ListingItem } from "@/lib/types";
import { noel, pickNoelItems } from "./noel";

const item = (sku: string, stock: number | null = null) => ({ sku, stock }) as ListingItem;
const before = Date.parse(noel.endsAt) - 1000;
const all = noel.skus.map((sku) => item(sku));

describe("pickNoelItems", () => {
  it("giữ thứ tự khai báo, bỏ máy ngoài danh sách", () => {
    const listing = [item("KHAC"), ...all.toReversed()];
    expect(pickNoelItems(listing, before).map((i) => i.sku)).toEqual(noel.skus);
  });

  it("bỏ máy hết hàng hoặc đã ẩn", () => {
    const listing = [item(noel.skus[0], 0), item(noel.skus[1], 2)];
    expect(pickNoelItems(listing, before).map((i) => i.sku)).toEqual([noel.skus[1]]);
  });

  it("hết hạn thì ẩn cả khu", () => {
    expect(pickNoelItems(all, Date.parse(noel.endsAt) + 1)).toEqual([]);
  });
});

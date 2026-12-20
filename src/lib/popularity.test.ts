import { describe, expect, it } from "vitest";
import { sortByDemand, spreadCapacities } from "./popularity";
import type { ListingItem } from "./types";

const item = (sku: string, over: Partial<ListingItem>) =>
  ({
    sku,
    brand: "LIOA",
    series: "SH",
    categorySlug: "on-ap-lioa-1-pha",
    phase: 1,
    kva: 10,
    stock: null,
    image: { src: "/a.webp", alt: "" },
    ...over,
  }) as ListingItem;
const skus = (items: ListingItem[]) => items.map((i) => i.sku);

describe("sortByDemand", () => {
  it("đưa công suất hay tìm lên trước, cùng công suất thì DRI, SH, DRII", () => {
    const items = [
      item("sh50", { kva: 50 }),
      item("drii10", { series: "DRII" }),
      item("sh10", {}),
      item("sh7.5", { kva: 7.5 }),
      item("dri10", { series: "DRI" }),
    ];
    expect(skus(sortByDemand(items))).toEqual(["dri10", "sh10", "drii10", "sh7.5", "sh50"]);
  });

  it("máy ngoài danh sách xếp sau, nhỏ trước lớn sau; biến áp sau ổn áp", () => {
    const threePhase = { categorySlug: "on-ap-3-pha-kho", phase: 3 as const, series: "SH3" };
    const items = [
      item("ba15", { categorySlug: "bien-ap-ha-ap-3-pha", phase: 3, kva: 15 }),
      item("1000", { ...threePhase, kva: 1000 }),
      item("150", { ...threePhase, kva: 150 }),
      item("30", { ...threePhase, kva: 30 }),
    ];
    expect(skus(sortByDemand(items))).toEqual(["30", "150", "1000", "ba15"]);
  });

  it("máy hết hàng xuống cuối, máy ngang nhau giữ thứ tự cũ", () => {
    const items = [item("het", { stock: 0 }), item("a", {}), item("b", {}), item("to", { kva: 50 })];
    expect(skus(sortByDemand(items))).toEqual(["a", "b", "to", "het"]);
  });
});

it("spreadCapacities lấy mỗi công suất một máy trước", () => {
  const items = [item("a", {}), item("b", {}), item("c", { kva: 5 }), item("d", { phase: 3 })];
  expect(skus(spreadCapacities(items))).toEqual(["a", "c", "d", "b"]);
});

import { describe, expect, it } from "vitest";
import { machineOf, parseSize } from "./look";
import { sizeText } from "./types";

describe("parseSize", () => {
  it("dài x rộng x cao: cạnh ngắn quay ra trước", () => {
    expect(parseSize("652 x 312 x 510 mm", { shape: "half" })).toEqual({ w: 312, d: 652, h: 510 });
  });
  it("máy nằm: cạnh dài quay ra trước", () => {
    expect(parseSize("488 x 690 x 450 mm", { shape: "wide" })).toEqual({ w: 690, d: 488, h: 450 });
  });
  it("đổi cm sang mm và hiểu RxDxC", () => {
    expect(parseSize("45 × 60 × 80 cm", { shape: "half" })).toEqual({ w: 450, d: 600, h: 800 });
    expect(parseSize("560x650x830mm (RxDxC)", { shape: "tower" })).toEqual({ w: 560, d: 650, h: 830 });
  });
  it("thiếu số thì bỏ qua", () => {
    expect(parseSize(null, { shape: "half" })).toBeNull();
    expect(parseSize("510 mm", { shape: "half" })).toBeNull();
  });
});

describe("machineOf", () => {
  it("dùng hồ sơ ngoại hình lưu trong MySQL", () => {
    const look = { shape: "half" as const, body: "maroon", brand: "standa", model: "ST-20000" };
    const m = machineOf({ slug: "x", shortName: "", model: "", phase: 1, kva: 20, dimensions: "700 x 480 x 660 mm", look });
    expect(m.look).toBe(look);
    expect(sizeText(m)).toBe("Cao 660 mm · Rộng 480 mm · Sâu 700 mm");
  });
  it("sản phẩm mới chưa có hồ sơ: vẫn dựng được nhưng không ghi số đo đoán", () => {
    const m = machineOf({ slug: "moi", shortName: "LIOA SH 10kVA", model: "", phase: 1, kva: 10, dimensions: null });
    expect(m.look.shape).toBe("half");
    expect(sizeText(m)).toBe("");
  });
});

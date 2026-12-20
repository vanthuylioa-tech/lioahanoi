import { describe, expect, it } from "vitest";
import { dimensionsFromBody } from "./dimensions";
import { parseSize } from "./machine/look";

const p = (text: string) => [{ type: "paragraph" as const, text }];

describe("dimensionsFromBody", () => {
  it("đọc số đo viết trong đoạn văn", () => {
    expect(dimensionsFromBody(p("Kích thước (DxRxC)mm: (285x208x218)mm"))).toBe("285 x 208 x 218 mm");
    expect(dimensionsFromBody(p("Điện áp ra: 220V Kích thước (DxRxC): 700x480x660 mm Trọng lượng: 86kg"))).toBe("700 x 480 x 660 mm");
  });
  it("bảng nhiều cột: số đo ở dòng dưới tên cột", () => {
    const items = ["Công suất (Kva): Kích thước (DxRxC) (mm): Trọng lượng (Kg)", "NL – 3000W: 3: 410 x 280 x 640: 31: 2 năm"];
    expect(dimensionsFromBody([{ type: "list", items }])).toBe("410 x 280 x 640 mm");
  });
  it("máy ghép nhiều tủ: ghi rõ số tủ, mô hình 3D không lấy làm số đo cả bộ", () => {
    const text = dimensionsFromBody(p("Kích thước (DxRxC)mm: (1750x850x1430) x 3 máy"));
    expect(text).toBe("1750 x 850 x 1430 mm x 3 máy");
    expect(parseSize(text, { shape: "tower" })).toBeNull();
  });
  it("giữ thứ tự RxDxC", () => {
    expect(parseSize(dimensionsFromBody(p("Kích thước (RxDxC): 56x65x83 cm")), { shape: "tower" })).toEqual({ w: 560, d: 650, h: 830 });
  });
  it("không có số, thiếu đơn vị hoặc không phải kích thước thì bỏ", () => {
    expect(dimensionsFromBody(p("Kích thước nhỏ gọn, dễ lắp đặt"))).toBeNull();
    expect(dimensionsFromBody(p("Kích thước: 285x208x218"))).toBeNull();
    expect(dimensionsFromBody(p("Dây 10x20x30 mm"))).toBeNull();
  });
});

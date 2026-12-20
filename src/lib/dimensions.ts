import type { ContentBlock } from "./types";

const N = String.raw`(\d+(?:[.,]\d+)?)`;
const TRIPLE = new RegExp(String.raw`${N}\s*[x×*]\s*${N}\s*[x×*]\s*${N}(?!\d)`, "i");
/** "(2100x860x1200) x 3 máy": số đo của từng tủ, không phải của cả bộ */
const PER_UNIT = /[x×*]\s*(\d+)\s*(máy|tủ)/i;

export function isPerUnitSize(text: string) {
  return PER_UNIT.test(text);
}

/**
 * Ô kích thước để trống thì tìm trong bài viết: "Kích thước (DxRxC)mm: (285x208x218)mm" → "285 x 208 x 218 mm".
 * Chỉ nhận số đứng sau chữ "kích thước", đủ 3 chiều và có đơn vị; không chắc thì trả null.
 */
export function dimensionsFromBody(body: ContentBlock[]): string | null {
  for (const block of body) {
    const lines = block.type === "list" ? block.items : [block.text];
    for (const [i, line] of lines.entries()) {
      const at = line.search(/kích\s*thước/i);
      if (at < 0) continue;
      const rest = line.slice(at);
      // Bảng nhiều cột: tên cột ở một dòng, số đo ở dòng ngay dưới
      for (const text of [rest, `${rest} ${lines[i + 1] ?? ""}`]) {
        const m = text.match(TRIPLE);
        if (!m) continue;
        const near = text.slice(0, m.index! + m[0].length + 12);
        const unit = near.match(/(?:\b|\d)(mm|cm)\b/i)?.[1].toLowerCase();
        if (!unit) continue;
        const each = text.slice(m.index! + m[0].length, m.index! + m[0].length + 20).match(PER_UNIT);
        const order = /R\s*x\s*[DS]\s*x\s*C/i.test(near) ? " (RxDxC)" : "";
        return `${m[1]} x ${m[2]} x ${m[3]} ${unit}${order}${each ? ` x ${each[1]} ${each[2].toLowerCase()}` : ""}`;
      }
    }
  }
  return null;
}

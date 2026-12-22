/**
 * Dọn bài mô tả chuyển từ web WordPress cũ: bỏ phần liên hệ, địa chỉ cũ, giá, lời hứa giao miễn phí,
 * thời hạn bảo hành, VAT chép trong bài (web đã hiện từ một chỗ duy nhất, chép lại thì lệch nhau).
 * Chỉ xử lý dữ liệu, không đọc mạng, nên test được riêng.
 */
import type { ContentBlock } from "../../src/lib/types";

/** Đụng dòng nào bỏ cả dòng đó */
const DROP_LINE: RegExp[] = [
  /\b0\d{2,3}[ .]?\d{3}[ .]?\d{3}\b/, // số điện thoại
  /hotline|e-?mail|@|https?:|hostingersite/i,
  /195 quang trung|10 xa la|1031 giải phóng|lk05|trụ sở|^(cơ sở|chi nhánh) \d|^địa chỉ/i,
  /công ty tnhh sx và tm|ổn áp nhật linh – việt nam/i,
  /^>|mời quý khách|xem thêm\s*:?$/i,
  /^[…. ]*vvv?[…. ]*$/i,
  /^(liên hệ|nhanh tay|gọi ngay|để (được tư vấn|sở hữu|đặt)|đừng bỏ lỡ|số lượng có hạn)/i,
  /^(giá (công ty|bán|niêm yết|chỉ|ưu đãi|lioa|ổn áp|tham khảo)|\(giá niêm yết|chế độ bảo hành|bảo hành|vận chuyển|hình thức giao)/i,
  /^dưới đây là hình ảnh/i,
  /thay đổi không cần báo trước|bảo hành\s*$/i,
];

/** Đụng ý nào bỏ ý đó, giữ phần còn lại của đoạn */
const DROP_PART: RegExp[] = [
  /\d{1,3}(?:[.,]\d{3}){2,}|\d ?triệu/i, // số tiền từ một triệu
  /khuyến mại|(giảm|chiết khấu)[^.;]*\d+ ?%/i,
  /bảo hành[^.;]*\d|\d+ (tháng|năm)[^.;]*bảo hành|đổi máy mới/i,
  /miễn phí|(giao hàng|vận chuyển|lắp đặt)[^.;]*(\d+ ?km|cod|tận nơi)|gửi (cod|ô tô)|chuyển phát/i,
  /thuế vat|vat 10%/i,
  /liên hệ (ngay|với chúng tôi|để)|đừng (ngần ngại|bỏ lỡ)|số lượng có hạn|rẻ nhất|cước phí/i,
];

const clause = (text: string) => DROP_PART.some((r) => r.test(text));

/** Bỏ năm sản xuất cũ, "…vvv…", dấu câu thừa */
export function tidy(text: string) {
  return text
    .replace(/\s*\(?\s*đời\s+mớii?(?:\s+nhất)?(?:\s+hiện nay)?(?:\s+từ)?(?:\s*\d{4}(?:\s*[–-]\s*\d{4})?)?\s*\)?/giu, " ")
    .replace(/\s*(?:sản xuất|đời)\s+20[12]\d\s*[–-]\s*20[12]\d/giu, "")
    .replace(/\s*\bnew\s+20[12]\d\b/giu, "")
    .replace(/(mới)\s+20[12]\d(?!\d)/giu, "$1")
    .replace(/\s+trong năm 20[12]\d/giu, "")
    .replace(/[…. ]*\bv{3,}\b[…. ]*/giu, "… ")
    .replace(/\s*,?\s*giá (?:chiết khấu )?cực tốt|\s*,?\s*giảm giá cực sâu|\s*,?\s*giá ưu đãi đặc biệt/giu, "")
    .replace(/(m)ầ(u)/giu, (m, a, b) => a + (m === m.toUpperCase() ? "À" : "à") + b)
    .replace(/n(ghi sáng)/giu, "$1")
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/,\s*,/g, ",")
    .replace(/\s{2,}/g, " ")
    .replace(/^[\s,+–-]+|[\s,–:-]+$/g, "")
    .trim();
}

/** Trả về null nếu cả dòng nên bỏ */
export function cleanText(raw: string): string | null {
  const text = raw.trim();
  if (DROP_LINE.some((r) => r.test(text))) return null;
  const kept = text
    .split(/(?<=(?<!TP)[.!?])\s+(?=\p{Lu})/u)
    .map((sentence) => {
      if (!clause(sentence)) return sentence;
      // Tách vế theo dấu phẩy và gạch ngang, giữ lại dấu nối của các vế còn dùng được
      const [first, ...rest] = sentence.split(/(?=,\s)|(?=\s–\s)/);
      const good = [first, ...rest.filter((part) => !clause(part))].join("");
      // Ý chính nằm ở vế đầu: vế đầu hỏng, hoặc còn lại quá ngắn, thì bỏ cả câu
      if (clause(first) || good.length < 40) return "";
      return good.replace(/[\s,;.!]*$/, "") + (/[.!?]$/.test(sentence) ? "." : "");
    })
    .filter(Boolean)
    .join(" ");
  const result = tidy(kept);
  return /\p{L}{2}/u.test(result) ? result : null;
}

/** Đoạn ngắn đứng ngay trước danh sách là đầu mục viết thường ("Ưu Điểm Nổi Bật") */
const isLabel = (block: ContentBlock) =>
  block.type === "heading" || (block.type === "paragraph" && block.text.length <= 60 && !/[.!?]$/.test(block.text));

export function cleanBlocks(blocks: ContentBlock[]): ContentBlock[] {
  // Bỏ đầu mục rỗng có thể làm đầu mục phía trên thành rỗng: lặp tới khi không đổi nữa
  const result = cleanOnce(blocks);
  return JSON.stringify(result) === JSON.stringify(blocks) ? result : cleanBlocks(result);
}

function cleanOnce(blocks: ContentBlock[]): ContentBlock[] {
  const cleaned = blocks.flatMap((block): (ContentBlock | { gap: true })[] => {
    if (block.type === "list") {
      const items = block.items.flatMap((item) => cleanText(item) ?? []);
      return items.length ? [{ type: "list", items }] : [{ gap: true }];
    }
    const text = cleanText(block.text);
    return text ? [{ type: block.type, text }] : [{ gap: true }];
  });
  // Đầu mục mất hết nội dung bên dưới thì bỏ theo
  return cleaned.filter((block, i): block is ContentBlock => {
    if ("gap" in block) return false;
    if (!isLabel(block)) return true;
    const next = cleaned[i + 1];
    if (!next) return false;
    if (!("gap" in next)) return true;
    const after = cleaned.slice(i + 1).find((b) => !("gap" in b)) as ContentBlock | undefined;
    return !!after && !isLabel(after);
  });
}

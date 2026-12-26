import type { Metadata } from "next";
import type { Category } from "@/content/categories";
import type { Faq } from "@/content/faq";
import { isHanoiSite, shippingText, site, vatText } from "@/content/site";
import { formatDecimal, formatInputRange, formatKva, formatShortVnd, formatVnd } from "./format";
import type { ListingItem } from "./types";

/**
 * Tiêu đề, mô tả cho Google. lioahanoi.com nhắm khách tìm "… Hà Nội", lioachinhhang.com nhắm khách cả nước,
 * để hai web không tranh nhau cùng một từ khoá.
 */
const sellingPhrase: (items: ListingItem[]) => string = () => (isHanoiSite ? "tại Hà Nội" : "chính hãng");
const visitPhrase = isHanoiSite
  ? `Xem máy tại ${site.stores.length} cửa hàng Hà Nội, giao và lắp tận nơi.`
  : `Giao hàng toàn quốc, xem máy tại ${site.stores.length} cửa hàng Hà Nội.`;

/** Dưới ngưỡng này thì giá dạng "0,02tr" khó đọc, ghi đủ số */
const priceFrom = (items: ListingItem[]) => {
  const min = Math.min(...items.map((i) => i.price));
  return min >= 1_000_000 ? formatShortVnd(min) : formatVnd(min);
};

const inStock = (items: ListingItem[]) => items.filter((i) => i.stock !== 0);

/** Google cắt tiêu đề khoảng 60 ký tự: tiêu đề dài thì bỏ phần "| tên web" để chữ quan trọng còn chỗ */
export function pageTitle(title: string): Metadata["title"] {
  return title.length + site.name.length + 3 > 65 ? { absolute: title } : title;
}

export function categoryMeta(category: Category, items: ListingItem[]) {
  const available = inStock(items);
  const name = category.clearanceOnly ? category.name : `${category.name} ${sellingPhrase(available)}`;
  if (available.length === 0) return { title: name, description: `${category.description} ${visitPhrase}` };
  const kvas = available.flatMap((i) => (i.kva ? [i.kva] : []));
  const [min, max] = [Math.min(...kvas), Math.max(...kvas)];
  const range = kvas.length > 0 && min < max ? `, ${formatDecimal(min)}–${formatKva(max)}` : "";
  return {
    title: `${name}, giá từ ${priceFrom(available)}`,
    description: `${category.description} ${available.length} máy đang bán${range}, giá từ ${priceFrom(available)}. ${visitPhrase}`,
  };
}

// ---------- trang theo công suất: /on-ap-lioa-1-pha/10kva ----------

export const capacitySlug = (kva: number) => `${kva.toString().replace(".", "-")}kva`;

/** "7-5kva" → 7.5; viết khác dạng chuẩn thì null, để mỗi công suất chỉ có một địa chỉ */
export function parseCapacitySlug(slug: string): number | null {
  const match = slug.match(/^(\d+)(?:-(\d+))?kva$/);
  if (!match) return null;
  const kva = Number(match[2] ? `${match[1]}.${match[2]}` : match[1]);
  return kva > 0 && capacitySlug(kva) === slug ? kva : null;
}

export const capacityName = (category: Category, kva: number) =>
  category.capacityName?.replace("{kva}", formatKva(kva)) ?? `${category.name} ${formatKva(kva)}`;

export interface CapacityGroup {
  kva: number;
  name: string;
  href: string;
  items: ListingItem[];
  priceFrom: string;
}

/** Máy còn hàng gom theo công suất, nhỏ trước. Danh mục không khai báo `capacityName` thì không có trang công suất. */
export function capacityGroups(category: Category, items: ListingItem[]): CapacityGroup[] {
  if (!category.capacityName) return [];
  const groups = new Map<number, ListingItem[]>();
  for (const item of inStock(items)) {
    if (item.kva) groups.set(item.kva, [...(groups.get(item.kva) ?? []), item]);
  }
  return [...groups]
    .sort(([a], [b]) => a - b)
    .map(([kva, list]) => ({
      kva,
      name: capacityName(category, kva),
      href: `/${category.slug}/${capacitySlug(kva)}`,
      items: list,
      priceFrom: priceFrom(list),
    }));
}

/** Chỉ một máy thì trang công suất gần như trùng trang sản phẩm: vẫn mở được nhưng không đưa lên Google */
export const isIndexable = (group: CapacityGroup) => group.items.length > 1;

/** "SH (150–250V), DRI (90–250V)": mỗi dải điện vào đang có ghi một lần, dải rộng đứng sau. Có máy thiếu số liệu thì trả về rỗng. */
function inputRanges(items: ListingItem[]) {
  const ranges = new Map<string, { min: number; series: string }>();
  for (const { series, inputMin, inputMax } of items) {
    const range = formatInputRange(inputMin, inputMax);
    if (!range || !inputMin) return [];
    const known = /^(SH3?|DRI{0,2}|DR3)$/.test(series) ? series : "";
    ranges.set(range, { min: inputMin, series: ranges.get(range)?.series || known });
  }
  return [...ranges]
    .sort(([, a], [, b]) => b.min - a.min)
    .map(([range, { series }]) => (series ? `${series} (${range})` : range));
}

export function capacityMeta(category: Category, kva: number, items: ListingItem[]) {
  const available = inStock(items);
  const name = capacityName(category, kva);
  if (available.length === 0) return { title: name, description: `${name}: tạm hết hàng trên web, gọi ${site.hotline.display} để hỏi hàng. ${visitPhrase}` };
  const ranges = inputRanges(available);
  return {
    title: `${name} ${sellingPhrase(available)}, giá từ ${priceFrom(available)}`,
    description: `${name}: ${available.length} máy đang bán, giá từ ${priceFrom(available)}${ranges.length > 0 ? `, điện vào ${ranges.join(", ")}` : ""}. ${visitPhrase}`,
  };
}

/** Hỏi đáp tính từ máy đang có và công thức chọn công suất của web, không có số liệu nào tự nghĩ ra */
export function capacityFaq(category: Category, kva: number, items: ListingItem[]): Faq[] {
  const available = inStock(items);
  const name = capacityName(category, kva);
  const kw = (factor: number) => `${formatDecimal(Math.round((kva / factor) * 10) / 10)}kW`;
  const prices = available.map((i) => i.price);
  const [min, max] = [Math.min(...prices), Math.max(...prices)];
  const ranges = inputRanges(available);
  return [
    ...(available.length > 0
      ? [
          {
            question: `${name} giá bao nhiêu?`,
            answer: `Đang có ${available.length} máy, giá ${min === max ? formatVnd(min) : `từ ${formatVnd(min)} đến ${formatVnd(max)}`} tuỳ dòng máy. ${vatText}. ${shippingText}.`,
          },
        ]
      : []),
    {
      question: `Ổn áp ${formatKva(kva)} dùng được cho bao nhiêu kW thiết bị?`,
      answer: `Nên để tổng công suất thiết bị chạy cùng lúc khoảng ${kw(1.5)} trở xuống. Nếu phần lớn là máy có động cơ như điều hoà, máy bơm, máy nén thì khoảng ${kw(2)} trở xuống, vì lúc khởi động các máy này cần dòng lớn hơn.`,
    },
    ...(ranges.length > 1
      ? [
          {
            question: `${name} nên chọn dòng nào?`,
            answer: `Chọn theo điện áp thấp nhất ở nhà bạn vào giờ cao điểm. Đang có: ${ranges.join(", ")}. Điện càng yếu thì càng cần máy có dải điện vào rộng.`,
          },
        ]
      : []),
  ];
}

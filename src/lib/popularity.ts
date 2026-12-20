import type { ListingItem } from "./types";

/**
 * Công suất khách tìm nhiều nhất lên trước, dạng "số pha-kVA".
 * Xếp theo gợi ý tìm kiếm Google và YouTube tại Việt Nam (12/2026), ưu tiên từ khoá hỏi giá.
 * Nhu cầu đổi thì sửa thứ tự ở đây, cả web đổi theo.
 */
const capacityDemand = [
  "1-10",
  "1-5",
  "1-7.5",
  "1-15",
  "1-3",
  "3-30",
  "1-20",
  "3-20",
  "1-2",
  "3-15",
  "3-45",
  "1-1",
  "1-30",
  "3-10",
  "3-60",
  "1-0.5",
  "1-50",
  "3-75",
  "3-100",
  "3-50",
];

const seriesDemand = ["DRI", "SH", "DRII", "SH3", "DR3"];

const capacityKey = (i: ListingItem) => `${i.phase}-${i.kva}`;

/** Không có trong danh sách thì đứng sau mọi mục có trong danh sách */
function rank(list: string[], value: string) {
  const index = list.indexOf(value);
  return index === -1 ? list.length : index;
}

/** Số nhỏ đứng trước; so lần lượt từng số */
function sortKeys(i: ListingItem) {
  const transformer = i.categorySlug.startsWith("bien-ap");
  const stabilizer = i.categorySlug.startsWith("on-ap");
  return [
    Number(i.stock === 0),
    stabilizer ? 0 : transformer ? 1 : 2,
    // Biến áp không có số liệu đủ rõ theo công suất nên xếp từ nhỏ đến lớn
    stabilizer ? rank(capacityDemand, capacityKey(i)) : 0,
    i.kva ?? Number.MAX_SAFE_INTEGER,
    Number(!i.image),
    Number(i.brand !== "LIOA"),
    rank(seriesDemand, i.series),
  ];
}

/** Máy khách hay tìm lên đầu. Bằng nhau thì giữ thứ tự cũ. */
export function sortByDemand(items: ListingItem[]) {
  return items
    .map((item) => ({ item, keys: sortKeys(item) }))
    .sort((a, b) => {
      const at = a.keys.findIndex((key, n) => key !== b.keys[n]);
      return at === -1 ? 0 : a.keys[at] - b.keys[at];
    })
    .map(({ item }) => item);
}

/** Mỗi mức công suất một máy trước, máy trùng mức xếp sau: khối ít ô ở trang chủ không bị toàn 10kVA */
export function spreadCapacities(items: ListingItem[]) {
  const seen = new Set<string>();
  const first: ListingItem[] = [];
  const rest: ListingItem[] = [];
  for (const item of items) {
    const key = capacityKey(item);
    (seen.has(key) ? rest : first).push(item);
    seen.add(key);
  }
  return [...first, ...rest];
}

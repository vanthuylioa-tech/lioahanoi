import type { ListingItem } from "@/lib/types";
import { usedSiteUrl } from "./site";

/** Mỗi nhóm quảng cáo một mục. Thêm mục mới là có ngay trang /lp/<keyword>. */
export interface Landing {
  keyword: string;
  title: string;
  /** Phần được tô vàng trong H1 phải nằm nguyên văn trong `h1` */
  h1: string;
  highlight: string;
  intro: string;
  phase: 1 | 3;
  /** Ưu tiên máy gần mức công suất này */
  focusKva: number | null;
  /** Mỗi mức công suất này hiện một máy rẻ nhất còn hàng, thay cho `focusKva` */
  showcaseKva?: number[];
  usedOnly: boolean;
  capacityOptions: string[];
  ticks: string[];
}

const commonTicks = ["Hàng mới 100%, nguyên đai nguyên kiện", "Chạy thử, gửi video đúng máy qua Zalo"];

/**
 * Trang quảng cáo cho hàng mới. Từ khoá máy cũ ("-cu") không đặt ở đây mà chuyển sang lioacu.com
 * (xem `usedLandingUrl`), để quảng cáo máy cũ lỡ trỏ về web này vẫn tới đúng chỗ.
 */
export const landings: Landing[] = [
  {
    keyword: "on-ap-lioa-3-pha",
    title: "Ổn áp LIOA 3 pha chính hãng 30–2000kVA cho nhà xưởng",
    h1: "Ổn áp LIOA 3 pha chính hãng 30 – 2000kVA cho nhà xưởng",
    highlight: "30 – 2000kVA",
    intro: "Gửi danh sách máy móc, kỹ thuật viên tính công suất và báo giá máy mới kèm thời gian giao.",
    phase: 3,
    focusKva: null,
    usedOnly: false,
    capacityOptions: ["30–100kVA", "100–300kVA", "Trên 300kVA", "Chưa rõ, cần tư vấn"],
    ticks: [...commonTicks, "Khảo sát tải trước khi báo giá", "Giao, lắp đặt và nghiệm thu tận xưởng"],
  },
  {
    keyword: "on-ap-lioa-1-pha",
    title: "Ổn áp LIOA 1 pha chính hãng cho gia đình, cửa hàng",
    h1: "Ổn áp LIOA 1 pha chính hãng, giá chiết khấu",
    highlight: "giá chiết khấu",
    intro: "Nhắn số điều hoà, tủ lạnh, bình nóng lạnh đang dùng, chúng tôi chọn máy vừa đủ công suất.",
    phase: 1,
    focusKva: null,
    // Nhà dùng 1–3 điều hoà cần 5–10kVA; 15kVA cho nhà nhiều tầng
    showcaseKva: [5, 7.5, 10, 15],
    usedOnly: false,
    capacityOptions: ["3–5kVA", "7,5–10kVA", "15–20kVA", "Chưa rõ, cần tư vấn"],
    ticks: [...commonTicks, "Giao hàng toàn quốc", "Xem máy tại 3 cửa hàng Hà Nội"],
  },
  {
    keyword: "on-ap-lioa-10kva",
    title: "Ổn áp LIOA 10kVA chính hãng, hàng mới 100%",
    h1: "Ổn áp LIOA 10kVA cho nhà 2–3 điều hoà",
    highlight: "10kVA",
    intro: "Đủ dòng SH, DRI, DRII 10kVA mới 100%, chọn theo điện áp nhà bạn.",
    phase: 1,
    focusKva: 10,
    usedOnly: false,
    capacityOptions: ["7,5–10kVA", "15–20kVA", "Chưa rõ, cần tư vấn"],
    ticks: [...commonTicks, "DRI chịu điện yếu từ 90V", "Xem máy tại 3 cửa hàng Hà Nội"],
  },
];

/** Từ khoá máy cũ (ví dụ "on-ap-lioa-1-pha-cu") thì trả về đường dẫn bên lioacu.com, còn lại null */
export function usedLandingPath(keyword: string) {
  return /-cu$/.test(keyword) ? `/lp/${keyword}` : null;
}

/**
 * Quảng cáo máy cũ lỡ trỏ về web này: link đầy đủ sang lioacu.com, giữ nguyên gclid, utm_* của quảng cáo
 * để Google Ads vẫn ghi nhận chuyển đổi. Không phải trang máy cũ thì null.
 */
export function usedLandingUrl(pathname: string, params: URLSearchParams) {
  const keyword = pathname.match(/^\/lp\/([\w-]+)\/?$/)?.[1];
  const path = keyword && usedLandingPath(keyword);
  if (!path) return null;
  const url = new URL(usedSiteUrl("lp-redirect", path));
  params.forEach((value, key) => url.searchParams.set(key, value));
  return url.toString();
}

export function getLanding(keyword: string) {
  return landings.find((l) => l.keyword === keyword);
}

export function pickLandingItems(landing: Landing, items: ListingItem[], limit = 4) {
  const pool = items.filter((i) => i.phase === landing.phase && i.stock !== 0 && (!landing.usedOnly || i.condition !== "moi"));
  if (landing.showcaseKva) {
    const byPrice = [...pool].sort((a, b) => Number(!a.image) - Number(!b.image) || a.price - b.price);
    const picked = landing.showcaseKva.flatMap((kva) => byPrice.find((i) => i.kva === kva) ?? []);
    // Mức nào hết máy thì lấy máy rẻ nhất còn lại cho đủ chỗ
    const rest = byPrice.filter((i) => !picked.includes(i));
    return [...picked, ...rest].slice(0, limit);
  }
  const focus = landing.focusKva;
  const distance = (i: ListingItem) => (focus ? Math.abs((i.kva ?? 0) - focus) : 0);
  return pool.sort((a, b) => distance(a) - distance(b)).slice(0, limit);
}

/**
 * Thông tin doanh nghiệp dùng chung cho toàn site.
 *
 * Giá trị `null` là chỗ bản thiết kế còn để trống ([X] tháng, [MÃ SỐ THUẾ]…).
 * Giao diện tự ẩn hoặc dùng câu trung tính khi gặp `null`, nên cứ điền số thật
 * vào đây là web hiện ra, không phải sửa component.
 */

export interface Store {
  id: string;
  name: string;
  shortAddress: string;
  street: string;
  district: string;
  /** Link hồ sơ cửa hàng trên Google Maps; chưa có thì web tìm theo địa chỉ */
  mapUrl?: string;
}

export interface GoogleReviews {
  rating: number;
  count: number;
  /** Tỉ lệ % cho 5★, 4★, 3★, 1–2★ */
  breakdown: [number, number, number, number];
  url: string;
  quotes: { author: string; context: string; text: string }[];
}

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://lioahanoi.com").replace(/\/$/, "");

/**
 * Cùng một bộ code chạy hai tên miền. lioahanoi.com nói với khách Hà Nội, lioachinhhang.com nói với khách
 * cả nước: hai web giống hệt nhau thì Google chỉ giữ lại một.
 */
export const isHanoiSite = new URL(siteUrl).hostname === "lioahanoi.com";

export const site = {
  name: isHanoiSite ? "LIOA Hà Nội" : "LIOA Chính Hãng",
  /** Chữ đứng cạnh logo LiOA: logo đã có chữ LiOA nên không ghi lại */
  logoText: isHanoiSite ? "Hà Nội" : "Chính Hãng",
  legalName: "Công ty TNHH Thương mại và Sản xuất Nhật Linh",
  url: siteUrl,
  description: isHanoiSite
    ? "Cửa hàng ổn áp, biến áp LIOA tại Hà Nội: Hà Đông, 1031 Giải Phóng, KĐT Thanh Hà. Hàng mới 100%, xem máy chạy thử tại chỗ, giao và lắp tận nơi."
    : "Ổn áp, biến áp LIOA chính hãng, hàng mới 100% nguyên đai nguyên kiện. Giá chiết khấu, giao hàng toàn quốc, xem máy tại 3 cửa hàng Hà Nội.",

  hotline: { display: "0988 230 699", tel: "+84988230699" },
  hotline2: { display: "0943 330 240", tel: "+84943330240" },
  zaloUrl: "https://zalo.me/0988230699",

  /** Web máy cũ cùng cửa hàng: link mồi cho khách muốn mua rẻ hơn */
  usedSite: { name: "LIOA Cũ", url: "https://lioacu.com" },

  taxCode: "0106750669" as string | null,
  facebookUrl: "https://www.facebook.com/lioanhatlinh332" as string | null,

  /** Bảo hành bao nhiêu tháng */
  warrantyMonths: null as number | null,
  /** Đổi máy trong bao nhiêu ngày nếu lỗi kỹ thuật */
  exchangeDays: null as number | null,
  /** false thì web ghi "báo phí trước khi giao" */
  freeShipping: true as boolean,
  /** false: mọi chỗ hiện giá có ghi chú chưa gồm thuế VAT */
  priceIncludesVat: false as boolean,
  /** Giao máy 3 pha trong bao nhiêu ngày */
  threePhaseLeadDays: null as number | null,
  /** Tổng số máy đã giao, ví dụ "12.000+" */
  deliveredCount: null as string | null,

  /** Thời điểm kết thúc flash sale (ISO, có múi giờ). Ví dụ "2027-01-05T23:59:59+07:00" */
  flashSaleEndsAt: null as string | null,

  /** Chỉ điền số liệu thật lấy từ Google Maps */
  googleReviews: null as GoogleReviews | null,

  /** Logo khách hàng trên landing 3 pha (ảnh đặt trong /public) */
  customerLogos: [] as { name: string; src: string }[],

  /** Tài khoản nhận tiền, dùng để sinh mã VietQR. bankId xem tại vietqr.io */
  bank: null as { bankId: string; bankName: string; accountNo: string; accountName: string } | null,

  stores: [
    {
      id: "ha-dong",
      name: "Hà Đông",
      shortAddress: "Lô 566B Ngõ Đình 1, Xa La, Phúc La",
      street: "Lô 566B Ngõ Đình 1, TDP 10, khu Xa La, Phúc La",
      district: "Hà Đông",
    },
    {
      id: "giai-phong",
      name: "Hoàng Mai",
      shortAddress: "1031 Giải Phóng",
      street: "1031 Giải Phóng",
      district: "Hoàng Mai",
      mapUrl: "https://www.google.com/maps?cid=2730759167280628897",
    },
    {
      id: "thanh-ha",
      name: "Thanh Hà",
      shortAddress: "B1.1 LK05-03, KĐT Thanh Hà",
      street: "B1.1 LK05-03, KĐT Thanh Hà",
      district: "Hà Đông",
      mapUrl: "https://www.google.com/maps?cid=8131222100312760700",
    },
  ] satisfies Store[] as Store[],
};

export function storeAddress(store: Store) {
  return `${store.street}, ${store.district}, Hà Nội`;
}

export function storeDirectionsUrl(store: Store) {
  return store.mapUrl ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(storeAddress(store))}`;
}

export const warrantyText = site.warrantyMonths
  ? `Bảo hành ${site.warrantyMonths} tháng tại cửa hàng`
  : "Bảo hành chính hãng";

/**
 * Hạn bảo hành của hãng cho máy LIOA mới (lioa.com.vn/chinh-sach-bao-hanh, áp dụng từ 01/07/2024).
 * Hãng đổi chính sách thì sửa ở đây.
 */
export const manufacturerWarranty = {
  url: "https://lioa.com.vn/chinh-sach-bao-hanh",
  stabilizer: "Ổn áp LIOA được sửa chữa miễn phí 3 năm kể từ ngày mua hoặc 4 năm kể từ ngày sản xuất.",
  exchange:
    "Ổn áp 1 pha từ 10kVA trở xuống còn được đổi máy mới trong 6 tháng kể từ ngày mua hoặc 12 tháng kể từ ngày sản xuất nếu lỗi do hãng.",
};

export const shippingText = site.freeShipping ? "Miễn phí giao hàng" : "Giao hàng toàn quốc, báo phí trước khi giao";

export const vatText = site.priceIncludesVat ? "Giá đã bao gồm thuế VAT" : "Giá chưa bao gồm thuế VAT";

/**
 * Link sang web máy cũ (lioacu.com), có gắn UTM để bên đó đo được khách từ web này sang.
 * `path` là đường dẫn bên lioacu, ví dụ "/tim-kiem?q=10kVA".
 */
export function usedSiteUrl(placement: string, path = "/") {
  const url = new URL(path, site.usedSite.url);
  url.searchParams.set("utm_source", "lioachinhhang");
  url.searchParams.set("utm_medium", "referral");
  url.searchParams.set("utm_campaign", placement);
  return url.toString();
}

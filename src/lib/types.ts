import type { Look } from "./machine/types";

export type ConditionId = "moi" | "sieu-luot" | "loai-a" | "loai-b";
export type Phase = 1 | 3;

export interface ProductImage {
  src: string;
  alt: string;
}

export interface InspectionItem {
  label: string;
  note: string;
}

/** Một tình trạng máy của một model. Mỗi biến thể là một dòng tồn kho, có SKU riêng. */
export interface Variant {
  sku: string;
  condition: ConditionId;
  price: number;
  compareAtPrice: number | null;
  /** null = còn hàng nhưng chưa chốt số lượng */
  stock: number | null;
  clearance: boolean;
  storeStock: { storeId: string; qty: number }[];
  images: ProductImage[];
  inspection: InspectionItem[];
}

/** Video YouTube, hoặc file tải lên trang quản trị (lưu trong MEDIA_DIR, phát qua /media/…) */
export interface ProductVideo {
  youtubeId: string | null;
  /** File tải lên, ví dụ /media/video/test-tai-dri-10kva.mp4 */
  src: string | null;
  /** Ảnh bìa của file tải lên. YouTube tự có ảnh bìa. */
  poster: string | null;
  title: string;
  /** ISO 8601, ví dụ PT2M45S */
  duration: string | null;
  uploadDate: string;
}

/** Mô tả dài, chỉ giữ chữ: không có HTML nên hiển thị an toàn */
export type ContentBlock =
  | { type: "heading"; text: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; items: string[] };

export interface Product {
  slug: string;
  name: string;
  shortName: string;
  headline: string;
  model: string;
  /** LIOA, Standa, Ruler… */
  brand: string;
  series: string;
  categorySlug: string;
  phase: Phase | null;
  kva: number | null;
  inputMin: number | null;
  inputMax: number | null;
  output: string | null;
  winding: string | null;
  dimensions: string | null;
  weightKg: number | null;
  highlights: string[];
  suitableFor: string[];
  description: string;
  /** Bài giới thiệu chi tiết dưới phần thông số */
  body: ContentBlock[];
  videos: ProductVideo[];
  model3d: { glb: string; usdz: string | null } | null;
  /** Ảnh xoay 360°, theo thứ tự góc chụp */
  spinFrames: string[];
  interiorImages: ProductImage[];
  variants: Variant[];
  /** Hồ sơ ngoại hình 3D (cột products.look trong MySQL) */
  look?: Look | null;
  /** Ảnh tĩnh của mô hình 3D trong MEDIA_DIR (/media/…) */
  stillImage?: string | null;
  /** Lần sửa cuối (ISO), dùng cho <lastmod> của sitemap */
  updatedAt?: string;
}

/** Dạng phẳng cho lưới sản phẩm: một thẻ = một model + một tình trạng. */
export interface ListingItem {
  sku: string;
  href: string;
  name: string;
  shortName: string;
  model: string;
  brand: Product["brand"];
  series: string;
  categorySlug: string;
  phase: Phase | null;
  kva: number | null;
  inputMin: number | null;
  inputMax: number | null;
  highlights: string[];
  condition: ConditionId;
  price: number;
  compareAtPrice: number | null;
  stock: number | null;
  clearance: boolean;
  image: ProductImage | null;
}

export interface CartItemInput {
  sku: string;
  qty: number;
}

export interface PricedLine {
  sku: string;
  name: string;
  condition: ConditionId;
  href: string;
  image: ProductImage | null;
  qty: number;
  maxQty: number;
  unitPrice: number;
  lineTotal: number;
}

export interface PricedCart {
  lines: PricedLine[];
  /** SKU không còn bán hoặc hết hàng, đã bị loại khỏi giỏ */
  unavailable: string[];
  /** SKU bị giảm số lượng vì vượt tồn kho */
  adjusted: string[];
  subtotal: number;
  discount: number;
  coupon: string | null;
  /** Chưa gồm thuế VAT (site.priceIncludesVat) và phí giao nếu có */
  total: number;
}

export interface Order {
  code: string;
  createdAt: string;
  customer: { name: string; phone: string; address: string | null; province: string; note: string | null };
  fulfilment: { method: "delivery" | "pickup"; storeId: string | null };
  payment: "cod" | "bank";
  invoice: { companyName: string; taxCode: string } | null;
  lines: { sku: string; name: string; qty: number; unitPrice: number }[];
  subtotal: number;
  discount: number;
  coupon: string | null;
  total: number;
}

export type OrderStatus = "moi" | "da-xac-nhan" | "dang-giao" | "hoan-tat" | "da-huy";

/** Đơn đã lưu, kèm trạng thái xử lý (trang quản trị) */
export interface StoredOrder extends Order {
  status: OrderStatus;
}

export type QuoteStatus = "moi" | "da-goi" | "chot" | "bo";

export interface StoredQuote extends QuoteRequest {
  status: QuoteStatus;
}

export interface QuoteRequest {
  id: string;
  createdAt: string;
  kind: "bao-gia" | "goi-lai" | "thu-mua" | "sua-chua";
  phone: string;
  name: string | null;
  phase: string | null;
  capacity: string | null;
  province: string | null;
  productSku: string | null;
  note: string | null;
  /** Trang khách gửi form, ví dụ /lp/on-ap-lioa-3-pha-cu?gclid=… */
  source: string | null;
}

export interface Coupon {
  code: string;
  type: "percent" | "amount";
  value: number;
  minSubtotal: number;
  expiresAt: string | null;
}

/** Banner quảng cáo ở đầu trang chủ */
export interface Banner {
  id: number;
  title: string;
  imageDesktop: string;
  imageMobile: string | null;
  link: string | null;
  startsAt: string | null;
  endsAt: string | null;
  active: boolean;
  sortOrder: number;
}

export type InboxStatus = "moi" | "da-viet" | "bo";

/** Một tin trong nhóm Telegram: chữ hoặc một ảnh/video (album gửi mỗi ảnh thành một tin) */
export interface InboxItem {
  messageId: number;
  /** Album Telegram: các ảnh gửi cùng lúc có chung mã này */
  mediaGroupId: string | null;
  text: string | null;
  media: { kind: "image" | "video"; src: string } | null;
}

/** Một máy kỹ thuật viên đăng vào nhóm Telegram "viết bài", chờ viết thành bài sản phẩm */
export interface InboxPost {
  id: number;
  chatId: string;
  authorId: string;
  authorName: string;
  items: InboxItem[];
  status: InboxStatus;
  /** Sản phẩm đã viết từ tin này */
  productSlug: string | null;
  createdAt: string;
  updatedAt: string;
}

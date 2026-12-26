import type {
  Banner,
  ContentBlock,
  Coupon,
  InboxItem,
  InboxPost,
  InboxStatus,
  Order,
  OrderStatus,
  Product,
  ProductImage,
  ProductVideo,
  QuoteRequest,
  QuoteStatus,
  StoredOrder,
  StoredQuote,
} from "@/lib/types";
import type { Look } from "@/lib/machine/types";

export interface CatalogRepository {
  /** Chỉ sản phẩm đang hiện trên web */
  listProducts(): Promise<Product[]>;
  getProduct(slug: string): Promise<Product | null>;
}

export interface OrderRepository {
  /** Lưu đơn và trừ tồn kho cùng lúc. Không đủ hàng thì ném StockConflictError, không lưu gì. */
  create(order: Order): Promise<void>;
}

export interface QuoteRepository {
  create(quote: QuoteRequest): Promise<void>;
}

export interface BannerRepository {
  /** Banner đang bật và trong thời gian chạy, theo thứ tự */
  listLive(now?: Date): Promise<Banner[]>;
}

export interface CouponRepository {
  findByCode(code: string): Promise<Coupon | null>;
}

export interface AdminProduct {
  product: Product;
  published: boolean;
}

export interface VariantUpdate {
  price: number;
  compareAtPrice: number | null;
  /** Bỏ trống = giữ nguyên. `from` là số lúc mở trang: kho đã khác đi thì báo lỗi thay vì ghi đè. */
  stock?: { from: number | null; to: number | null };
  /** Bỏ trống = giữ nguyên ảnh đang có */
  images?: ProductImage[];
}

/** Phần nội dung sửa được ở trang quản trị: chữ, ảnh 360°, 3D, video */
export interface ProductContentUpdate {
  name: string;
  shortName: string;
  headline: string;
  description: string;
  body: ContentBlock[];
  highlights: string[];
  suitableFor: string[];
  model3d: Product["model3d"];
  spinFrames: string[];
  interiorImages: ProductImage[];
  videos: ProductVideo[];
}

export interface ProductMediaUpdate {
  headline?: string;
  description?: string;
  body?: ContentBlock[];
  look?: Look | null;
  stillImage?: string | null;
  /** Thay video giới thiệu cũ (nếu có), đặt sau các video quay máy thật */
  introVideo?: ProductVideo;
  /** Thay toàn bộ ảnh của từng loại máy, theo SKU */
  variantImages?: Record<string, ProductImage[]>;
  /** Giá bán mới của từng loại máy, theo SKU. Giá gạch không còn cao hơn giá mới thì bỏ */
  variantPrices?: Record<string, number>;
}

export type MediaKind = "image" | "model" | "video";

export interface MediaRecord {
  id: number;
  kind: MediaKind;
  /** Tương đối trong MEDIA_DIR; URL công khai là /media/<path> */
  path: string;
  mime: string;
  sizeBytes: number;
  originalName: string;
  createdAt: string;
}

/** Dùng cho trang quản trị */
export interface AdminRepository {
  /** false khi đang lưu tạm vào file: chỉ xem được, không sửa được */
  readonly writable: boolean;
  listOrders(limit?: number): Promise<StoredOrder[]>;
  /** Huỷ đơn thì trả lại tồn kho. Đơn đã huỷ không mở lại được. */
  setOrderStatus(code: string, status: OrderStatus): Promise<void>;
  listQuotes(limit?: number): Promise<StoredQuote[]>;
  setQuoteStatus(id: string, status: QuoteStatus): Promise<void>;
  /** Kể cả sản phẩm đang ẩn */
  listAllProducts(): Promise<AdminProduct[]>;
  getProductForEdit(slug: string): Promise<AdminProduct | null>;
  updateVariant(sku: string, update: VariantUpdate): Promise<void>;
  updateProductContent(slug: string, update: ProductContentUpdate): Promise<void>;
  setProductPublished(slug: string, published: boolean): Promise<void>;
  addMedia(media: Omit<MediaRecord, "id">): Promise<MediaRecord>;
  listMedia(kind?: MediaKind, limit?: number): Promise<MediaRecord[]>;
  listBanners(): Promise<Banner[]>;
  /** id null = thêm mới */
  saveBanner(banner: Omit<Banner, "id"> & { id: number | null }): Promise<void>;
  deleteBanner(id: number): Promise<void>;
  /** Thêm sản phẩm mới (thường là ẩn để duyệt trước). Trùng slug hoặc SKU thì báo lỗi. */
  createProduct(product: Product, published: boolean): Promise<void>;
  /** Lưu 3D và video giới thiệu dựng bằng `npm run media -- --api`. Trường nào bỏ trống thì giữ nguyên. */
  updateProductMedia(slug: string, update: ProductMediaUpdate): Promise<void>;
}

/** Hộp thư nhóm Telegram "viết bài" */
export interface InboxRepository {
  /** Tin mới nhất trước */
  list(status?: InboxStatus, limit?: number): Promise<InboxPost[]>;
  get(id: number): Promise<InboxPost | null>;
  /** Tin có ảnh thuộc album này (album gửi trong vài giây nên chỉ tìm trong ngày) */
  findByMediaGroup(chatId: string, mediaGroupId: string): Promise<InboxPost | null>;
  findByMessage(chatId: string, messageId: number): Promise<InboxPost | null>;
  /** Tin chưa viết bài gần nhất của một người, cập nhật sau mốc `since` */
  findRecentByAuthor(chatId: string, authorId: string, since: string): Promise<InboxPost | null>;
  create(post: Omit<InboxPost, "id">): Promise<InboxPost>;
  saveItems(id: number, items: InboxItem[], updatedAt: string): Promise<void>;
  setStatus(id: number, status: InboxStatus, productSlug?: string | null): Promise<void>;
}

export interface Repositories {
  catalog: CatalogRepository;
  orders: OrderRepository;
  quotes: QuoteRepository;
  coupons: CouponRepository;
  banners: BannerRepository;
  admin: AdminRepository;
  inbox: InboxRepository;
}

/** Có máy trong giỏ vừa hết hàng hoặc không đủ số lượng lúc lưu đơn */
export class StockConflictError extends Error {
  constructor(readonly sku: string) {
    super(`Không đủ tồn kho cho ${sku}`);
    this.name = "StockConflictError";
  }
}

export class ReadOnlyStoreError extends Error {
  constructor() {
    super("Chưa nối MySQL nên chưa sửa được dữ liệu. Điền DATABASE_URL rồi khởi động lại web.");
    this.name = "ReadOnlyStoreError";
  }
}

import "server-only";
import { appendFile, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { InboxPost, Product, StoredOrder, StoredQuote } from "@/lib/types";
import { ReadOnlyStoreError, type InboxRepository, type Repositories } from "./types";

/**
 * Bản tạm dùng khi chưa có MySQL (chạy thử trên máy, lúc build): không có sản phẩm, đơn hàng và yêu cầu
 * báo giá ghi nối vào .data/*.jsonl. Chỉ chạy được trên máy chủ có ổ đĩa ghi được;
 * trên Vercel/serverless, lệnh ghi sẽ báo lỗi thay vì âm thầm làm mất đơn.
 * Trang quản trị chỉ xem được, không sửa được.
 */
const DATA_DIR = path.join(process.cwd(), ".data");

async function appendRecord(file: string, record: unknown) {
  await mkdir(DATA_DIR, { recursive: true, mode: 0o700 });
  await appendFile(path.join(DATA_DIR, file), `${JSON.stringify(record)}\n`, { mode: 0o600 });
}

async function readRecords<T>(file: string, limit: number): Promise<T[]> {
  let text: string;
  try {
    text = await readFile(path.join(DATA_DIR, file), "utf8");
  } catch {
    return [];
  }
  return text
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as T)
    .reverse()
    .slice(0, limit);
}

/** Hộp thư Telegram khi chưa có MySQL: cả danh sách nằm trong một file JSON (đủ cho chạy thử trên máy) */
const INBOX_FILE = path.join(DATA_DIR, "telegram-posts.json");

async function readInbox(): Promise<InboxPost[]> {
  try {
    return JSON.parse(await readFile(INBOX_FILE, "utf8")) as InboxPost[];
  } catch {
    return [];
  }
}

async function updateInbox<T>(change: (posts: InboxPost[]) => T) {
  const posts = await readInbox();
  const result = change(posts);
  await mkdir(DATA_DIR, { recursive: true, mode: 0o700 });
  await writeFile(`${INBOX_FILE}.tmp`, JSON.stringify(posts), { mode: 0o600 });
  await rename(`${INBOX_FILE}.tmp`, INBOX_FILE);
  return result;
}

const newestFirst = (a: InboxPost, b: InboxPost) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id;

const localInbox: InboxRepository = {
  list: async (status, limit = 200) =>
    (await readInbox())
      .filter((p) => !status || p.status === status)
      .sort(newestFirst)
      .slice(0, limit),
  get: async (id) => (await readInbox()).find((p) => p.id === id) ?? null,
  findByMediaGroup: async (chatId, group) =>
    (await readInbox())
      .sort(newestFirst)
      .find((p) => p.chatId === chatId && p.items.some((i) => i.mediaGroupId === group)) ?? null,
  findByMessage: async (chatId, messageId) =>
    (await readInbox())
      .sort(newestFirst)
      .find((p) => p.chatId === chatId && p.items.some((i) => i.messageId === messageId)) ?? null,
  findRecentByAuthor: async (chatId, authorId, since) =>
    (await readInbox())
      .filter((p) => p.chatId === chatId && p.authorId === authorId && p.status === "moi" && p.updatedAt >= since)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || b.id - a.id)[0] ?? null,
  create: (post) =>
    updateInbox((posts) => {
      const created = { ...post, id: Math.max(0, ...posts.map((p) => p.id)) + 1 };
      posts.push(created);
      return created;
    }),
  saveItems: (id, items, updatedAt) =>
    updateInbox((posts) => {
      const post = posts.find((p) => p.id === id);
      if (post) Object.assign(post, { items, updatedAt });
    }),
  setStatus: (id, status, productSlug) =>
    updateInbox((posts) => {
      const post = posts.find((p) => p.id === id);
      if (!post) throw new Error(`Không có tin ${id}`);
      post.status = status;
      if (productSlug !== undefined) post.productSlug = productSlug;
    }),
};

/** `npm run dev` không có MySQL: đọc máy từ .data/products.json nếu có, để xem thử web với dữ liệu thật */
async function previewProducts(): Promise<Product[]> {
  if (process.env.NODE_ENV !== "development") return [];
  try {
    const products = JSON.parse(await readFile(path.join(DATA_DIR, "products.json"), "utf8")) as (Product & { published?: boolean })[];
    return products.filter((p) => p.published !== false);
  } catch {
    return [];
  }
}

const readOnly = async () => {
  throw new ReadOnlyStoreError();
};

export const localRepositories: Repositories = {
  catalog: {
    listProducts: previewProducts,
    getProduct: async (slug) => (await previewProducts()).find((p) => p.slug === slug) ?? null,
  },
  orders: { create: (order) => appendRecord("orders.jsonl", order) },
  quotes: { create: (quote) => appendRecord("quotes.jsonl", quote) },
  coupons: { findByCode: async () => null },
  banners: { listLive: async () => [] },
  admin: {
    writable: false,
    listOrders: async (limit = 200) =>
      (await readRecords<StoredOrder>("orders.jsonl", limit)).map((o) => ({ ...o, status: "moi" as const })),
    listQuotes: async (limit = 200) =>
      (await readRecords<StoredQuote>("quotes.jsonl", limit)).map((q) => ({ ...q, status: "moi" as const })),
    listAllProducts: async () => [],
    getProductForEdit: async () => null,
    listMedia: async () => [],
    listBanners: async () => [],
    saveBanner: readOnly,
    deleteBanner: readOnly,
    setOrderStatus: readOnly,
    setQuoteStatus: readOnly,
    updateVariant: readOnly,
    updateProductContent: readOnly,
    setProductPublished: readOnly,
    addMedia: readOnly,
    createProduct: readOnly,
    updateProductMedia: readOnly,
  },
  inbox: localInbox,
};

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { linesToImages, linesToList, textToBlocks } from "@/lib/content-text";
import type { InboxStatus, OrderStatus, ProductVideo, QuoteStatus } from "@/lib/types";
import { assertAdmin, login, logout } from "@/server/admin-auth";
import { db } from "@/server/repositories";
import { connectWebhook } from "@/server/telegram";

export type ActionState = { ok: boolean; message: string } | null;

const ORDER_STATUSES = ["moi", "da-xac-nhan", "dang-giao", "hoan-tat", "da-huy"] as const satisfies OrderStatus[];
const QUOTE_STATUSES = ["moi", "da-goi", "chot", "bo"] as const satisfies QuoteStatus[];

/** Chạy một thao tác quản trị, gom lỗi thành thông báo cho form */
async function run(work: () => Promise<string>): Promise<ActionState> {
  try {
    await assertAdmin();
    return { ok: true, message: await work() };
  } catch (error) {
    if (error instanceof z.ZodError) return { ok: false, message: error.issues[0]?.message ?? "Dữ liệu chưa đúng" };
    return { ok: false, message: error instanceof Error ? error.message : "Có lỗi, thử lại sau" };
  }
}

/** Đổi sản phẩm, giá hay banner thì làm mới các trang khách đang xem (đang cache 10 phút) */
const refreshShop = () => revalidatePath("/", "layout");

const str = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const optional = (form: FormData, key: string) => str(form, key) || null;
const money = z.coerce.number().int("Giá phải là số nguyên").min(0, "Giá không được âm");

/** Giá bán bắt buộc: để trống hay gõ 0 thì báo lỗi, không lưu thành máy 0 đồng */
function requiredPrice(value: string) {
  const price = optionalMoney(value);
  if (!price) throw new Error("Nhập giá bán lớn hơn 0. Muốn ngừng bán thì ẩn máy hoặc để tồn kho 0.");
  return price;
}

function parseStock(value: string) {
  return value === "" ? null : z.coerce.number().int().min(0, "Tồn kho không được âm").parse(value);
}

function optionalMoney(value: string) {
  if (!value) return null;
  return money.parse(value.replace(/[.\s,₫]/g, ""));
}

// ---------- đăng nhập ----------

export async function loginAction(_: ActionState, form: FormData): Promise<ActionState> {
  const error = await login(str(form, "password"));
  if (error) return { ok: false, message: error };
  redirect("/quan-tri");
}

export async function logoutAction() {
  await logout();
  redirect("/quan-tri/dang-nhap");
}

// ---------- đơn hàng, báo giá ----------

export async function setOrderStatusAction(_: ActionState, form: FormData) {
  return run(async () => {
    const status = z.enum(ORDER_STATUSES).parse(str(form, "status"));
    await db.admin.setOrderStatus(str(form, "code"), status);
    revalidatePath("/quan-tri");
    if (status === "da-huy") refreshShop();
    return "Đã lưu";
  });
}

export async function setQuoteStatusAction(_: ActionState, form: FormData) {
  return run(async () => {
    await db.admin.setQuoteStatus(str(form, "id"), z.enum(QUOTE_STATUSES).parse(str(form, "status")));
    revalidatePath("/quan-tri/bao-gia");
    return "Đã lưu";
  });
}

// ---------- sản phẩm ----------

export async function updateVariantAction(_: ActionState, form: FormData) {
  return run(async () => {
    const sku = str(form, "sku");
    const stock = parseStock(str(form, "stock"));
    const stockBefore = parseStock(str(form, "stockBefore"));
    const images = linesToImages(str(form, "images"), str(form, "alt"));
    const imagesBefore = linesToImages(str(form, "imagesBefore"), str(form, "alt"));
    await db.admin.updateVariant(sku, {
      price: requiredPrice(str(form, "price")),
      compareAtPrice: optionalMoney(str(form, "compareAtPrice")),
      // Không sửa ô tồn kho thì không ghi: khách có thể vừa đặt máy trong lúc trang này đang mở
      stock: stock === stockBefore ? undefined : { from: stockBefore, to: stock },
      // Không sửa ô ảnh (hoặc form không có ô ảnh) thì không ghi: ảnh có thể vừa được đổi ở chỗ khác
      images: JSON.stringify(images) === JSON.stringify(imagesBefore) ? undefined : images,
    });
    refreshShop();
    return `Đã lưu ${sku}`;
  });
}

export async function setPublishedAction(_: ActionState, form: FormData) {
  return run(async () => {
    const published = str(form, "published") === "1";
    await db.admin.setProductPublished(str(form, "slug"), published);
    refreshShop();
    return published ? "Đã hiện trên web" : "Đã ẩn khỏi web";
  });
}

const videoSchema = z.object({
  youtubeId: z.string().regex(/^[\w-]{11}$/, "Mã YouTube gồm 11 ký tự").nullable(),
  src: z.string().max(500).nullable(),
  poster: z.string().max(500).nullable(),
  title: z.string().trim().min(1, "Video cần tiêu đề").max(160),
  duration: z.string().regex(/^PT(\d+H)?(\d+M)?(\d+S)?$/, "Thời lượng dạng PT2M45S").nullable(),
  uploadDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày đăng dạng 2026-12-31"),
});

export async function updateContentAction(_: ActionState, form: FormData) {
  return run(async () => {
    const slug = str(form, "slug");
    const name = z.string().min(3, "Tên quá ngắn").max(200).parse(str(form, "name"));
    const videos = z
      .array(videoSchema)
      .parse(JSON.parse(str(form, "videos") || "[]"))
      .filter((v) => v.youtubeId || v.src) as ProductVideo[];
    const glb = optional(form, "modelGlb");
    await db.admin.updateProductContent(slug, {
      name,
      shortName: z.string().min(1).max(120).parse(str(form, "shortName") || name),
      headline: z.string().max(255, "Tiêu đề tối đa 255 ký tự").parse(str(form, "headline") || name),
      description: str(form, "description"),
      body: textToBlocks(str(form, "body")),
      highlights: linesToList(str(form, "highlights")),
      suitableFor: linesToList(str(form, "suitableFor")),
      model3d: glb ? { glb, usdz: optional(form, "modelUsdz") } : null,
      spinFrames: linesToList(str(form, "spinFrames")),
      interiorImages: linesToImages(str(form, "interiorImages"), `${name} – bên trong`),
      videos,
    });
    refreshShop();
    return "Đã lưu nội dung";
  });
}

// ---------- banner ----------

/** Ô datetime-local không có múi giờ: hiểu là giờ Việt Nam */
function vnDateTime(value: string) {
  return value ? new Date(`${value}:00+07:00`).toISOString() : null;
}

export async function saveBannerAction(_: ActionState, form: FormData) {
  return run(async () => {
    const id = str(form, "id");
    const banner = {
      id: id ? Number(id) : null,
      title: z.string().min(2, "Nhập mô tả banner").max(160).parse(str(form, "title")),
      imageDesktop: z.string().min(1, "Chọn ảnh banner").max(500).parse(str(form, "imageDesktop")),
      imageMobile: optional(form, "imageMobile"),
      link: optional(form, "link"),
      startsAt: vnDateTime(str(form, "startsAt")),
      endsAt: vnDateTime(str(form, "endsAt")),
      active: form.get("active") === "on",
      sortOrder: Number(str(form, "sortOrder") || 0),
    };
    if (banner.startsAt && banner.endsAt && banner.endsAt <= banner.startsAt) {
      throw new Error("Ngày kết thúc phải sau ngày bắt đầu");
    }
    await db.admin.saveBanner(banner);
    revalidatePath("/quan-tri/banner");
    refreshShop();
    return banner.id ? "Đã lưu banner" : "Đã thêm banner";
  });
}

export async function deleteBannerAction(_: ActionState, form: FormData) {
  return run(async () => {
    await db.admin.deleteBanner(Number(str(form, "id")));
    revalidatePath("/quan-tri/banner");
    refreshShop();
    return "Đã xoá banner";
  });
}


// ---------- nhóm Telegram "viết bài" ----------

const INBOX_STATUSES = ["moi", "da-viet", "bo"] as const satisfies InboxStatus[];

export async function connectTelegramAction() {
  return run(async () => {
    await connectWebhook();
    revalidatePath("/quan-tri/telegram");
    return "Đã nối bot với web. Đăng thử một tin trong nhóm viết bài.";
  });
}

export async function setInboxStatusAction(_: ActionState, form: FormData) {
  return run(async () => {
    const status = z.enum(INBOX_STATUSES).parse(str(form, "status"));
    await db.inbox.setStatus(Number(str(form, "id")), status);
    revalidatePath("/quan-tri/telegram");
    return "Đã lưu";
  });
}

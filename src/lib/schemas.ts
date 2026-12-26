import { z } from "zod";
import { site } from "@/content/site";
import { normalizePhone } from "./phone";

const text = (max: number) => z.string().trim().max(max, "Nội dung quá dài");
const optionalText = (max: number) =>
  text(max)
    .nullish()
    .transform((v) => v || null);

const phone = z.string().transform((value, ctx) => {
  const normalized = normalizePhone(value);
  if (!normalized) {
    ctx.addIssue({ code: "custom", message: "Số điện thoại chưa đúng, ví dụ 0988 230 699" });
    return z.NEVER;
  }
  return normalized;
});

const cartItems = z
  .array(z.object({ sku: z.string().min(1).max(64), qty: z.number().int().min(1).max(99) }))
  .max(50);

export const cartSchema = z.object({ items: cartItems, coupon: optionalText(32) });

/** Khách vừa bấm "Thêm vào giỏ": máy vừa thêm, cả giỏ sau khi thêm và trang đang xem */
export const cartAddedSchema = z.object({
  sku: z.string().min(1).max(64),
  items: cartItems.min(1),
  source: optionalText(500),
});

export const orderSchema = z
  .object({
    items: cartItems.min(1, "Giỏ hàng đang trống"),
    coupon: optionalText(32),
    /** Tổng tiền khách đang thấy trên màn hình, để phát hiện giá vừa đổi */
    expectedTotal: z.number().int().nonnegative(),
    name: text(100).min(2, "Vui lòng nhập họ tên"),
    phone,
    address: optionalText(300),
    province: text(60).min(1, "Vui lòng chọn tỉnh/thành"),
    note: optionalText(500),
    method: z.enum(["delivery", "pickup"]),
    storeId: z
      .enum(site.stores.map((s) => s.id) as [string, ...string[]])
      .nullish()
      .transform((v) => v ?? null),
    payment: z.enum(["cod", "bank"]),
    invoice: z
      .object({
        companyName: text(200).min(2, "Vui lòng nhập tên công ty"),
        taxCode: z
          .string()
          .trim()
          .regex(/^\d{10}(-\d{3})?$|^\d{12}$/, "Mã số thuế gồm 10 hoặc 12 số"),
      })
      .nullish()
      .transform((v) => v ?? null),
  })
  // `when` để báo các lỗi này cùng lúc với lỗi ở ô khác, không đợi khách sửa xong mới hiện
  .refine((order) => order.method !== "delivery" || !!order.address, {
    path: ["address"],
    message: "Vui lòng nhập địa chỉ lắp đặt",
    when: () => true,
  })
  .refine((order) => order.method !== "pickup" || !!order.storeId, {
    path: ["storeId"],
    message: "Vui lòng chọn cửa hàng",
    when: () => true,
  });

export const quoteSchema = z.object({
  kind: z.enum(["bao-gia", "goi-lai", "thu-mua", "sua-chua"]),
  phone,
  name: optionalText(100),
  phase: optionalText(20),
  capacity: optionalText(60),
  province: optionalText(60),
  productSku: optionalText(64),
  note: optionalText(1000),
  source: optionalText(500),
  /** Ô bẫy bot, người thật không nhìn thấy */
  contact_ref: optionalText(200),
});

/** Khung chat tư vấn: vài tin gần nhất, tin cuối là câu khách vừa hỏi */
export const chatSchema = z.object({
  messages: z
    .array(
      z.discriminatedUnion("role", [
        z.object({ role: z.literal("user"), text: text(500).min(1) }),
        z.object({ role: z.literal("assistant"), text: text(3000) }),
      ]),
    )
    .min(1)
    .max(12)
    .refine((list) => list.at(-1)?.role === "user", "Tin cuối phải là câu hỏi của khách"),
  /** Khách đang xem trang máy nào */
  productSlug: z.string().max(250).nullish().transform((v) => v || null),
  /** Trang khách đang mở, ghi kèm khi khách để lại số */
  source: optionalText(500),
});

// ---------- Claude thêm sản phẩm từ tin nhóm Telegram "viết bài" ----------

/** Ảnh trên web: file tải lên (/media/…) hoặc link https */
const imageSrc = z
  .string()
  .trim()
  .regex(/^(\/media\/|https:\/\/)/, "Ảnh phải là /media/… hoặc https://");
const image = z.object({ src: imageSrc, alt: text(200).min(1) });
const nullableText = (max: number) => text(max).nullish().transform((v) => v || null);
const nullableNumber = z.number().positive().nullish().transform((v) => v ?? null);

const contentBlock = z.discriminatedUnion("type", [
  z.object({ type: z.literal("heading"), text: text(200).min(1) }),
  z.object({ type: z.literal("paragraph"), text: text(3000).min(1) }),
  z.object({ type: z.literal("list"), items: z.array(text(500).min(1)).min(1).max(30) }),
]);

export const newProductSchema = z.object({
  /** Tin Telegram viết ra bài này: đánh dấu "đã viết" và dùng làm mã SKU */
  telegramPostId: z.number().int().positive().nullish(),
  /** Bỏ trống thì lấy theo headline */
  slug: z
    .string()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "slug chỉ gồm chữ thường không dấu, số và dấu -")
    .max(160)
    .nullish(),
  published: z.boolean().default(false),
  name: text(200).min(3),
  shortName: text(120).min(3),
  headline: text(255).min(10),
  model: text(64).min(1),
  brand: text(32).default("LIOA"),
  series: text(32).min(1),
  categorySlug: z.enum(
    ["on-ap-lioa-1-pha", "on-ap-3-pha-kho", "on-ap-3-pha-ngam-dau", "bien-ap-ha-ap-3-pha", "o-cam-day-cap"],
    { message: "categorySlug chưa đúng" },
  ),
  phase: z.union([z.literal(1), z.literal(3)]).nullish().transform((v) => v ?? null),
  kva: nullableNumber,
  inputMin: z.number().int().positive().nullish().transform((v) => v ?? null),
  inputMax: z.number().int().positive().nullish().transform((v) => v ?? null),
  output: nullableText(255),
  winding: nullableText(120),
  dimensions: nullableText(120),
  weightKg: nullableNumber,
  highlights: z.array(text(60).min(1)).max(6).default([]),
  suitableFor: z.array(text(120).min(1)).max(10).default([]),
  description: text(1000).min(50, "description cần ít nhất 50 ký tự"),
  body: z.array(contentBlock).min(1).max(60),
  interiorImages: z.array(image).max(30).default([]),
  videos: z
    .array(
      z.object({
        src: z.string().regex(/^\/media\/video\//, "Video phải là file /media/video/…"),
        poster: imageSrc.nullish().transform((v) => v ?? null),
        title: text(160).min(1),
      }),
    )
    .max(5)
    .default([]),
  variants: z
    .array(
      z.object({
        /** Bỏ trống thì web tự đặt (TG<số tin> hoặc mã ngẫu nhiên). Dùng khi chuyển máy từ web cũ: SP<id cũ> */
        sku: z
          .string()
          .trim()
          .regex(/^[A-Z0-9][A-Z0-9-]{1,63}$/, "SKU chỉ gồm chữ in hoa, số và dấu -")
          .nullish(),
        condition: z.enum(["moi", "sieu-luot", "loai-a", "loai-b"]),
        price: z.number().int().positive("Giá phải lớn hơn 0"),
        compareAtPrice: z.number().int().positive().nullish().transform((v) => v ?? null),
        stock: z.number().int().min(0).nullish().transform((v) => v ?? null),
        clearance: z.boolean().default(false),
        images: z.array(image).min(1, "Cần ít nhất 1 ảnh").max(30),
        inspection: z.array(z.object({ label: text(80).min(1), note: text(300) })).max(20).default([]),
      }),
    )
    .min(1)
    .max(4)
    .refine((vs) => new Set(vs.map((v) => v.condition)).size === vs.length, "Mỗi tình trạng máy chỉ một biến thể"),
});

// ---------- 3D và video giới thiệu của máy thêm từ Telegram (lưu MySQL, không vào git) ----------

const name = z.string().trim().min(1).max(40);
const triple = z.array(z.number().positive().max(5000)).length(3);

/** Hồ sơ ngoại hình 3D (cột products.look), các trường giải thích ở src/lib/machine/types.ts */
export const lookSchema = z
  .object({
    shape: z.enum(["half", "wide", "tower", "triple", "fans"]),
    body: name,
    panel: name.optional(),
    frame: name.optional(),
    lid: name.optional(),
    brand: name.optional(),
    model: name.optional(),
    sub: name.optional(),
    cap: name.optional(),
    ink: name.optional(),
    meters: name.optional(),
    trim: name.optional(),
    breaker: name.optional(),
    side: name.optional(),
    top: z.number().int().min(0).max(4).optional(),
    vents: name.optional(),
    lamp: name.optional(),
    wheels: name.optional(),
    sockets: name.optional(),
    badge: z.boolean().optional(),
    eyes: z.boolean().optional(),
    size: triple.optional(),
    ratio: triple.optional(),
    order: z.literal("wdh").optional(),
    skip: z.enum(["w", "all"]).optional(),
    note: z.string().trim().max(300).optional(),
  })
  .strict();

export const productMediaSchema = z
  .object({
    headline: text(255).min(10).optional(),
    description: text(3000).optional(),
    body: z.array(contentBlock).max(200).optional(),
    look: lookSchema.nullable().optional(),
    stillImage: z
      .string()
      .regex(/^\/media\/image\/[\w/.-]+\.webp$/, "Ảnh 3D phải là /media/image/….webp")
      .nullable()
      .optional(),
    introVideo: z
      .object({
        src: z.string().regex(/^\/media\/video\/[\w/.-]+\.mp4$/, "Video phải là /media/video/….mp4"),
        poster: z.string().regex(/^\/media\/image\/[\w/.-]+\.webp$/, "Ảnh bìa phải là /media/image/….webp"),
        seconds: z.number().int().positive().max(600),
      })
      .optional(),
    variantImages: z
      .record(
        z.string().trim().min(1).max(64),
        z
          .array(
            z.object({
              src: z.string().regex(/^\/media\/image\/[\w/.-]+\.webp$/, "Ảnh phải là /media/image/….webp"),
              alt: text(200).min(1),
            }),
          )
          .min(1)
          .max(30),
      )
      .optional(),
    variantPrices: z
      .record(z.string().trim().min(1).max(64), z.number().int("Giá phải là số nguyên").positive("Giá phải lớn hơn 0"))
      .refine((prices) => Object.keys(prices).length > 0, "Chưa có giá nào")
      .optional(),
  })
  .refine(
    (v) => Object.values(v).some((field) => field !== undefined),
    "Không có gì để lưu",
  );

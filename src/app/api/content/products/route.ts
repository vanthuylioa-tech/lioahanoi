import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { site } from "@/content/site";
import { newProductSchema } from "@/lib/schemas";
import { slugify } from "@/lib/slug";
import type { Product } from "@/lib/types";
import { checkContentKey } from "@/server/content-api";
import { fail, ok, parseBody } from "@/server/http";
import { db } from "@/server/repositories";

/**
 * POST /api/content/products — Claude thêm một sản phẩm viết từ tin nhóm Telegram.
 * Mặc định để ẩn: người quản lý xem lại ở /quan-tri/san-pham rồi bật hiện.
 */
export async function POST(request: Request) {
  const denied = checkContentKey(request);
  if (denied) return denied;
  if (!db.admin.writable) return fail(503, "Web chưa nối MySQL nên chưa thêm được sản phẩm");
  const { data, response } = await parseBody(request, newProductSchema);
  if (response) return response;

  const post = data.telegramPostId ? await db.inbox.get(data.telegramPostId) : null;
  if (data.telegramPostId && !post) return fail(404, `Không có tin Telegram ${data.telegramPostId}`);
  if (post?.productSlug) return fail(409, `Tin ${post.id} đã viết thành /san-pham/${post.productSlug}`);

  const slug = data.slug ?? slugify(data.headline, 120);
  if (await db.admin.getProductForEdit(slug)) return fail(409, `Đã có sản phẩm slug ${slug}`);
  // TG12, TG12-2… theo tin Telegram; không có tin thì mã ngẫu nhiên
  const base = post ? `TG${post.id}` : `NL${randomBytes(3).toString("hex").toUpperCase()}`;
  const today = new Date().toISOString().slice(0, 10);

  const product: Product = {
    slug,
    name: data.name,
    shortName: data.shortName,
    headline: data.headline,
    model: data.model,
    brand: data.brand,
    series: data.series,
    categorySlug: data.categorySlug,
    phase: data.phase,
    kva: data.kva,
    inputMin: data.inputMin,
    inputMax: data.inputMax,
    output: data.output,
    winding: data.winding,
    dimensions: data.dimensions,
    weightKg: data.weightKg,
    highlights: data.highlights,
    suitableFor: data.suitableFor,
    description: data.description,
    body: data.body,
    videos: data.videos.map((v) => ({ ...v, youtubeId: null, duration: null, uploadDate: today })),
    model3d: null,
    spinFrames: [],
    interiorImages: data.interiorImages,
    variants: data.variants.map((v, i) => ({
      ...v,
      sku: v.sku ?? (i === 0 ? base : `${base}-${i + 1}`),
      storeStock: [],
    })),
  };

  try {
    await db.admin.createProduct(product, data.published);
  } catch (error) {
    return fail(409, error instanceof Error ? error.message : "Chưa thêm được sản phẩm");
  }
  if (post) await db.inbox.setStatus(post.id, "da-viet", slug);
  if (data.published) revalidatePath("/", "layout");
  return ok(
    {
      slug,
      skus: product.variants.map((v) => v.sku),
      published: data.published,
      adminUrl: `${site.url}/quan-tri/san-pham/${slug}`,
      url: `${site.url}/san-pham/${slug}`,
    },
    201,
  );
}

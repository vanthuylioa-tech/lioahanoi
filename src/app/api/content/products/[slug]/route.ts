import { revalidatePath } from "next/cache";
import { productMediaSchema } from "@/lib/schemas";
import { INTRO_VIDEO_TITLE } from "@/lib/product-media";
import { checkContentKey } from "@/server/content-api";
import { fail, ok, parseBody } from "@/server/http";
import { db } from "@/server/repositories";

type Params = { params: Promise<{ slug: string }> };

/** GET /api/content/products/<slug> — cả sản phẩm đang ẩn, cho `npm run media -- --api <slug>` dựng 3D và video */
export async function GET(request: Request, { params }: Params) {
  const denied = checkContentKey(request);
  if (denied) return denied;
  const found = await db.admin.getProductForEdit((await params).slug);
  return found ? ok({ ...found.product, published: found.published }) : fail(404, "Không có sản phẩm này");
}

/**
 * PATCH /api/content/products/<slug> — lưu vào MySQL hồ sơ 3D (look), ảnh 3D (stillImage),
 * video giới thiệu (introVideo), ảnh và giá từng loại máy theo SKU (variantImages, variantPrices), phần chữ (headline, description, body).
 * File đã tải lên trước qua PUT /api/content/media.
 */
export async function PATCH(request: Request, { params }: Params) {
  const denied = checkContentKey(request);
  if (denied) return denied;
  if (!db.admin.writable) return fail(503, "Web chưa nối MySQL");
  const slug = (await params).slug;
  const found = await db.admin.getProductForEdit(slug);
  if (!found) return fail(404, "Không có sản phẩm này");

  const { data, response } = await parseBody(request, productMediaSchema);
  if (!data) return response;
  const { introVideo, ...rest } = data;
  await db.admin.updateProductMedia(slug, {
    ...rest,
    introVideo: introVideo && {
      youtubeId: null,
      src: introVideo.src,
      poster: introVideo.poster,
      title: INTRO_VIDEO_TITLE,
      duration: `PT${introVideo.seconds}S`,
      uploadDate: new Date().toISOString().slice(0, 10),
    },
  });
  if (found.published) {
    // Ảnh, giá loại máy hiện ở cả danh mục và trang quảng cáo nên làm mới cả web; còn lại chỉ trang sản phẩm
    if (data.variantImages || data.variantPrices) revalidatePath("/", "layout");
    else revalidatePath(`/san-pham/${slug}`);
  }
  return ok({ slug });
}

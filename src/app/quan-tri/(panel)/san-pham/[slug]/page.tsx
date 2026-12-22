import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/admin/action-form";
import { MediaInput, MediaLines } from "@/components/admin/media-input";
import { VideoEditor } from "@/components/admin/video-editor";
import { blocksToText, imagesToLines } from "@/lib/content-text";
import { conditions } from "@/lib/conditions";
import { db } from "@/server/repositories";
import { updateContentAction, updateVariantAction } from "../../../actions";
import { card, field } from "../../../format";

export default async function EditProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const found = await db.admin.getProductForEdit((await params).slug);
  if (!found) notFound();
  const { product: p, published } = found;
  const label = "flex flex-col gap-1.5 text-sm font-semibold";
  const hint = "text-xs font-normal text-muted";

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/quan-tri/san-pham" className="text-sm text-link">
          ← Sản phẩm
        </Link>
        <h1 className="text-2xl font-extrabold">{p.name}</h1>
        {!published && <span className="rounded-full bg-mist-200 px-3 py-1 text-xs font-bold">Đang ẩn</span>}
        <Link href={`/san-pham/${p.slug}`} target="_blank" className="ml-auto text-sm text-link">
          Xem trang ↗
        </Link>
      </div>

      <section className={card}>
        <h2 className="text-lg font-bold">Giá, tồn kho, ảnh sản phẩm</h2>
        {p.variants.map((v) => (
          <ActionForm key={v.sku} action={updateVariantAction} className="flex flex-col gap-3 rounded-xl border border-line p-3">
            <input type="hidden" name="sku" value={v.sku} />
            <input type="hidden" name="alt" value={p.name} />
            <input type="hidden" name="imagesBefore" value={imagesToLines(v.images)} />
            <input type="hidden" name="stockBefore" value={v.stock ?? ""} />
            <b className="text-sm">
              {v.sku} · {conditions[v.condition].label}
            </b>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className={label}>
                Giá bán (đồng)
                <input name="price" defaultValue={v.price} required inputMode="numeric" className={field} />
              </label>
              <label className={label}>
                Giá gạch ngang
                <input name="compareAtPrice" defaultValue={v.compareAtPrice ?? ""} inputMode="numeric" className={field} />
              </label>
              <label className={label}>
                Tồn kho <span className={hint}>trống = còn hàng, 0 = hết</span>
                <input name="stock" defaultValue={v.stock ?? ""} inputMode="numeric" className={field} />
              </label>
            </div>
            <div className={label}>
              Ảnh <span className={hint}>mỗi dòng: đường dẫn | mô tả ảnh. Dòng đầu là ảnh đại diện.</span>
              <MediaLines name="images" kind="image" withAlt defaultValue={imagesToLines(v.images)} />
            </div>
          </ActionForm>
        ))}
      </section>

      <ActionForm action={updateContentAction} submitLabel="Lưu nội dung" className="flex flex-col gap-5">
        <input type="hidden" name="slug" value={p.slug} />

        <section className={card}>
          <h2 className="text-lg font-bold">Nội dung</h2>
          <div className="grid gap-3 md:grid-cols-2">
            <label className={label}>
              Tên trên thẻ sản phẩm
              <input name="name" defaultValue={p.name} className={field} />
            </label>
            <label className={label}>
              Tên ngắn (giỏ hàng, so sánh)
              <input name="shortName" defaultValue={p.shortName} className={field} />
            </label>
          </div>
          <label className={label}>
            Tiêu đề trang (H1 và tiêu đề Google)
            <input name="headline" defaultValue={p.headline} maxLength={255} className={field} />
          </label>
          <label className={label}>
            Tóm tắt <span className={hint}>2–3 câu, hiện cạnh thông số và dùng cho Google, Merchant Center</span>
            <textarea name="description" rows={3} defaultValue={p.description} className={field} />
          </label>
          <div className="grid gap-3 md:grid-cols-2">
            <label className={label}>
              Điểm nổi bật trên thẻ <span className={hint}>mỗi dòng một ý, ví dụ 90–250V</span>
              <textarea name="highlights" rows={3} defaultValue={p.highlights.join("\n")} className={field} />
            </label>
            <label className={label}>
              Phù hợp cho <span className={hint}>mỗi dòng một ý</span>
              <textarea name="suitableFor" rows={3} defaultValue={p.suitableFor.join("\n")} className={field} />
            </label>
          </div>
          <label className={label}>
            Bài giới thiệu
            <span className={hint}>
              Dòng bắt đầu bằng &quot;## &quot; là tiêu đề mục, &quot;- &quot; là một ý trong danh sách. Các đoạn cách nhau một dòng trống.
            </span>
            <textarea name="body" rows={16} defaultValue={blocksToText(p.body)} className={`${field} font-mono text-xs leading-5`} />
          </label>
        </section>

        <section className={card}>
          <h2 className="text-lg font-bold">3D, ảnh 360°, ảnh bên trong</h2>
          <div className={label}>
            Mô hình 3D (.glb) <span className={hint}>hiện trên máy tính và Android, nên dưới 15 MB để tải nhanh</span>
            <MediaInput name="modelGlb" kind="model" defaultValue={p.model3d?.glb} placeholder="/media/model/…glb" />
          </div>
          <div className={label}>
            Mô hình AR cho iPhone (.usdz) <span className={hint}>không bắt buộc</span>
            <MediaInput name="modelUsdz" kind="model" defaultValue={p.model3d?.usdz} placeholder="/media/model/…usdz" />
          </div>
          <div className={label}>
            Ảnh xoay 360° <span className={hint}>mỗi dòng một ảnh, theo thứ tự góc chụp (24–36 ảnh là mượt)</span>
            <MediaLines name="spinFrames" kind="image" defaultValue={p.spinFrames.join("\n")} rows={4} />
          </div>
          <div className={label}>
            Ảnh bên trong máy <span className={hint}>mỗi dòng: đường dẫn | mô tả</span>
            <MediaLines name="interiorImages" kind="image" withAlt defaultValue={imagesToLines(p.interiorImages)} rows={3} />
          </div>
        </section>

        <section className={card}>
          <h2 className="text-lg font-bold">Video</h2>
          <p className="text-sm text-body">Dán link YouTube, hoặc tải file video (MP4, tối đa 300 MB) như video chạy tải thật của máy.</p>
          <VideoEditor name="videos" videos={p.videos} />
        </section>
      </ActionForm>
    </>
  );
}

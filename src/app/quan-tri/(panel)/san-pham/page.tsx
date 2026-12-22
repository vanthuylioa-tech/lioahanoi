import Link from "next/link";
import { ActionForm } from "@/components/admin/action-form";
import { imagesToLines } from "@/lib/content-text";
import { conditions } from "@/lib/conditions";
import { db } from "@/server/repositories";
import { setPublishedAction, updateVariantAction } from "../../actions";
import { cell } from "../../format";

export const metadata = { title: "Sản phẩm" };

const input = "h-9 w-28 rounded-lg border border-line-strong px-2 text-right tabular-nums";

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? "").trim().toLowerCase();
  const all = await db.admin.listAllProducts();
  const list = q
    ? all.filter(({ product: p }) =>
        [p.name, p.headline, p.slug, p.model, ...p.variants.map((v) => v.sku)].some((t) => t.toLowerCase().includes(q)),
      )
    : all;
  const writable = db.admin.writable;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-extrabold">
          Sản phẩm <span className="text-base font-semibold text-body">· {all.length} máy</span>
        </h1>
        <form className="flex gap-2">
          <input name="q" defaultValue={q} placeholder="Tìm tên, model, mã SP…" className="h-9 w-64 rounded-lg border border-line-strong px-3 text-sm" />
          <button className="h-9 rounded-lg border border-line-strong bg-white px-3 text-sm font-semibold">Tìm</button>
        </form>
      </div>
      <p className="text-sm text-body">
        Giá tính bằng đồng. Ô tồn kho để trống nghĩa là còn hàng nhưng chưa chốt số lượng; điền 0 là hết hàng.
        Đổi xong, web cập nhật ngay.
      </p>
      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[1000px] text-sm">
          <thead className="bg-mist text-left text-xs text-body uppercase">
            <tr>
              <th className={cell}>Sản phẩm</th>
              <th className={cell}>Mã · tình trạng · giá bán · giá gạch · tồn kho</th>
              <th className={cell}>Hiển thị</th>
            </tr>
          </thead>
          <tbody>
            {list.map(({ product: p, published }) => (
              <tr key={p.slug} className={published ? "" : "bg-mist text-body"}>
                <td className={`${cell} max-w-[360px]`}>
                  <span className="flex gap-3">
                    {p.variants[0]?.images[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.variants[0].images[0].src} alt="" className="size-14 shrink-0 rounded-lg bg-mist object-contain" />
                    ) : (
                      <span className="size-14 shrink-0 rounded-lg bg-mist" />
                    )}
                    <span className="flex flex-col gap-0.5">
                      <Link href={`/quan-tri/san-pham/${p.slug}`} className="font-bold text-link">
                        {p.name}
                      </Link>
                      <span className="line-clamp-2 text-xs text-body">{p.headline}</span>
                      <span className="text-xs text-muted">
                        {[p.model3d && "3D", p.videos.length && `${p.videos.length} video`, p.spinFrames.length > 1 && "360°"]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </span>
                  </span>
                </td>
                <td className={cell}>
                  <div className="flex flex-col gap-2">
                    {p.variants.map((v) => (
                      <ActionForm key={v.sku} action={updateVariantAction} className="flex flex-wrap items-center gap-2">
                        <input type="hidden" name="sku" value={v.sku} />
                        <input type="hidden" name="images" value={imagesToLines(v.images)} />
                        <input type="hidden" name="alt" value={p.name} />
                        <input type="hidden" name="stockBefore" value={v.stock ?? ""} />
                        <span className="w-16 font-mono text-xs">{v.sku}</span>
                        <span className="w-24 text-xs">{conditions[v.condition].short}</span>
                        <input name="price" defaultValue={v.price} required inputMode="numeric" aria-label="Giá bán" className={input} disabled={!writable} />
                        <input
                          name="compareAtPrice"
                          defaultValue={v.compareAtPrice ?? ""}
                          inputMode="numeric"
                          placeholder="—"
                          aria-label="Giá gạch"
                          className={input}
                          disabled={!writable}
                        />
                        <input
                          name="stock"
                          defaultValue={v.stock ?? ""}
                          inputMode="numeric"
                          placeholder="còn"
                          aria-label="Tồn kho"
                          className="h-9 w-16 rounded-lg border border-line-strong px-2 text-right"
                          disabled={!writable}
                        />
                      </ActionForm>
                    ))}
                  </div>
                </td>
                <td className={cell}>
                  {writable ? (
                    <ActionForm action={setPublishedAction} submitLabel={published ? "Ẩn" : "Hiện lại"} danger={published}>
                      <input type="hidden" name="slug" value={p.slug} />
                      <input type="hidden" name="published" value={published ? "0" : "1"} />
                    </ActionForm>
                  ) : (
                    "Đang hiện"
                  )}
                  <Link href={`/san-pham/${p.slug}`} target="_blank" className="mt-2 block text-xs text-link">
                    Xem trang ↗
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

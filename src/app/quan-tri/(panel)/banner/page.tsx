import { ActionForm } from "@/components/admin/action-form";
import { MediaInput } from "@/components/admin/media-input";
import type { Banner } from "@/lib/types";
import { db } from "@/server/repositories";
import { deleteBannerAction, saveBannerAction } from "../../actions";
import { card, field, toVnInput } from "../../format";

export const metadata = { title: "Banner" };

function liveState(b: Banner, now: number) {
  if (!b.active) return "Đang tắt";
  if (b.startsAt && new Date(b.startsAt).getTime() > now) return "Chưa tới ngày chạy";
  if (b.endsAt && new Date(b.endsAt).getTime() <= now) return "Đã hết hạn";
  return "Đang chạy";
}

function BannerFields({ banner }: { banner?: Banner }) {
  const label = "flex flex-col gap-1.5 text-sm font-semibold";
  const hint = "text-xs font-normal text-muted";
  return (
    <>
      <input type="hidden" name="id" value={banner?.id ?? ""} />
      <label className={label}>
        Mô tả banner <span className={hint}>đọc cho người khiếm thị và hiện khi ảnh lỗi, ví dụ &quot;Xả kho ổn áp 3 pha giảm 20%&quot;</span>
        <input name="title" defaultValue={banner?.title} required className={field} />
      </label>
      <div className="grid gap-3 lg:grid-cols-2">
        <div className={label}>
          Ảnh máy tính <span className={hint}>ngang 3:1, nên 2400×800</span>
          <MediaInput name="imageDesktop" kind="image" defaultValue={banner?.imageDesktop} />
        </div>
        <div className={label}>
          Ảnh điện thoại <span className={hint}>vuông hoặc 4:5, nên 1080×1080; trống thì dùng ảnh máy tính</span>
          <MediaInput name="imageMobile" kind="image" defaultValue={banner?.imageMobile} />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className={label}>
          Bấm vào thì tới <span className={hint}>ví dụ /gia-thanh-ly</span>
          <input name="link" defaultValue={banner?.link ?? ""} className={field} />
        </label>
        <label className={label}>
          Bắt đầu <span className={hint}>giờ Việt Nam, trống = ngay</span>
          <input type="datetime-local" name="startsAt" defaultValue={toVnInput(banner?.startsAt ?? null)} className={field} />
        </label>
        <label className={label}>
          Kết thúc <span className={hint}>trống = không hết hạn</span>
          <input type="datetime-local" name="endsAt" defaultValue={toVnInput(banner?.endsAt ?? null)} className={field} />
        </label>
        <label className={label}>
          Thứ tự <span className={hint}>số nhỏ chạy trước</span>
          <input type="number" name="sortOrder" defaultValue={banner?.sortOrder ?? 0} className={field} />
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" name="active" defaultChecked={banner?.active ?? true} className="size-4" />
        Bật
      </label>
    </>
  );
}

export default async function BannersPage() {
  const banners = await db.admin.listBanners();
  // Server component render lại mỗi lần mở trang, nên đọc giờ hiện tại ở đây là đúng
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  return (
    <>
      <h1 className="text-2xl font-extrabold">Banner đầu trang chủ</h1>
      <p className="text-sm text-body">
        Banner chạy sau slide giới thiệu đầu tiên, tự chuyển mỗi 5 giây theo thứ tự. Banner hết hạn hoặc tắt sẽ tự ẩn.
      </p>
      {banners.map((b) => (
        <section key={b.id} className={card}>
          <div className="flex flex-wrap items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={b.imageDesktop} alt="" className="h-16 w-48 rounded-lg bg-mist object-cover" />
            <b>{b.title}</b>
            <span className="rounded-full bg-mist-200 px-3 py-1 text-xs font-bold">{liveState(b, now)}</span>
          </div>
          <ActionForm action={saveBannerAction} className="flex flex-col gap-3">
            <BannerFields banner={b} />
          </ActionForm>
          <ActionForm action={deleteBannerAction} submitLabel="Xoá banner" danger confirmText={`Xoá banner "${b.title}"?`}>
            <input type="hidden" name="id" value={b.id} />
          </ActionForm>
        </section>
      ))}
      {db.admin.writable && (
        <section className={card}>
          <h2 className="text-lg font-bold">Thêm banner</h2>
          <ActionForm key={banners.length} action={saveBannerAction} submitLabel="Thêm banner" className="flex flex-col gap-3">
            <BannerFields />
          </ActionForm>
        </section>
      )}
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { LeadForm } from "@/components/forms/lead-form";
import { IconArt } from "@/components/layout/page-hero";
import { SimplePage } from "@/components/layout/simple-page";
import { CallLink, ZaloLink } from "@/components/ui/contact-links";
import { FaqList } from "@/components/ui/faq-list";
import { Icon, type IconName } from "@/components/ui/icons";
import { SectionTitle } from "@/components/ui/section-title";
import { StoreCards } from "@/components/ui/store-cards";
import { repairFaq } from "@/content/faq";
import { isHanoiSite } from "@/content/site";

export const metadata: Metadata = {
  title: isHanoiSite ? "Sửa ổn áp LIOA tại Hà Nội, 1 pha và 3 pha" : "Sửa chữa ổn áp LIOA 1 pha, 3 pha",
  description:
    "Sửa ổn áp LIOA, Standa 1 pha và 3 pha tại Hà Nội. Gửi ảnh, video lỗi qua Zalo để được báo giá trước khi sửa.",
  alternates: { canonical: "/sua-chua-on-ap" },
};

const faults = [
  "Không lên điện, không có điện ra",
  "Điện áp ra chập chờn, không ổn định",
  "Kêu to, rung hoặc nóng bất thường",
  "Chổi than mòn, đánh lửa",
  "Đồng hồ, đèn báo không chạy",
  "Bật lên là nhảy aptomat",
];

const steps: { icon: IconName; title: string; text: string }[] = [
  { icon: "chat", title: "Gửi lỗi qua Zalo", text: "Ảnh tem máy và video lúc máy bị lỗi, hoặc gọi mô tả." },
  { icon: "search", title: "Kiểm tra, báo giá", text: "Báo giá trước khi sửa, bạn đồng ý mới làm." },
  { icon: "wrench", title: "Sửa, thay linh kiện", text: "Thay chổi than, linh kiện hỏng, vệ sinh máy." },
  { icon: "bolt", title: "Chạy tải, trả máy", text: "Cắm tải chạy thử rồi mới giao lại cho bạn." },
];

export default function RepairPage() {
  return (
    <SimplePage
      art={<IconArt name="wrench" />}
      title="Sửa chữa ổn áp"
      href="/sua-chua-on-ap"
      intro="Sửa ổn áp LIOA, Standa 1 pha và 3 pha. Gửi ảnh, video lỗi qua Zalo để được báo giá trước khi sửa."
      facts={[
        { icon: "wrench", text: "Ổn áp 1 pha, 3 pha" },
        { icon: "bolt", text: "Chạy tải trước khi trả máy" },
        { icon: "pin", text: "3 cửa hàng tại Hà Nội" },
      ]}
    >
      <div className="grid items-start gap-4 lg:grid-cols-2 lg:gap-8">
        <section className="flex flex-col items-start gap-4 rounded-[24px] border border-line bg-white p-5 shadow-card lg:p-8">
          <h2 className="text-xl font-extrabold lg:text-2xl">Nhanh nhất: gửi video lỗi qua Zalo</h2>
          <ul className="flex list-disc flex-col gap-2.5 pl-5 text-[15px] leading-6 text-body marker:text-action">
            <li>Ảnh tem thông số (hãng, công suất, 1 pha hay 3 pha)</li>
            <li>Video lúc bật máy: đồng hồ, tiếng kêu, đèn báo</li>
            <li>Máy dùng được bao lâu, hỏng từ khi nào</li>
          </ul>
          <div className="flex flex-wrap gap-3">
            <ZaloLink placement="repair" className="btn h-12 btn-zalo">
              Gửi video qua Zalo
            </ZaloLink>
            <CallLink placement="repair" className="btn h-12 btn-outline" />
          </div>
        </section>
        <div className="relative rounded-[24px] border border-line bg-white p-5 shadow-card lg:p-8">
          <LeadForm
            kind="sua-chua"
            fields={["name", "note"]}
            notePlaceholder="VD: LIOA 10kVA 1 pha, bật lên không có điện ra, ở Hoàng Mai"
            submitLabel="Yêu cầu gọi lại"
          />
        </div>
      </div>

      <section className="flex flex-col gap-5 rounded-[24px] border border-line bg-white p-5 md:p-8 lg:p-10">
        <SectionTitle eyebrow="Lỗi hay gặp">Máy bạn đang bị thế này?</SectionTitle>
        <ul className="grid gap-2.5 md:grid-cols-2 lg:grid-cols-3">
          {faults.map((f) => (
            <li key={f} className="flex items-center gap-3 rounded-2xl bg-action-50 px-4 py-3 font-semibold">
              <Icon name="check" size={18} className="shrink-0 text-action" />
              {f}
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-7 rounded-[24px] border border-line bg-white p-5 md:p-8 lg:gap-10 lg:p-10">
        <SectionTitle eyebrow="Quy trình 4 bước">Báo giá trước, sửa sau</SectionTitle>
        <ol className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          {steps.map((s, i) => (
            <li key={s.title} className="flex gap-4 lg:flex-col">
              <span className="relative flex size-14 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-[#3a78d4] to-action-700 text-white lg:size-16">
                <Icon name={s.icon} size={28} strokeWidth={1.8} />
                <span className="absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full bg-volt text-xs font-extrabold text-coal ring-3 ring-white">
                  {i + 1}
                </span>
              </span>
              <span className="flex flex-col gap-1">
                <b className="text-lg">{s.title}</b>
                <span className="text-[15px] leading-6 text-body">{s.text}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-2 lg:gap-8">
        <section className="flex flex-col gap-4">
          <SectionTitle eyebrow="Hỏi nhanh">Câu hỏi thường gặp</SectionTitle>
          <FaqList items={repairFaq} />
        </section>
        <section className="flex flex-col gap-4">
          <SectionTitle eyebrow="Mang máy tới">Cửa hàng nhận sửa</SectionTitle>
          <StoreCards />
          <p className="text-[15px] leading-6 text-body">
            Máy hỏng nặng, sửa không đáng? Xem{" "}
            <Link href="/thu-mua-may-cu" className="font-bold underline">
              thu mua, đổi máy cũ
            </Link>
            : giá thu trừ thẳng vào máy mới.
          </p>
        </section>
      </div>
    </SimplePage>
  );
}

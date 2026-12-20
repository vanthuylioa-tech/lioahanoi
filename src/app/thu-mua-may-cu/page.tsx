import type { Metadata } from "next";
import { LeadForm } from "@/components/forms/lead-form";
import { TradeInArt } from "@/components/home/hero-art";
import { SimplePage } from "@/components/layout/simple-page";
import { ZaloLink } from "@/components/ui/contact-links";

export const metadata: Metadata = {
  title: "Thu mua ổn áp, biến áp cũ",
  description: "Thu mua ổn áp LIOA, Standa cũ tại Hà Nội. Gửi ảnh máy qua Zalo để nhận báo giá.",
  alternates: { canonical: "/thu-mua-may-cu" },
};

export default function BuybackPage() {
  return (
    <SimplePage art={<TradeInArt />} title="Thu mua ổn áp cũ" href="/thu-mua-may-cu" intro="Bán lại máy cũ hoặc đổi sang máy công suất lớn hơn, giá thu trừ thẳng vào máy mới.">
      <div className="grid items-start gap-4 lg:grid-cols-2 lg:gap-8">
        <section className="flex flex-col items-start gap-4 rounded-[24px] border border-line bg-white p-5 shadow-card lg:p-8">
          <h2 className="text-xl font-extrabold lg:text-2xl">Nhanh nhất: gửi ảnh qua Zalo</h2>
          <ul className="flex list-disc flex-col gap-2.5 pl-5 text-[15px] leading-6 text-body marker:text-action">
            <li>Ảnh mặt trước và tem thông số (công suất, số seri)</li>
            <li>Máy còn chạy hay đã hỏng, dùng khoảng bao lâu</li>
            <li>Địa chỉ lấy máy, tầng mấy</li>
          </ul>
          <ZaloLink placement="buyback" className="btn h-12 btn-zalo">Gửi ảnh qua Zalo</ZaloLink>
        </section>
        <div className="relative rounded-[24px] border border-line bg-white p-5 shadow-card lg:p-8">
          <LeadForm
            kind="thu-mua"
            fields={["name", "note"]}
            notePlaceholder="VD: LIOA DRI 10kVA, còn chạy, dùng 5 năm, ở Hà Đông"
            submitLabel="Yêu cầu gọi lại"
          />
        </div>
      </div>
    </SimplePage>
  );
}

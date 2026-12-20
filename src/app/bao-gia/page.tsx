import type { Metadata } from "next";
import { LeadForm } from "@/components/forms/lead-form";
import { IconArt } from "@/components/layout/page-hero";
import { SimplePage } from "@/components/layout/simple-page";
import { CallLink, ZaloLink } from "@/components/ui/contact-links";
import { Icon } from "@/components/ui/icons";
import { shippingText, site, warrantyText } from "@/content/site";

export const metadata: Metadata = {
  title: "Nhận báo giá ổn áp, biến áp",
  description: `Để lại số điện thoại và công suất cần dùng, ${site.name} gọi lại báo giá.`,
  alternates: { canonical: "/bao-gia" },
};

export default function QuotePage() {
  return (
    <SimplePage
      title="Nhận báo giá"
      href="/bao-gia"
      intro="Chỉ cần số điện thoại. Điền thêm công suất và địa chỉ thì báo giá sát hơn."
      art={<IconArt name="phone" />}
    >
      <div className="grid items-start gap-5 lg:grid-cols-[1fr_360px] lg:gap-8">
        <div className="relative rounded-[24px] border border-line bg-white p-5 shadow-card lg:p-8">
          <LeadForm
            kind="bao-gia"
            fields={["name", "capacity", "province", "note"]}
            notePlaceholder="Thiết bị đang dùng, điện 1 pha hay 3 pha…"
            submitLabel="Gửi yêu cầu báo giá"
            className="grid gap-3.5 sm:grid-cols-2"
          />
        </div>
        <aside className="flex flex-col gap-4 rounded-[24px] border border-line bg-white p-5 lg:p-7 lg:shadow-card">
          <b className="text-lg">Cần gấp? Gọi luôn</b>
          <CallLink placement="quote" className="btn btn-primary sheen h-13">
            <Icon name="phone" size={18} className="ring-phone shrink-0" />
            {site.hotline.display}
          </CallLink>
          <ZaloLink placement="quote" className="btn btn-zalo h-13" />
          <ul className="flex flex-col gap-3 border-t border-line pt-4 text-[15px] leading-6">
            {["Chạy tải thực tế trước khi giao", warrantyText, shippingText].map((text) => (
              <li key={text} className="flex gap-2.5">
                <Icon name="check" size={18} strokeWidth={3} className="mt-[3px] shrink-0 text-success" />
                {text}
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </SimplePage>
  );
}

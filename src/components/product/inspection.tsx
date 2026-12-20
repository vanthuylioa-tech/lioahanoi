"use client";

import { ZaloLink } from "@/components/ui/contact-links";
import { Icon } from "@/components/ui/icons";
import { conditions } from "@/lib/conditions";
import { useVariant } from "./variant-context";

export function Inspection() {
  const { variant } = useVariant();
  const info = conditions[variant.condition];
  return (
    <div className="flex flex-col gap-4 rounded-[18px] border border-line bg-white p-5 lg:p-6">
      <div className="flex flex-wrap items-center gap-2.5">
        <span className={`rounded-full px-3 py-1.5 text-sm font-bold ${info.badgeClass}`}>{info.label}</span>
        <span className="text-[15px] text-body">{info.description}</span>
      </div>
      {variant.inspection.length > 0 ? (
        <dl className="grid gap-3 md:grid-cols-2">
          {variant.inspection.map((item) => (
            <div key={item.label} className="flex gap-3 rounded-xl bg-mist p-3.5">
              <Icon name="check" size={20} strokeWidth={3} className="shrink-0 text-success" />
              <div>
                <dt className="text-[15px] font-bold">{item.label}</dt>
                <dd className="text-sm leading-[21px] text-body">{item.note}</dd>
              </div>
            </div>
          ))}
        </dl>
      ) : (
        <p className="text-[15px] leading-6 text-body">
          Máy mới nguyên thùng, còn nguyên tem nhãn và số seri của hãng.{" "}
          <ZaloLink placement="product_inspection" className="font-bold text-link underline">
            Nhắn Zalo để nhận ảnh tem, số seri và video chạy thử
          </ZaloLink>
        </p>
      )}
    </div>
  );
}

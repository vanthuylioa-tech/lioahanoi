"use client";

import Link from "next/link";
import { useState } from "react";
import { QtyStepper } from "@/components/product/buy-box";
import { Icon } from "@/components/ui/icons";
import { appliances, recommendCapacity } from "@/lib/capacity";
import { formatDecimal, formatKva } from "@/lib/format";

export function CapacityCalculator({ availableKva }: { availableKva: number[] }) {
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const { totalWatts, neededKva, size } = recommendCapacity(quantities);
  const inStock = size !== null && availableKva.includes(size);

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[1fr_380px] lg:gap-8">
      <ul className="grid gap-2 rounded-[24px] border border-line bg-white p-3 shadow-card md:grid-cols-2 lg:gap-3 lg:p-5">
        {appliances.map((a) => (
          <li
            key={a.id}
            className={`flex min-h-18 items-center justify-between gap-3 rounded-2xl border-[1.5px] px-3.5 py-2.5 transition-colors ${quantities[a.id] ? "border-action bg-action-50" : "border-line bg-white"}`}
          >
            <span className="flex flex-col">
              <b className="text-[15px]">{a.label}</b>
              <span className="text-[13px] text-body">khoảng {a.watts}W</span>
            </span>
            <QtyStepper
              allowZero
              label={a.label}
              value={quantities[a.id] ?? 0}
              max={20}
              onChange={(qty) => setQuantities({ ...quantities, [a.id]: qty })}
            />
          </li>
        ))}
      </ul>
      <section role="status" className="flex flex-col gap-3 rounded-[24px] bg-coal p-5 text-white shadow-float lg:sticky lg:top-6 lg:p-7">
        {totalWatts === 0 ? (
          <>
            <Icon name="pulse" size={40} className="text-volt" />
            <b className="text-xl">Công suất nên mua</b>
            <p className="text-[15px] leading-6 text-white/85">Chọn những thiết bị thường chạy cùng lúc để xem kết quả.</p>
          </>
        ) : (
          <>
            <span className="text-sm text-white/85">Nên chọn ổn áp</span>
            <b key={size} className="pop origin-left text-[52px] leading-[60px] font-extrabold text-volt">{size ? formatKva(size) : "Trên 50kVA"}</b>
            <span className="text-sm leading-[22px] text-white/85">
              Tổng tải {formatDecimal(totalWatts / 1000)}kW, tính hệ số khởi động cần khoảng{" "}
              {formatDecimal(Math.round(neededKva * 10) / 10)}kVA.
            </span>
            {size && inStock ? (
              <Link href={`/on-ap-lioa-1-pha?kva=${size}`} className="btn h-[52px] btn-volt">Xem máy {formatKva(size)}</Link>
            ) : (
              <Link href="/bao-gia" className="btn h-[52px] btn-volt">{size ? `Hỏi hàng ${formatKva(size)}` : "Nhờ khảo sát tải"}</Link>
            )}
          </>
        )}
      </section>
    </div>
  );
}

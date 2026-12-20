"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/ui/icons";
import { formatKva } from "@/lib/format";
import type { ListingItem } from "@/lib/types";

type FinderItem = Pick<ListingItem, "phase" | "kva">;
type Phase = 1 | 3;

const choices: Record<Phase, { label: string; kva: number | null }[]> = {
  1: [...[3, 5, 7.5, 10, 15, 20].map((kva) => ({ label: formatKva(kva), kva })), { label: "Chưa biết", kva: null }],
  3: [...[30, 60, 75, 100].map((kva) => ({ label: formatKva(kva), kva })), { label: "Chưa biết", kva: null }],
};

/** Ô "Tìm đúng máy" dưới hàng danh mục: chọn số pha và công suất, nút hiện luôn số máy còn hàng */
export function Finder({ items }: { items: FinderItem[] }) {
  const [phase, setPhase] = useState<Phase>(1);
  const [kva, setKva] = useState<number | null>(10);

  const count = items.filter((i) => i.phase === phase && i.kva === kva).length;
  const base = phase === 1 ? "/on-ap-lioa-1-pha" : "/on-ap-3-pha-kho";
  const cta =
    kva === null
      ? { href: "/chon-cong-suat", label: "Tính công suất giúp tôi →" }
      : count > 0
        ? {
            href: `${base}?kva=${kva}`,
            label: `Xem ${count} máy ${formatKva(kva)} còn hàng →`,
          }
        : { href: "/bao-gia", label: `Hỏi hàng ${formatKva(kva)} →` };

  return (
    <section
      data-reveal="block"
      className="grid overflow-hidden rounded-[24px] border border-line bg-white text-ink shadow-card lg:grid-cols-[320px_1fr]"
    >
      <div className="panel-brand flex flex-col justify-center gap-2 p-5 text-white md:p-6 lg:gap-3 lg:p-8">
        <Icon name="search" size={30} className="text-volt max-lg:hidden" />
        <h2 className="text-xl font-extrabold lg:text-[28px] lg:leading-9">Tìm đúng máy trong 10 giây</h2>
        <p className="text-sm leading-[22px] text-white/90 lg:text-[15px]">Chọn nguồn điện và công suất, web lọc sẵn máy còn hàng.</p>
      </div>
      <div className="flex flex-col gap-5 p-4 md:p-6 lg:p-8">
        <div className="grid gap-5 md:grid-cols-[minmax(0,280px)_1fr] md:gap-8">
          <div className="flex flex-col gap-3">
            <StepLabel n={1}>Nguồn điện</StepLabel>
            <div role="group" aria-label="Nguồn điện" className="grid grid-cols-2 gap-2">
              {([1, 3] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  aria-pressed={phase === p}
                  onClick={() => {
                    setPhase(p);
                    setKva(p === 1 ? 10 : 30);
                  }}
                  className="flex min-h-24 flex-col items-center justify-center gap-1 rounded-2xl border-[1.5px] border-line-strong font-bold transition-colors hover:border-action aria-pressed:border-action aria-pressed:bg-action-50 aria-pressed:text-action-700 aria-pressed:shadow-[inset_0_0_0_1px_var(--color-action)]"
                >
                  <Icon name={p === 1 ? "onePhase" : "threePhase"} size={26} className="text-action" />
                  {p} pha
                  <span className="text-xs font-medium text-body">{p === 1 ? "Nhà ở, cửa hàng" : "Xưởng, toà nhà"}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <StepLabel n={2}>Công suất cần dùng</StepLabel>
            <div role="group" aria-label="Công suất" className="flex flex-wrap gap-2">
              {choices[phase].map((c) => (
                <button
                  key={c.label}
                  type="button"
                  className="chip h-11!"
                  aria-pressed={kva === c.kva}
                  onClick={() => setKva(c.kva)}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <Link href={cta.href} className="btn btn-volt sheen h-13 md:self-end md:px-8!">
          {cta.label}
        </Link>
      </div>
    </section>
  );
}

function StepLabel({ n, children }: { n: number; children: string }) {
  return (
    <span className="flex items-center gap-2 text-[15px] font-bold">
      <span className="flex size-6 items-center justify-center rounded-full bg-action text-xs font-extrabold text-white">{n}</span>
      {children}
    </span>
  );
}

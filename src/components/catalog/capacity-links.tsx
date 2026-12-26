import Link from "next/link";
import { SectionTitle } from "@/components/ui/section-title";
import { formatKva } from "@/lib/format";
import type { CapacityGroup } from "@/lib/seo";

/** Link tới trang từng công suất kèm giá thấp nhất. Bộ lọc của danh mục chạy bằng JavaScript nên Google không đi theo được. */
export function CapacityLinks({ title, groups, current }: { title: string; groups: CapacityGroup[]; current?: number }) {
  const others = groups.filter((g) => g.kva !== current);
  if (others.length < 2) return null;
  return (
    <section className="flex flex-col gap-4 rounded-[24px] border border-line bg-white p-5 lg:p-8">
      <SectionTitle eyebrow="Theo công suất">{title}</SectionTitle>
      <ul className="grid grid-cols-2 gap-2.5 md:grid-cols-3 lg:grid-cols-5">
        {others.map((g) => (
          <li key={g.kva}>
            <Link
              href={g.href}
              className="flex h-full flex-col gap-0.5 rounded-2xl border border-line px-4 py-3 no-underline transition-colors hover:border-action/40 hover:bg-action-50"
            >
              <b className="text-lg">{formatKva(g.kva)}</b>
              <span className="text-[13px] leading-5 text-body">
                {g.items.length} máy · từ {g.priceFrom}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { ProductCard } from "@/components/product/product-card";
import { ZaloLink } from "@/components/ui/contact-links";
import { Icon } from "@/components/ui/icons";
import { Sheet } from "@/components/ui/sheet";
import { conditionIds } from "@/lib/conditions";
import {
  applyFilters,
  countActiveFilters,
  emptyFilters,
  getFacets,
  parseFilters,
  sortOptions,
  writeFilters,
  type Filters,
  type SortId,
} from "@/lib/filters";
import { formatKva } from "@/lib/format";
import { nextSizeUp } from "@/lib/listing";
import type { ListingItem } from "@/lib/types";
import { FilterPanel } from "./filter-panel";

const PAGE_SIZE = 12;

const pricePresets = [
  { label: "Dưới 2tr", from: null, to: 2_000_000 },
  { label: "2–5tr", from: 2_000_000, to: 5_000_000 },
  { label: "5–10tr", from: 5_000_000, to: 10_000_000 },
  { label: "Trên 10tr", from: 10_000_000, to: null },
];

/** Tách riêng để phần còn lại của trang vẫn nằm trong HTML tĩnh */
function UrlReader({ onRead }: { onRead: (params: URLSearchParams) => void }) {
  const params = useSearchParams();
  useEffect(() => onRead(new URLSearchParams(params)), [params, onRead]);
  return null;
}

export function CatalogView({ items }: { items: ListingItem[] }) {
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [page, setPage] = useState(1);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [readUrl] = useState(() => (params: URLSearchParams) => setFilters(parseFilters(params)));

  const facets = useMemo(() => getFacets(items, conditionIds), [items]);
  const visible = useMemo(() => applyFilters(items, filters), [items, filters]);
  // Web chưa có đúng cỡ đang lọc: gợi ý cỡ lớn hơn gần nhất
  const larger = visible.length === 0 && filters.kva !== null ? nextSizeUp(items, filters.kva) : [];
  const pageCount = Math.ceil(visible.length / PAGE_SIZE);
  const activeCount = countActiveFilters(filters);

  function update(patch: Partial<Filters>) {
    const next = { ...filters, ...patch };
    setFilters(next);
    setPage(1);
    const query = writeFilters(next, new URLSearchParams(window.location.search)).toString();
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
  }

  const reset = () => update({ ...emptyFilters, sort: filters.sort });
  const panel = <FilterPanel facets={facets} filters={filters} onChange={update} />;

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <Suspense fallback={null}>
        <UrlReader onRead={readUrl} />
      </Suspense>

      {facets.kva.length > 1 && (
        <section
          aria-label="Chọn công suất"
          className="flex flex-col gap-3 rounded-[20px] border border-line bg-white p-4 shadow-card lg:flex-row lg:items-center lg:gap-6 lg:p-5"
        >
          <b className="flex shrink-0 items-center gap-2 text-[15px] lg:text-lg">
            <Icon name="bolt" filled className="shrink-0 text-action" />
            Công suất
          </b>
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:px-0">
          <button type="button" className="chip" aria-pressed={!filters.kva} onClick={() => update({ kva: null })}>
            Tất cả
          </button>
          {facets.kva.map((kva) => (
            <button
              key={kva}
              type="button"
              className="chip"
              aria-pressed={filters.kva === kva}
              onClick={() => update({ kva: filters.kva === kva ? null : kva })}
            >
              {formatKva(kva)}
              <span className="ml-1.5 text-xs font-medium opacity-70">{items.filter((i) => i.kva === kva).length}</span>
            </button>
          ))}
          </div>
        </section>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[264px_1fr]">
        <aside aria-label="Bộ lọc" className="hidden overflow-hidden rounded-[20px] border border-line bg-white lg:block">
          <div className="flex h-14 items-center justify-between border-b border-action-100 bg-action-50 px-5">
            <b className="flex items-center gap-2 text-[17px]">
              <Icon name="filter" className="shrink-0 text-action" />
              Bộ lọc
            </b>
            {activeCount > 0 && (
              <button type="button" onClick={reset} className="text-sm font-semibold text-link underline">
                Xoá lọc
              </button>
            )}
          </div>
          <div className="p-5">{panel}</div>
        </aside>

        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex items-center gap-2.5 md:rounded-[16px] md:border md:border-line md:bg-white md:p-2 md:pl-4">
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              className="btn h-11 btn-outline px-4! text-sm lg:hidden"
            >
              <Icon name="filter" size={18} />
              Lọc{activeCount > 0 && ` (${activeCount})`}
            </button>
            <span role="status" className="text-sm text-body max-md:hidden">
              <b className="text-lg font-extrabold text-action">{visible.length}</b> máy phù hợp
            </span>
            <label className="ml-auto flex min-w-0 items-center gap-2 text-sm text-body">
              <span className="whitespace-nowrap max-md:sr-only">Sắp xếp</span>
              <select
                value={filters.sort}
                onChange={(e) => update({ sort: e.target.value as SortId })}
                className="field h-11! px-3! text-sm! font-semibold"
              >
                {sortOptions.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0 lg:hidden">
            {pricePresets.map((p) => {
              const active = filters.priceFrom === p.from && filters.priceTo === p.to;
              return (
                <button
                  key={p.label}
                  type="button"
                  className="chip"
                  aria-pressed={active}
                  onClick={() =>
                    update(active ? { priceFrom: null, priceTo: null } : { priceFrom: p.from, priceTo: p.to })
                  }
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          {visible.length === 0 ? (
            <div className="flex flex-col items-start gap-3 rounded-[18px] border border-line bg-white p-6">
              <b className="text-lg">Không có máy khớp bộ lọc</b>
              <p className="text-[15px] text-body">Bỏ bớt điều kiện, hoặc nhắn Zalo để chúng tôi tìm máy giúp.</p>
              <button type="button" onClick={reset} className="btn h-11 btn-outline text-sm">
                Xoá bộ lọc
              </button>
              {larger[0]?.kva && (
                <div className="mt-2 flex w-full flex-col gap-3">
                  <b className="text-[15px]">Cỡ lớn hơn gần nhất đang có: {formatKva(larger[0].kva)}</b>
                  <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-4">
                    {larger.map((item) => (
                      <ProductCard key={item.sku} item={item} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div data-reveal="items" className="grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-4">
              {visible.slice(0, page * PAGE_SIZE).map((item, i) => (
                <ProductCard
                  key={item.sku}
                  item={item}
                  // Desktop xem từng trang, mobile/tablet cộng dồn
                  className={i < (page - 1) * PAGE_SIZE ? "lg:hidden" : ""}
                />
              ))}
            </div>
          )}

          {page < pageCount && (
            <button
              type="button"
              onClick={() => setPage(page + 1)}
              className="btn h-12 btn-outline lg:hidden"
            >
              Xem thêm {Math.min(PAGE_SIZE, visible.length - page * PAGE_SIZE)} máy
            </button>
          )}
          {pageCount > 1 && (
            <nav aria-label="Phân trang" className="hidden justify-center gap-2 lg:flex">
              {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-label={`Trang ${n}`}
                  aria-current={n === page ? "page" : undefined}
                  onClick={() => setPage(n)}
                  className={`size-11 rounded-[10px] border-[1.5px] font-bold ${
                    n === page ? "border-action bg-action text-white" : "border-line-strong bg-white"
                  }`}
                >
                  {n}
                </button>
              ))}
            </nav>
          )}

          <div className="flex flex-col gap-3 rounded-[18px] panel-brand p-5 text-white md:flex-row md:items-center md:justify-between lg:p-6">
            <div className="flex flex-col gap-1">
              <b className="text-lg">Chưa thấy máy ưng ý?</b>
              <span className="text-sm text-white/85">
                Nhắn công suất và ngân sách, chúng tôi báo khi có máy phù hợp.
              </span>
            </div>
            <ZaloLink placement="category_banner" className="btn h-12 shrink-0 btn-zalo">
              Nhắn Zalo tìm máy
            </ZaloLink>
          </div>
        </div>
      </div>

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Bộ lọc"
        footer={
          <div className="grid grid-cols-[1fr_2fr] gap-2.5">
            <button type="button" onClick={reset} className="btn h-12 border-[1.5px] border-line-strong px-2!">
              Xoá lọc
            </button>
            <button type="button" onClick={() => setSheetOpen(false)} className="btn h-12 btn-primary">
              Xem {visible.length} máy
            </button>
          </div>
        }
      >
        {panel}
      </Sheet>
    </div>
  );
}

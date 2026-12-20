"use client";

import { conditions } from "@/lib/conditions";
import type { Facets, Filters } from "@/lib/filters";

const inputLabels: Record<number, string> = {
  150: "Từ 150V (dòng SH)",
  90: "Từ 90V (dòng DRI)",
  50: "Từ 50V (dòng DRII)",
};

function toggle<T>(values: T[], value: T) {
  return values.includes(value) ? values.filter((v) => v !== value) : [...values, value];
}

export function FilterPanel({
  facets,
  filters,
  onChange,
}: {
  facets: Facets;
  filters: Filters;
  onChange: (patch: Partial<Filters>) => void;
}) {
  const group = "flex flex-col gap-1 border-b border-line py-4 first:pt-0 last:border-0";
  const row = "-mx-2 flex min-h-10 items-center gap-2.5 rounded-lg px-2 text-sm transition-colors hover:bg-action-50 has-checked:font-semibold";
  const box = "size-[18px] shrink-0 accent-action";

  return (
    <div className="flex flex-col">
      <fieldset className={group}>
        <legend className="float-left mb-1 w-full text-[15px] font-bold">Tình trạng</legend>
        {facets.conditions.map(({ id, count }) => (
          <label key={id} className={row}>
            <input
              type="checkbox"
              className={box}
              checked={filters.conditions.includes(id)}
              onChange={() => onChange({ conditions: toggle(filters.conditions, id) })}
            />
            {conditions[id].short}
            <span className="ml-auto rounded-full bg-mist-200 px-2 py-0.5 text-xs font-semibold text-body">{count}</span>
          </label>
        ))}
      </fieldset>

      {facets.inputMins.length > 1 && (
        <fieldset className={group}>
          <legend className="float-left mb-1 w-full text-[15px] font-bold">Điện áp vào thấp nhất</legend>
          <label className={row}>
            <input
              type="radio"
              className={box}
              checked={filters.inputMin === null}
              onChange={() => onChange({ inputMin: null })}
            />
            Tất cả
          </label>
          {facets.inputMins.map((v) => (
            <label key={v} className={row}>
              <input
                type="radio"
                className={box}
                checked={filters.inputMin === v}
                onChange={() => onChange({ inputMin: v })}
              />
              {inputLabels[v] ?? `Từ ${v}V`}
            </label>
          ))}
        </fieldset>
      )}

      <fieldset className={group}>
        <legend className="float-left mb-2 w-full text-[15px] font-bold">Khoảng giá</legend>
        <div className="flex items-center gap-2">
          <PriceInput label="Giá từ" value={filters.priceFrom} onChange={(priceFrom) => onChange({ priceFrom })} />
          –
          <PriceInput label="Giá đến" value={filters.priceTo} onChange={(priceTo) => onChange({ priceTo })} />
        </div>
      </fieldset>

      {facets.series.length > 1 && (
        <fieldset className={group}>
          <legend className="float-left mb-2 w-full text-[15px] font-bold">Dòng máy</legend>
          <div className="flex flex-wrap gap-2">
            {facets.series.map((s) => (
              <button
                key={s}
                type="button"
                className="chip"
                aria-pressed={filters.series.includes(s)}
                onClick={() => onChange({ series: toggle(filters.series, s) })}
              >
                {s}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <label className={`${row} pt-3 font-semibold`}>
        <input
          type="checkbox"
          className={box}
          checked={filters.inStock}
          onChange={(e) => onChange({ inStock: e.target.checked })}
        />
        Chỉ hiện máy còn hàng
      </label>
    </div>
  );
}

function PriceInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
}) {
  return (
    <input
      aria-label={label}
      placeholder={label === "Giá từ" ? "Từ" : "Đến"}
      inputMode="numeric"
      value={value ? value.toLocaleString("vi-VN") : ""}
      onChange={(e) => onChange(Number(e.target.value.replace(/\D/g, "").slice(0, 10)) || null)}
      className="field h-11! px-2.5! text-sm!"
    />
  );
}

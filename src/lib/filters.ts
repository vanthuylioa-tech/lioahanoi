import { isConditionId } from "./conditions";
import type { ConditionId, ListingItem } from "./types";

export const sortOptions = [
  { id: "phu-hop", label: "Phù hợp nhất" },
  { id: "gia-tang", label: "Giá thấp → cao" },
  { id: "gia-giam", label: "Giá cao → thấp" },
] as const;
export type SortId = (typeof sortOptions)[number]["id"];

export interface Filters {
  kva: number | null;
  conditions: ConditionId[];
  /** Máy phải chạy được khi điện tụt xuống mức này */
  inputMin: number | null;
  series: string[];
  priceFrom: number | null;
  priceTo: number | null;
  inStock: boolean;
  sort: SortId;
}

export const emptyFilters: Filters = {
  kva: null,
  conditions: [],
  inputMin: null,
  series: [],
  priceFrom: null,
  priceTo: null,
  inStock: false,
  sort: "phu-hop",
};

function positive(value: string | null) {
  const n = Number(value);
  return value && Number.isFinite(n) && n > 0 ? n : null;
}

const list = (value: string | null) => (value ? value.split(",").filter(Boolean) : []);

export function parseFilters(params: URLSearchParams): Filters {
  const sort = params.get("sap-xep");
  return {
    kva: positive(params.get("kva")),
    conditions: list(params.get("tinh-trang")).filter(isConditionId),
    inputMin: positive(params.get("dien-ap")),
    series: list(params.get("dong")),
    priceFrom: positive(params.get("gia-tu")),
    priceTo: positive(params.get("gia-den")),
    inStock: params.get("con-hang") === "1",
    sort: sortOptions.find((o) => o.id === sort)?.id ?? "phu-hop",
  };
}

/** Ghi bộ lọc vào query, giữ nguyên tham số khác như gclid, utm_* */
export function writeFilters(filters: Filters, current: URLSearchParams) {
  const params = new URLSearchParams(current);
  const set = (key: string, value: string | number | null) =>
    value ? params.set(key, String(value)) : params.delete(key);
  set("kva", filters.kva);
  set("tinh-trang", filters.conditions.join(","));
  set("dien-ap", filters.inputMin);
  set("dong", filters.series.join(","));
  set("gia-tu", filters.priceFrom);
  set("gia-den", filters.priceTo);
  set("con-hang", filters.inStock ? 1 : null);
  set("sap-xep", filters.sort === "phu-hop" ? null : filters.sort);
  return params;
}

export function countActiveFilters(f: Filters) {
  return (
    f.conditions.length +
    f.series.length +
    (f.kva ? 1 : 0) +
    (f.inputMin ? 1 : 0) +
    (f.priceFrom || f.priceTo ? 1 : 0) +
    (f.inStock ? 1 : 0)
  );
}

export function applyFilters(items: ListingItem[], f: Filters) {
  const result = items.filter(
    (i) =>
      (f.kva === null || i.kva === f.kva) &&
      (f.conditions.length === 0 || f.conditions.includes(i.condition)) &&
      (f.inputMin === null || (i.inputMin !== null && i.inputMin <= f.inputMin)) &&
      (f.series.length === 0 || f.series.includes(i.series)) &&
      (f.priceFrom === null || i.price >= f.priceFrom) &&
      (f.priceTo === null || i.price <= f.priceTo) &&
      (!f.inStock || i.stock !== 0),
  );
  if (f.sort === "gia-tang") result.sort((a, b) => a.price - b.price);
  if (f.sort === "gia-giam") result.sort((a, b) => b.price - a.price);
  return result;
}

export interface Facets {
  kva: number[];
  conditions: { id: ConditionId; count: number }[];
  inputMins: number[];
  series: string[];
}

export function getFacets(items: ListingItem[], conditionOrder: ConditionId[]): Facets {
  const unique = <T,>(values: (T | null)[]) => [...new Set(values.filter((v): v is T => v !== null))];
  return {
    kva: unique(items.map((i) => i.kva)).sort((a, b) => a - b),
    conditions: conditionOrder
      .map((id) => ({ id, count: items.filter((i) => i.condition === id).length }))
      .filter((c) => c.count > 0),
    inputMins: unique(items.map((i) => i.inputMin)).sort((a, b) => b - a),
    series: unique(items.map((i) => i.series)).sort(),
  };
}

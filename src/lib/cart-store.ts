"use client";

import { useSyncExternalStore } from "react";
import type { CartItemInput } from "./types";

/** Giỏ hàng chỉ lưu SKU và số lượng; giá luôn lấy từ máy chủ qua /api/cart. */
const KEY = "lioa-cart";
const EMPTY: CartItemInput[] = [];
const listeners = new Set<() => void>();
let cache: { raw: string | null; items: CartItemInput[] } = { raw: null, items: EMPTY };

function isItem(value: unknown): value is CartItemInput {
  const item = value as CartItemInput | null;
  return typeof item?.sku === "string" && Number.isInteger(item.qty) && item.qty > 0;
}

function read(): CartItemInput[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return cache.items; // trình duyệt chặn localStorage: giữ giỏ trong bộ nhớ
  }
  if (raw === cache.raw) return cache.items;
  let items = EMPTY;
  try {
    const parsed: unknown = JSON.parse(raw ?? "[]");
    if (Array.isArray(parsed)) items = parsed.filter(isItem);
  } catch {
    // dữ liệu hỏng thì coi như giỏ trống
  }
  cache = { raw, items };
  return items;
}

function write(items: CartItemInput[]) {
  const raw = JSON.stringify(items);
  try {
    localStorage.setItem(KEY, raw);
    cache = { raw, items };
  } catch {
    cache = { raw: cache.raw, items };
  }
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  window.addEventListener("storage", notify);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", notify);
  };
}

/** Báo cửa hàng qua Telegram; lỗi mạng thì bỏ qua, không ảnh hưởng giỏ */
function reportAdded(sku: string, items: CartItemInput[]) {
  fetch("/api/cart/added", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sku, items, source: location.pathname }),
    keepalive: true,
  }).catch(() => {});
}

export const cart = {
  add(sku: string, qty = 1) {
    const items = read();
    const current = items.find((i) => i.sku === sku);
    const next = current
      ? items.map((i) => (i.sku === sku ? { sku, qty: Math.min(i.qty + qty, 99) } : i))
      : [...items, { sku, qty }];
    write(next);
    reportAdded(sku, next);
  },
  setQty(sku: string, qty: number) {
    write(qty < 1 ? read().filter((i) => i.sku !== sku) : read().map((i) => (i.sku === sku ? { sku, qty } : i)));
  },
  replace: write,
  clear: () => write([]),
};

/** `null` khi đang render trên máy chủ, tức là chưa biết giỏ có gì */
export function useCart(): CartItemInput[] | null {
  return useSyncExternalStore(subscribe, read, () => null);
}

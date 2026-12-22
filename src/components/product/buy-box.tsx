"use client";

import { useState } from "react";
import { CallLink, ZaloLink } from "@/components/ui/contact-links";
import { Icon } from "@/components/ui/icons";
import { shippingText, site, storeDirectionsUrl, vatText, warrantyText } from "@/content/site";
import { conditions } from "@/lib/conditions";
import { formatInputRange, formatKva, formatShortVnd, formatVnd } from "@/lib/format";
import { AddToCartButton } from "./add-to-cart-button";
import { Price } from "./price";
import { useVariant } from "./variant-context";

export function BuyBox() {
  const { product, variant, select } = useVariant();
  const [qty, setQty] = useState(1);
  const maxQty = variant.stock ?? 99;
  const soldOut = variant.stock === 0;
  const safeQty = Math.min(qty, Math.max(1, maxQty));
  const quick = [
    { label: "Công suất", value: product.kva && formatKva(product.kva) },
    { label: "Số pha", value: product.phase && `${product.phase} pha` },
    { label: "Điện áp vào", value: formatInputRange(product.inputMin, product.inputMax) },
  ].filter((q) => q.value);

  return (
    <div className="flex min-w-0 flex-col gap-4 lg:gap-5 lg:rounded-[24px] lg:border lg:border-line lg:bg-white lg:p-7 lg:shadow-card">
      <div className="flex flex-col gap-2">
        <h1 className="text-[22px] leading-[30px] font-extrabold md:text-[28px] md:leading-9 lg:text-[28px] lg:leading-[38px]">
          {product.headline}
        </h1>
        <div className="flex flex-wrap items-center gap-2.5 text-sm text-body">
          <span>
            Mã: <b className="text-ink">{product.model}</b>
          </span>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${
              soldOut ? "border-line-strong text-muted" : "border-success-200 text-success"
            }`}
          >
            {soldOut ? "Hết hàng" : variant.stock ? `Còn ${variant.stock} máy` : "Còn hàng"}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-linear-to-r from-action-100 to-action-50 px-4 py-3 lg:px-5">
        <Price
          price={variant.price}
          compareAt={variant.compareAtPrice}
          className="text-[28px] leading-9 lg:text-[36px] lg:leading-[44px]"
        />
        {variant.compareAtPrice !== null && variant.compareAtPrice > variant.price && (
          <span className="rounded-full bg-volt px-3 py-1 text-[13px] font-bold text-coal">
            Tiết kiệm {formatShortVnd(variant.compareAtPrice - variant.price)}
          </span>
        )}
        <span className="w-full text-[13px] text-body">
          {vatText} · {shippingText}
        </span>
      </div>

      {quick.length > 0 && (
        <dl className="grid grid-cols-3 divide-x divide-line rounded-2xl border border-line bg-white py-3 text-center">
          {quick.map((q) => (
            <div key={q.label} className="flex flex-col gap-0.5 px-1">
              <dt className="text-xs text-body">{q.label}</dt>
              <dd className="text-[15px] font-extrabold lg:text-lg">{q.value}</dd>
            </div>
          ))}
        </dl>
      )}

      <div role="group" aria-label="Tình trạng máy" className="flex flex-col gap-2">
        <span className="text-sm font-bold">Tình trạng máy</span>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
          {product.variants.map((v) => (
            <button
              key={v.sku}
              type="button"
              aria-pressed={v.sku === variant.sku}
              onClick={() => select(v.condition)}
              className="flex min-h-14 flex-col items-start justify-center rounded-xl border-[1.5px] border-line-strong bg-white px-3 py-2 text-left transition-colors hover:border-action aria-pressed:bg-action-50 aria-pressed:border-action aria-pressed:shadow-[inset_0_0_0_1px_var(--color-action)]"
            >
              <span className="text-sm font-bold">{conditions[v.condition].short}</span>
              <span className="text-[13px] text-body">{formatShortVnd(v.price)}</span>
            </button>
          ))}
        </div>
        <span className="text-sm text-body">{conditions[variant.condition].description}</span>
      </div>

      <div className="hidden flex-col gap-2.5 md:flex">
        <div className="grid grid-cols-2 gap-2.5">
          <CallLink placement="product_buybox" className="btn sheen h-14 btn-primary">
            <Icon name="phone" size={18} className="ring-phone shrink-0" />
            Gọi đặt hàng
          </CallLink>
          <ZaloLink placement="product_buybox" className="btn h-14 flex-col gap-0! btn-zalo leading-5">
            Chat Zalo
            <span className="text-xs font-medium">Xin video máy</span>
          </ZaloLink>
        </div>
        {!soldOut && (
          <div className="flex gap-2.5">
            <QtyStepper value={safeQty} max={maxQty} onChange={setQty} label={product.name} />
            <AddToCartButton
              sku={variant.sku}
              name={product.name}
              condition={variant.condition}
              price={variant.price}
              qty={safeQty}
              className="btn h-13 flex-1 btn-outline"
            >
              Thêm vào giỏ
            </AddToCartButton>
          </div>
        )}
      </div>

      <ul className="flex flex-col gap-2 rounded-[14px] border border-line bg-white p-4 text-[15px] leading-6 lg:hidden">
        {["Chạy tải thực tế trước khi giao", warrantyText, shippingText].map((text) => (
          <li key={text} className="flex gap-2.5">
            <Icon name="check" size={18} strokeWidth={3} className="mt-[3px] shrink-0 text-success" />
            {text}
          </li>
        ))}
      </ul>

      {variant.storeStock.length > 0 && (
        <div className="flex flex-col gap-1">
          <b className="text-sm">Có tại cửa hàng</b>
          {variant.storeStock.map(({ storeId, qty: count }) => {
            const store = site.stores.find((s) => s.id === storeId);
            return (
              store && (
                <div
                  key={storeId}
                  className="flex min-h-11 items-center justify-between gap-3 border-b border-line text-sm last:border-0"
                >
                  <span>
                    <b>{store.name}</b> · {store.shortAddress}
                  </span>
                  <span className="flex shrink-0 items-center gap-3">
                    <span className="font-semibold text-success">{count} máy</span>
                    <a
                      href={storeDirectionsUrl(store)}
                      target="_blank"
                      rel="noopener"
                      className="text-link underline"
                      aria-label={`Chỉ đường tới cửa hàng ${store.name}`}
                    >
                      Chỉ đường
                    </a>
                  </span>
                </div>
              )
            );
          })}
        </div>
      )}
      <span className="sr-only" role="status">
        {conditions[variant.condition].short}: {formatVnd(variant.price)}
      </span>
    </div>
  );
}

export function QtyStepper({
  value,
  max,
  onChange,
  label,
  allowZero = false,
}: {
  value: number;
  max: number;
  onChange: (value: number) => void;
  label: string;
  /** Cho giảm về 0 để xoá khỏi giỏ */
  allowZero?: boolean;
}) {
  const button = "size-11 text-xl font-bold disabled:text-line-strong";
  return (
    <div role="group" aria-label={`Số lượng ${label}`} className="inline-flex items-center rounded-xl border-[1.5px] border-line-strong bg-white">
      <button
        type="button"
        aria-label="Giảm"
        disabled={value <= (allowZero ? 0 : 1)}
        onClick={() => onChange(value - 1)}
        className={button}
      >
        −
      </button>
      <span className="min-w-7 text-center font-bold tabular-nums">{value}</span>
      <button type="button" aria-label="Tăng" disabled={value >= max} onClick={() => onChange(value + 1)} className={button}>
        +
      </button>
    </div>
  );
}

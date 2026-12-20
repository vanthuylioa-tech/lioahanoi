"use client";

/** "Giữ máy này": chọn sẵn máy trong form báo giá rồi đưa khách tới đó */
export function HoldButton({ sku, name }: { sku: string; name: string }) {
  return (
    <button
      type="button"
      aria-label={`Giữ máy ${name}`}
      onClick={() => {
        window.dispatchEvent(new CustomEvent("lioa:hold-product", { detail: sku }));
        const form = document.getElementById("bao-gia");
        form?.scrollIntoView();
        form?.querySelector<HTMLInputElement>("input[name=phone]")?.focus({ preventScroll: true });
      }}
      className="btn relative z-10 h-11 w-full rounded-[10px]! btn-volt px-2! text-sm"
    >
      Giữ máy này
    </button>
  );
}

"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/icons";
import { useCart } from "@/lib/cart-store";

export function CartButton({ className = "rounded-xl border-[1.5px] border-line" }: { className?: string }) {
  const count = (useCart() ?? []).reduce((sum, item) => sum + item.qty, 0);
  return (
    <Link
      href="/gio-hang"
      aria-label={`Giỏ hàng, ${count} sản phẩm`}
      className={`relative flex size-11 shrink-0 items-center justify-center text-action transition-colors hover:bg-action-50 ${className}`}
    >
      <Icon name="cart" />
      {count > 0 && (
        <span
          key={count}
          className="pop absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-action px-1 text-[11px] font-bold text-white"
        >
          {count}
        </span>
      )}
    </Link>
  );
}

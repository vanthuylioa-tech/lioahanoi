"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cart } from "@/lib/cart-store";
import { conditions } from "@/lib/conditions";
import { track } from "@/lib/tracking";
import type { ConditionId } from "@/lib/types";

export function AddToCartButton({
  sku,
  name,
  condition,
  price,
  qty = 1,
  className,
  ariaLabel,
  children,
}: {
  sku: string;
  name: string;
  condition: ConditionId;
  price: number;
  qty?: number;
  className?: string;
  ariaLabel?: string;
  children: ReactNode;
}) {
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!added) return;
    const timer = setTimeout(() => setAdded(false), 1800);
    return () => clearTimeout(timer);
  }, [added]);

  return (
    <>
      <button
        type="button"
        aria-label={ariaLabel}
        className={className}
        onClick={() => {
          cart.add(sku, qty);
          setAdded(true);
          track("add_to_cart", {
            ecommerce: {
              currency: "VND",
              value: price * qty,
              items: [
                { item_id: sku, item_name: name, item_variant: conditions[condition].short, price, quantity: qty },
              ],
            },
          });
        }}
      >
        {added ? "✓ Đã thêm" : children}
      </button>
      <span role="status" className="sr-only">
        {added ? `Đã thêm ${name} vào giỏ hàng` : ""}
      </span>
    </>
  );
}

"use client";

import { useSearchParams } from "next/navigation";
import { createContext, Suspense, use, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { isConditionId } from "@/lib/conditions";
import type { ConditionId, Product, Variant } from "@/lib/types";

interface VariantContextValue {
  product: Product;
  variant: Variant;
  select: (condition: ConditionId) => void;
}

const VariantContext = createContext<VariantContextValue | null>(null);

export function useVariant() {
  const value = use(VariantContext);
  if (!value) throw new Error("useVariant phải nằm trong VariantProvider");
  return value;
}

function UrlCondition({ onRead }: { onRead: (value: string | null) => void }) {
  const value = useSearchParams().get("tinh-trang");
  useEffect(() => onRead(value), [value, onRead]);
  return null;
}

/** Giữ tình trạng máy đang chọn, đồng bộ với ?tinh-trang= trên URL */
export function VariantProvider({ product, children }: { product: Product; children: ReactNode }) {
  const [condition, setCondition] = useState(product.variants[0].condition);

  const onRead = useCallback(
    (value: string | null) => {
      if (isConditionId(value) && product.variants.some((v) => v.condition === value)) setCondition(value);
    },
    [product],
  );

  const value = useMemo(
    () => ({
      product,
      variant: product.variants.find((v) => v.condition === condition) ?? product.variants[0],
      select: (next: ConditionId) => {
        setCondition(next);
        const params = new URLSearchParams(window.location.search);
        params.set("tinh-trang", next);
        window.history.replaceState(null, "", `?${params}`);
      },
    }),
    [product, condition],
  );

  return (
    <VariantContext value={value}>
      <Suspense fallback={null}>
        <UrlCondition onRead={onRead} />
      </Suspense>
      {children}
    </VariantContext>
  );
}

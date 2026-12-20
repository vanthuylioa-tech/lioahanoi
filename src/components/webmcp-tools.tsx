"use client";

import { useEffect } from "react";

/**
 * WebMCP: khai báo công cụ cho trợ lý AI chạy trong trình duyệt (navigator.modelContext).
 * Trình duyệt chưa hỗ trợ thì bỏ qua, không ảnh hưởng gì tới trang.
 */
interface ModelContextTool {
  name: string;
  description: string;
  inputSchema: object;
  annotations?: { readOnlyHint?: boolean };
  execute: (input: Record<string, unknown>) => Promise<{ content: { type: "text"; text: string }[] }>;
}
interface ModelContext {
  registerTool: (tool: ModelContextTool) => unknown;
  unregisterTool?: (name: string) => void;
}

const asText = (value: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(value) }] });

async function getJson(url: string) {
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  const body = (await res.json()) as { ok: boolean; data?: unknown; error?: string };
  return body.ok ? body.data : { error: body.error ?? `HTTP ${res.status}` };
}

const tools: ModelContextTool[] = [
  {
    name: "search_products",
    description:
      'Tìm ổn áp, biến áp đang bán theo model hoặc công suất (ví dụ "DRI 10kVA"). Trả về tên, giá VND, tình trạng, tồn kho và link.',
    inputSchema: {
      type: "object",
      properties: { query: { type: "string", description: "Từ khoá: model, dòng máy hoặc công suất" } },
      required: ["query"],
    },
    annotations: { readOnlyHint: true },
    execute: async ({ query }) => {
      const items = (await getJson(`/api/products?q=${encodeURIComponent(String(query ?? ""))}`)) as unknown;
      if (!Array.isArray(items)) return asText(items);
      return asText(
        items.slice(0, 30).map(({ name, price, compareAtPrice, condition, stock, href }) => ({
          name,
          price,
          compareAtPrice,
          condition,
          inStock: stock !== 0,
          url: new URL(href, location.origin).toString(),
        })),
      );
    },
  },
  {
    name: "get_product",
    description: "Xem thông số và giá từng tình trạng máy của một sản phẩm, theo slug trong link /san-pham/<slug>.",
    inputSchema: {
      type: "object",
      properties: { slug: { type: "string", description: "Slug sản phẩm" } },
      required: ["slug"],
    },
    annotations: { readOnlyHint: true },
    execute: async ({ slug }) => asText(await getJson(`/api/products/${encodeURIComponent(String(slug ?? ""))}`)),
  },
];

export function WebMcpTools() {
  useEffect(() => {
    const mc = (navigator as Navigator & { modelContext?: ModelContext }).modelContext;
    if (!mc?.registerTool) return;
    const registered: string[] = [];
    for (const tool of tools) {
      try {
        mc.registerTool(tool);
        registered.push(tool.name);
      } catch {
        // Đã khai báo từ lần render trước (Fast Refresh) hoặc API khác bản: bỏ qua
      }
    }
    return () => registered.forEach((name) => mc.unregisterTool?.(name));
  }, []);
  return null;
}

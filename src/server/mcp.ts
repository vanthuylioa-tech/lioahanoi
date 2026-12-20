import "server-only";
import { categories } from "@/content/categories";
import { site } from "@/content/site";
import { getCategoryListing, getProduct, searchListing } from "./catalog";
import { productLine } from "./agent-docs";

/** Máy chủ MCP chỉ đọc (Streamable HTTP, không phiên): cho trợ lý AI tra máy và giá */

export const MCP_SERVER = { name: "lioa-chinh-hang", title: site.name, version: "1.0.0" };
const PROTOCOL_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];

const text = (value: string) => ({ content: [{ type: "text", text: value }] });
const abs = (path: string) => new URL(path, site.url).toString();

export const MCP_TOOLS = [
  {
    name: "search_products",
    title: "Tìm ổn áp, biến áp",
    description: `Tìm máy đang bán tại ${site.name} theo model, dòng hoặc công suất (ví dụ "DRI 10kVA", "3 pha 60kVA"). Trả về tên, giá VND, tình trạng và link.`,
    inputSchema: {
      type: "object",
      properties: { query: { type: "string", description: "Từ khoá: model, dòng máy hoặc công suất" } },
      required: ["query"],
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "list_category",
    title: "Liệt kê máy theo danh mục",
    description: "Liệt kê mọi máy trong một danh mục, kèm giá VND.",
    inputSchema: {
      type: "object",
      properties: {
        category: { type: "string", enum: categories.map((c) => c.slug), description: "Mã danh mục" },
      },
      required: ["category"],
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "get_product",
    title: "Chi tiết sản phẩm",
    description: "Thông số, giá từng tình trạng máy và mô tả của một sản phẩm, theo slug trong link /san-pham/<slug>.",
    inputSchema: {
      type: "object",
      properties: { slug: { type: "string", description: "Slug sản phẩm, ví dụ on-ap-lioa-dri-10000-ii" } },
      required: ["slug"],
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
];

async function callTool(name: string, args: Record<string, unknown>) {
  const str = (key: string) => (typeof args[key] === "string" ? (args[key] as string).trim() : "");
  if (name === "search_products") {
    const query = str("query");
    if (!query) return { ...text("Thiếu từ khoá tìm kiếm."), isError: true };
    const items = (await searchListing(query)).slice(0, 30);
    return text(items.length ? items.map(productLine).join("\n") : `Không thấy máy khớp "${query}". Gọi hotline ${site.hotline.display} để được tư vấn.`);
  }
  if (name === "list_category") {
    const items = await getCategoryListing(str("category"));
    return items.length ? text(items.map(productLine).join("\n")) : { ...text("Danh mục không có máy hoặc không tồn tại."), isError: true };
  }
  if (name === "get_product") {
    const product = await getProduct(str("slug"));
    if (!product) return { ...text("Không tìm thấy sản phẩm."), isError: true };
    const specs: [string, string | number | null][] = [
      ["Model", product.model],
      ["Hãng", product.brand],
      ["Công suất (kVA)", product.kva],
      ["Số pha", product.phase],
      ["Điện áp vào", product.inputMin && product.inputMax ? `${product.inputMin}–${product.inputMax}V` : null],
      ["Điện áp ra", product.output],
      ["Kích thước", product.dimensions],
      ["Khối lượng (kg)", product.weightKg],
    ];
    return text(
      [
        `# ${product.name}`,
        abs(`/san-pham/${product.slug}`),
        "",
        product.headline,
        "",
        ...specs.filter(([, v]) => v != null && v !== "").map(([k, v]) => `- ${k}: ${v}`),
        "",
        "## Giá",
        ...product.variants.map(
          (v) => `- ${v.sku}: ${v.price.toLocaleString("vi-VN")} VND${v.stock === 0 ? " (hết hàng)" : ""}`,
        ),
        "",
        product.description,
      ].join("\n"),
    );
  }
  return null;
}

type JsonRpc = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Record<string, unknown> };

/** Trả kết quả JSON-RPC; null khi là thông báo (không có id) */
export async function handleMcp(message: JsonRpc) {
  const reply = (result: unknown) => ({ jsonrpc: "2.0", id: message.id ?? null, result });
  const error = (code: number, msg: string) => ({ jsonrpc: "2.0", id: message.id ?? null, error: { code, message: msg } });
  if (message.jsonrpc !== "2.0" || typeof message.method !== "string") return error(-32600, "Invalid Request");
  if (message.id === undefined) return null;

  switch (message.method) {
    case "initialize": {
      const asked = message.params?.protocolVersion;
      return reply({
        protocolVersion: typeof asked === "string" && PROTOCOL_VERSIONS.includes(asked) ? asked : PROTOCOL_VERSIONS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: MCP_SERVER,
        instructions: `Tra cứu ổn áp, biến áp và giá tại ${site.name} (${site.url}). Giá bằng VND. Đặt hàng qua hotline ${site.hotline.display} hoặc trên web.`,
      });
    }
    case "ping":
      return reply({});
    case "tools/list":
      return reply({ tools: MCP_TOOLS });
    case "tools/call": {
      const name = String(message.params?.name ?? "");
      const args = (message.params?.arguments ?? {}) as Record<string, unknown>;
      const result = await callTool(name, args);
      return result ? reply(result) : error(-32602, `Unknown tool: ${name}`);
    }
    default:
      return error(-32601, `Method not found: ${message.method}`);
  }
}

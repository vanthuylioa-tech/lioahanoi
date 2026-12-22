import { isRateLimited } from "@/server/http";
import { handleMcp } from "@/server/mcp";

/** Máy chủ MCP (Streamable HTTP, không phiên, chỉ đọc): xem src/server/mcp.ts */
export const dynamic = "force-dynamic";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version",
};

/** Mỗi lệnh tra cứu đọc cả danh sách máy từ MySQL nên không nhận lô quá lớn */
const MAX_BATCH = 20;

const refuse = (status: number, code: number, message: string) =>
  Response.json({ jsonrpc: "2.0", id: null, error: { code, message } }, { status, headers: cors });

export function OPTIONS() {
  return new Response(null, { status: 204, headers: cors });
}

/** Không mở luồng SSE do máy chủ đẩy */
export function GET() {
  return new Response(null, { status: 405, headers: { ...cors, Allow: "POST, OPTIONS" } });
}

export async function POST(request: Request) {
  if (isRateLimited(request, "mcp", 300)) return refuse(429, -32000, "Too many requests");
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return refuse(400, -32700, "Parse error");
  }
  const messages = Array.isArray(body) ? body : [body];
  if (messages.length === 0 || messages.length > MAX_BATCH) return refuse(400, -32600, "Invalid Request");
  const replies = (await Promise.all(messages.map((m) => handleMcp(m ?? {})))).filter((r) => r !== null);
  if (replies.length === 0) return new Response(null, { status: 202, headers: cors });
  return Response.json(Array.isArray(body) ? replies : replies[0], { headers: cors });
}

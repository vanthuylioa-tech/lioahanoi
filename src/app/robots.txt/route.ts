import { site } from "@/content/site";

/**
 * Viết tay thay cho robots.ts vì MetadataRoute.Robots không có dòng Content-Signal.
 * Content-Signal: cho tìm kiếm và cho trợ lý AI đọc để trả lời khách, không cho lấy làm dữ liệu huấn luyện.
 */
export function GET() {
  const body = [
    "User-agent: *",
    "Content-Signal: search=yes, ai-input=yes, ai-train=no",
    "Allow: /",
    "Allow: /api/mcp",
    "Disallow: /api/",
    "Disallow: /quan-tri",
    "",
    `Sitemap: ${site.url}/sitemap.xml`,
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

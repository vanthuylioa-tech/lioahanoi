import { markdownResponse, siteMarkdown } from "@/server/agent-docs";

/** Trang chủ dạng Markdown: middleware chuyển "/" về đây khi trình gửi Accept: text/markdown */
export const dynamic = "force-dynamic";

export async function GET() {
  return markdownResponse(await siteMarkdown(), "text/markdown");
}

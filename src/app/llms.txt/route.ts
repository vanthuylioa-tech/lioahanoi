import { markdownResponse, siteMarkdown } from "@/server/agent-docs";

/** Đọc MySQL mỗi lần mở: máy build không nối được MySQL nên không dựng sẵn được */
export const dynamic = "force-dynamic";

export async function GET() {
  return markdownResponse(await siteMarkdown(), "text/plain");
}

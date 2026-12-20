import { buildMerchantFeed } from "@/lib/merchant-feed";
import { db } from "@/server/repositories";

/** Đọc MySQL mỗi lần mở: máy build không nối được MySQL nên không dựng sẵn được */
export const dynamic = "force-dynamic";

export async function GET() {
  return new Response(buildMerchantFeed(await db.catalog.listProducts()), {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}

import type { NextRequest } from "next/server";
import { getCategoryListing, getListing, searchListing } from "@/server/catalog";
import { ok } from "@/server/http";

/** GET /api/products?danh-muc=on-ap-lioa-1-pha  hoặc  ?q=dri 10kva */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const query = searchParams.get("q");
  const category = searchParams.get("danh-muc");
  if (query) return ok(await searchListing(query));
  if (category) return ok(await getCategoryListing(category));
  return ok(await getListing());
}

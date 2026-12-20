import { getProduct } from "@/server/catalog";
import { fail, ok } from "@/server/http";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const product = await getProduct((await params).slug);
  return product ? ok(product) : fail(404, "Không tìm thấy sản phẩm");
}

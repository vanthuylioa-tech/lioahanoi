import { cartSchema } from "@/lib/schemas";
import { priceCart } from "@/server/cart";
import { ok, parseBody } from "@/server/http";

/** POST /api/cart — tính lại giá và tồn kho cho giỏ hàng lưu trên trình duyệt */
export async function POST(request: Request) {
  const { data, response } = await parseBody(request, cartSchema);
  if (response) return response;
  return ok(await priceCart(data.items, data.coupon));
}

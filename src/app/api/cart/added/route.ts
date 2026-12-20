import { cartAddedSchema } from "@/lib/schemas";
import { priceCart } from "@/server/cart";
import { isRateLimited, ok, parseBody } from "@/server/http";
import { after } from "next/server";
import { cartAddedMessage, notifyStaff } from "@/server/notify";

/** POST /api/cart/added — báo Telegram khi khách bấm "Thêm vào giỏ". Tên và giá lấy từ máy chủ. */
export async function POST(request: Request) {
  // Một khách bấm liên tục hoặc bot thì im lặng bỏ qua, không làm phiền nhóm Telegram
  if (isRateLimited(request, "cart-added", 15)) return ok({ sent: false });
  const { data, response } = await parseBody(request, cartAddedSchema);
  if (response) return response;

  const cart = await priceCart(data.items);
  if (!cart.lines.some((l) => l.sku === data.sku)) return ok({ sent: false });
  after(() => notifyStaff(cartAddedMessage(data.sku, cart, data.source), { telegramOnly: true }));
  return ok({ sent: true });
}

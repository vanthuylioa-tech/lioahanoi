import { randomInt } from "node:crypto";
import { orderSchema } from "@/lib/schemas";
import type { Order } from "@/lib/types";
import { priceCart } from "@/server/cart";
import { fail, isRateLimited, ok, parseBody } from "@/server/http";
import { after } from "next/server";
import { notifyStaff, orderMessage } from "@/server/notify";
import { db, StockConflictError } from "@/server/repositories";

/** Bỏ các ký tự dễ đọc nhầm qua điện thoại (0/O, 1/I/L) */
const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

function createOrderCode(now: Date) {
  const day = now.toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).slice(2).replaceAll("-", "");
  const suffix = Array.from({ length: 5 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");
  return `NL${day}${suffix}`;
}

export async function POST(request: Request) {
  if (isRateLimited(request, "orders")) {
    return fail(429, "Bạn gửi quá nhiều lần. Vui lòng thử lại sau ít phút hoặc gọi hotline.");
  }
  const { data, response } = await parseBody(request, orderSchema);
  if (response) return response;

  const cart = await priceCart(data.items, data.coupon);
  if (cart.unavailable.length || cart.adjusted.length || cart.total !== data.expectedTotal) {
    return fail(409, "Giá hoặc tồn kho vừa thay đổi. Vui lòng xem lại giỏ hàng rồi đặt lại.", { cart });
  }

  const now = new Date();
  const order: Order = {
    code: createOrderCode(now),
    createdAt: now.toISOString(),
    customer: {
      name: data.name,
      phone: data.phone,
      address: data.address,
      province: data.province,
      note: data.note,
    },
    fulfilment: { method: data.method, storeId: data.method === "pickup" ? data.storeId : null },
    payment: data.payment,
    invoice: data.invoice,
    lines: cart.lines.map(({ sku, name, qty, unitPrice }) => ({ sku, name, qty, unitPrice })),
    subtotal: cart.subtotal,
    discount: cart.discount,
    coupon: cart.coupon,
    total: cart.total,
  };

  try {
    await db.orders.create(order);
  } catch (error) {
    if (error instanceof StockConflictError) {
      // Khách khác vừa mua hết máy này giữa lúc tính giá và lúc lưu
      return fail(409, "Giá hoặc tồn kho vừa thay đổi. Vui lòng xem lại giỏ hàng rồi đặt lại.", {
        cart: await priceCart(data.items, data.coupon),
      });
    }
    console.error("Không lưu được đơn hàng", error);
    return fail(500, "Chưa gửi được đơn hàng. Vui lòng thử lại hoặc gọi hotline để đặt.");
  }
  after(() => notifyStaff(orderMessage(order)));
  return ok({ code: order.code, total: order.total, payment: order.payment }, 201);
}

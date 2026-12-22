import "server-only";
import nodemailer from "nodemailer";
import { site } from "@/content/site";
import { formatVnd } from "@/lib/format";
import type { Order, PricedCart, QuoteRequest } from "@/lib/types";
import { sendTelegramMessage, telegramToken } from "./telegram";

/**
 * Báo cho cửa hàng khi có đơn hoặc yêu cầu báo giá mới. Cấu hình kênh nào thì gửi kênh đó:
 *
 *  Email (ví dụ hộp thư Hostinger):
 *    SMTP_HOST=smtp.hostinger.com  SMTP_PORT=465  SMTP_USER=don@lioahanoi.com  SMTP_PASS=...
 *    NOTIFY_EMAIL_TO=a@gmail.com,b@gmail.com
 *  Telegram (báo tức thì trên điện thoại), vào nhóm đơn hàng của web này:
 *    TELEGRAM_BOT_TOKEN=...  TELEGRAM_CHAT_ID=...
 *
 * Không cấu hình gì thì chỉ ghi log. Lỗi gửi không làm hỏng đơn: đơn đã lưu trước đó.
 */

const STORE_NAMES = Object.fromEntries(site.stores.map((s) => [s.id, s.name]));
const QUOTE_KINDS = { "bao-gia": "Báo giá", "goi-lai": "Gọi lại", "thu-mua": "Thu mua máy cũ", "sua-chua": "Sửa chữa ổn áp" } as const;

export function orderMessage(order: Order) {
  const c = order.customer;
  const where =
    order.fulfilment.method === "pickup"
      ? `Nhận tại cửa hàng ${STORE_NAMES[order.fulfilment.storeId ?? ""] ?? order.fulfilment.storeId}`
      : `Giao tới: ${c.address}, ${c.province}`;
  return {
    subject: `Đơn mới ${order.code} · ${formatVnd(order.total)} · ${c.name}`,
    text: [
      `Đơn ${order.code}`,
      `Khách: ${c.name} · ${c.phone}`,
      where,
      `Thanh toán: ${order.payment === "bank" ? "Chuyển khoản" : "Tiền mặt khi nhận"}`,
      ...order.lines.map((l) => `- ${l.qty} × ${l.name} (${l.sku}) · ${formatVnd(l.unitPrice * l.qty)}`),
      order.discount ? `Giảm giá ${order.coupon}: -${formatVnd(order.discount)}` : null,
      `Tổng: ${formatVnd(order.total)}${site.priceIncludesVat ? "" : " (chưa gồm VAT)"}`,
      order.invoice ? `Xuất hoá đơn: ${order.invoice.companyName} · MST ${order.invoice.taxCode}` : null,
      c.note ? `Ghi chú: ${c.note}` : null,
      `${site.url}/quan-tri`,
    ]
      .filter(Boolean)
      .join("\n"),
  };
}

export function quoteMessage(quote: QuoteRequest) {
  return {
    subject: `${QUOTE_KINDS[quote.kind]} mới · ${quote.phone}${quote.name ? ` · ${quote.name}` : ""}`,
    text: [
      `${QUOTE_KINDS[quote.kind]}: ${quote.phone}${quote.name ? ` (${quote.name})` : ""}`,
      quote.phase && `Số pha: ${quote.phase}`,
      quote.capacity && `Công suất: ${quote.capacity}`,
      quote.province && `Tỉnh/thành: ${quote.province}`,
      quote.productSku && `Máy: ${quote.productSku}`,
      quote.note && `Ghi chú: ${quote.note}`,
      quote.source && `Từ trang: ${site.url}${quote.source}`,
      `${site.url}/quan-tri/bao-gia`,
    ]
      .filter(Boolean)
      .join("\n"),
  };
}

/** Khách chưa để lại số điện thoại: chỉ biết máy họ quan tâm và giỏ đang có gì */
export function cartAddedMessage(addedSku: string, cart: PricedCart, source: string | null) {
  const added = cart.lines.find((l) => l.sku === addedSku);
  return {
    subject: `🛒 Khách vừa thêm vào giỏ: ${added?.name ?? addedSku}`,
    text: [
      added && `Máy: ${added.name} (${added.sku}) · ${formatVnd(added.unitPrice)}`,
      `Giỏ hiện có ${cart.lines.reduce((n, l) => n + l.qty, 0)} máy · ${formatVnd(cart.total)}:`,
      ...cart.lines.map((l) => `- ${l.qty} × ${l.name} (${l.sku})`),
      source && `Từ trang: ${site.url}${source}`,
      "Khách chưa đặt hàng, chưa để lại số điện thoại.",
    ]
      .filter(Boolean)
      .join("\n"),
  };
}

async function sendEmail(subject: string, text: string) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, NOTIFY_EMAIL_TO } = process.env;
  if (!SMTP_HOST || !NOTIFY_EMAIL_TO) return false;
  const port = Number(SMTP_PORT || 465);
  const transport = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
  });
  await transport.sendMail({ from: `"${site.name}" <${SMTP_USER}>`, to: NOTIFY_EMAIL_TO, subject, text });
  return true;
}

async function sendTelegram(text: string) {
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!telegramToken() || !chatId) return false;
  await sendTelegramMessage(chatId, text);
  return true;
}

/** `telegramOnly`: tin nhỏ, nhiều (như thêm vào giỏ) không gửi email để khỏi đầy hộp thư */
export async function notifyStaff(
  { subject, text }: { subject: string; text: string },
  { telegramOnly = false } = {},
) {
  const results = await Promise.allSettled([
    telegramOnly ? Promise.resolve(false) : sendEmail(subject, text),
    sendTelegram(`${subject}\n\n${text}`),
  ]);
  for (const r of results) if (r.status === "rejected") console.error("Không gửi được thông báo", r.reason);
  if (!results.some((r) => r.status === "fulfilled" && r.value)) console.info(`[thông báo] ${subject}`);
}

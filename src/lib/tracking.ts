import { normalizePhone, toE164 } from "./phone";

/**
 * Đẩy sự kiện vào dataLayer cho GTM. Trong GTM, tạo trigger Custom Event trùng tên
 * rồi gắn với thẻ GA4 và Google Ads Conversion.
 */
export interface TrackingEvents {
  click_call: { placement: string };
  click_zalo: { placement: string };
  submit_quote: { form_kind: string; phone: string };
  open_assistant: { placement: string };
  ask_assistant: { answered_by: "shop" | "ai" };
  add_to_cart: { ecommerce: Ecommerce };
  purchase: { ecommerce: Ecommerce & { transaction_id: string }; phone: string };
}

interface Ecommerce {
  currency: "VND";
  value: number;
  items: { item_id: string; item_name: string; item_variant?: string; price: number; quantity: number }[];
}

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

export function track<E extends keyof TrackingEvents>(event: E, params: TrackingEvents[E]) {
  if (typeof window === "undefined") return;
  window.dataLayer ??= [];
  const { phone: rawPhone, ...rest } = params as { phone?: string } & Record<string, unknown>;
  const phone = rawPhone && normalizePhone(rawPhone);
  // GA4 khuyến nghị xoá ecommerce cũ để dữ liệu hai sự kiện không trộn vào nhau
  if ("ecommerce" in rest) window.dataLayer.push({ ecommerce: null });
  window.dataLayer.push({
    event,
    ...rest,
    // Enhanced Conversions: thẻ Google Ads tự băm SHA-256 trước khi gửi
    ...(phone && { user_data: { phone_number: toE164(phone) } }),
  });
}

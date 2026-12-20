/** Chuẩn hoá số điện thoại Việt Nam về dạng 0xxxxxxxxx; trả null nếu không hợp lệ. */
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/[\s.\-()]/g, "").replace(/^(\+84|0084|84(?=\d{9}$))/, "0");
  return /^0(?:[35789]\d{8}|2\d{9})$/.test(digits) ? digits : null;
}

/** 0988230699 → +84988230699 (định dạng Google Enhanced Conversions yêu cầu) */
export function toE164(phone: string) {
  return `+84${phone.slice(1)}`;
}

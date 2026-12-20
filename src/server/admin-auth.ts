import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

/**
 * Đăng nhập trang quản trị bằng một mật khẩu chung đặt ở biến ADMIN_PASSWORD (ít nhất 12 ký tự).
 * Phiên lưu trong cookie ký HMAC, hết hạn sau 7 ngày; đổi ADMIN_PASSWORD là mọi phiên cũ mất hiệu lực.
 */
const COOKIE = "lioa_admin";
const MAX_AGE = 7 * 24 * 3600;

function secret() {
  const password = process.env.ADMIN_PASSWORD;
  if (!password || password.length < 12) return null;
  return createHash("sha256").update(`lioa-admin-session:${password}`).digest();
}

export const adminEnabled = () => secret() !== null;

const sign = (key: Buffer, expires: number) => createHmac("sha256", key).update(String(expires)).digest("base64url");

function sameText(a: string, b: string) {
  const x = createHash("sha256").update(a).digest();
  const y = createHash("sha256").update(b).digest();
  return timingSafeEqual(x, y);
}

export async function isAdmin() {
  const key = secret();
  const value = (await cookies()).get(COOKIE)?.value;
  if (!key || !value) return false;
  const [expires, signature] = value.split(".");
  if (!signature || Number(expires) < Date.now() / 1000) return false;
  return sameText(signature, sign(key, Number(expires)));
}

/** Dùng ở trang: chưa đăng nhập thì chuyển sang trang đăng nhập */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/quan-tri/dang-nhap");
}

/** Dùng ở server action và API: chưa đăng nhập thì báo lỗi */
export async function assertAdmin() {
  if (!(await isAdmin())) throw new Error("Phiên đăng nhập đã hết. Vui lòng đăng nhập lại.");
}

const attempts = new Map<string, { count: number; resetAt: number }>();

/** Trả về thông báo lỗi, hoặc null khi đăng nhập được */
export async function login(password: string): Promise<string | null> {
  const key = secret();
  if (!key) return "Chưa đặt ADMIN_PASSWORD (ít nhất 12 ký tự) trong biến môi trường.";

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const now = Date.now();
  const entry = attempts.get(ip);
  if (entry && entry.resetAt > now && entry.count >= 8) return "Sai quá nhiều lần. Thử lại sau 15 phút.";

  if (!sameText(password, process.env.ADMIN_PASSWORD!)) {
    if (!entry || entry.resetAt < now) attempts.set(ip, { count: 1, resetAt: now + 15 * 60_000 });
    else entry.count += 1;
    return "Sai mật khẩu.";
  }
  attempts.delete(ip);
  const expires = Math.floor(now / 1000) + MAX_AGE;
  (await cookies()).set(COOKIE, `${expires}.${sign(key, expires)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
  return null;
}

export async function logout() {
  (await cookies()).delete(COOKIE);
}

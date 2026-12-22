import "server-only";
import { NextResponse } from "next/server";
import type { z } from "zod";

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ ok: true, data }, { status });
}

export function fail(status: number, error: string, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ ok: false, error, ...extra }, { status });
}

type Parsed<T> = { data: T; response?: undefined } | { data?: undefined; response: NextResponse };

export async function parseBody<S extends z.ZodType>(request: Request, schema: S): Promise<Parsed<z.output<S>>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { response: fail(400, "Dữ liệu gửi lên không hợp lệ") };
  }
  const result = schema.safeParse(body);
  if (result.success) return { data: result.data };
  const fieldErrors: Record<string, string> = {};
  for (const issue of result.error.issues) fieldErrors[issue.path.join(".")] ??= issue.message;
  return { response: fail(422, "Vui lòng kiểm tra lại thông tin", { fieldErrors }) };
}

const WINDOW_MS = 10 * 60_000;
const hits = new Map<string, { count: number; resetAt: number }>();

/**
 * IP của khách, dùng để đếm số lần gửi. Máy chủ Hostinger ghi IP thật vào CUỐI x-forwarded-for; các giá trị
 * đứng trước là do người gửi tự khai nên không được tin (đổi IP giả mỗi lần gửi là hết bị chặn).
 * Nếu sau này đặt CDN hay proxy phía trước thì giá trị cuối là IP của CDN: phải sửa lại hàm này.
 */
export function clientIp(headers: Pick<Headers, "get">) {
  return headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "unknown";
}

/**
 * Chặn gửi form dồn dập theo IP. Bộ đếm nằm trong RAM của từng tiến trình,
 * nên khi chạy nhiều máy chủ thì cần chuyển sang Redis hoặc chặn ở tầng proxy.
 */
export function isRateLimited(request: Request, bucket: string, limit = 10) {
  const key = `${bucket}:${clientIp(request.headers)}`;
  const now = Date.now();
  const entry = hits.get(key);
  if (!entry || entry.resetAt < now) {
    if (hits.size > 5000) for (const [k, v] of hits) if (v.resetAt < now) hits.delete(k);
    hits.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > limit;
}

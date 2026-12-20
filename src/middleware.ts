import { NextResponse, type NextRequest } from "next/server";
import { resolveOldUrl, WORDPRESS_PARAMS } from "@/lib/redirects";

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // www.lioahanoi.com → lioahanoi.com (mỗi tên miền giữ bản không www), để Google chỉ thấy một địa chỉ
  const host = request.headers.get("host") ?? "";
  if (host.startsWith("www.")) {
    return NextResponse.redirect(`https://${host.slice(4)}${pathname}${search}`, 301);
  }

  const target = resolveOldUrl(pathname, search);
  if (target) {
    const url = new URL(target, request.url);
    // Giữ gclid, utm_* của quảng cáo còn trỏ về link cũ; bỏ tham số riêng của WordPress
    request.nextUrl.searchParams.forEach((value, key) => {
      if (!url.searchParams.has(key) && !WORDPRESS_PARAMS.includes(key)) url.searchParams.set(key, value);
    });
    return NextResponse.redirect(url, 301);
  }

  // Thay cho redirect 308 mặc định của Next, để link cũ có "/" cuối chỉ chuyển hướng một lần
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return NextResponse.redirect(new URL(`/${pathname.replace(/^\/+|\/+$/g, "")}${search}`, request.url), 301);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/((?!api|_next).*)"] };

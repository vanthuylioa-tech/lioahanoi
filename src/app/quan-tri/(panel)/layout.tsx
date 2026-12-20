import Link from "next/link";
import type { ReactNode } from "react";
import { requireAdmin } from "@/server/admin-auth";
import { db } from "@/server/repositories";
import { logoutAction } from "../actions";

const NAV = [
  ["/quan-tri", "Đơn hàng"],
  ["/quan-tri/bao-gia", "Báo giá"],
  ["/quan-tri/telegram", "Nhóm viết bài"],
  ["/quan-tri/san-pham", "Sản phẩm"],
  ["/quan-tri/banner", "Banner"],
  ["/quan-tri/thu-vien", "Thư viện file"],
] as const;

export default async function PanelLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return (
    <>
      <header className="sticky top-0 z-20 border-b border-line bg-white">
        <nav className="mx-auto flex max-w-[1280px] items-center gap-1 overflow-x-auto px-4 py-2 text-sm font-semibold">
          <b className="mr-3 whitespace-nowrap text-coal">LIOA · Quản trị</b>
          {NAV.map(([href, label]) => (
            <Link key={href} href={href} className="rounded-lg px-3 py-2 whitespace-nowrap hover:bg-mist">
              {label}
            </Link>
          ))}
          <Link href="/" target="_blank" className="ml-auto rounded-lg px-3 py-2 whitespace-nowrap text-link">
            Xem web ↗
          </Link>
          <form action={logoutAction}>
            <button className="rounded-lg px-3 py-2 whitespace-nowrap text-body">Đăng xuất</button>
          </form>
        </nav>
      </header>
      {!db.admin.writable && (
        <p className="mx-auto mt-4 max-w-[1280px] rounded-xl bg-volt-50 px-4 py-3 text-sm text-volt-800">
          Web chưa nối MySQL: chưa có sản phẩm, đơn đọc từ thư mục .data/, chỉ xem được, chưa sửa được.
          Thêm DATABASE_URL vào biến môi trường để bật.
        </p>
      )}
      <main className="mx-auto flex max-w-[1280px] flex-col gap-5 px-4 py-6">{children}</main>
    </>
  );
}

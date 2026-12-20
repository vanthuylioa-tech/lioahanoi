import { redirect } from "next/navigation";
import { site } from "@/content/site";
import { adminEnabled, isAdmin } from "@/server/admin-auth";
import { LoginForm } from "./login-form";

export const metadata = { title: "Đăng nhập" };

export default async function LoginPage() {
  if (await isAdmin()) redirect("/quan-tri");
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-5 px-5">
      <h1 className="text-2xl font-extrabold">Quản trị {site.name}</h1>
      {adminEnabled() ? (
        <LoginForm />
      ) : (
        <p className="rounded-xl bg-volt-50 p-4 text-[15px] text-volt-800">
          Chưa bật trang quản trị. Thêm biến môi trường <b>ADMIN_PASSWORD</b> (ít nhất 12 ký tự) rồi khởi động lại web.
        </p>
      )}
    </main>
  );
}

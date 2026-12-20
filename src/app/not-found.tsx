import Link from "next/link";
import { StabilizerArt } from "@/components/home/hero-art";
import { ShopShell } from "@/components/layout/shop-shell";

export default function NotFound() {
  return (
    <ShopShell>
      <main className="container-page flex flex-col items-center gap-4 py-12 text-center lg:py-16">
        <span className="panel-brand w-full max-w-[420px] rounded-[32px] p-6">
          <StabilizerArt />
        </span>
        <h1 className="text-3xl font-extrabold">Không tìm thấy trang</h1>
        <p className="text-body">Máy này có thể đã bán hoặc đường dẫn đã đổi.</p>
        <Link href="/on-ap-lioa-1-pha" className="btn h-12 btn-primary">Xem máy đang có</Link>
      </main>
    </ShopShell>
  );
}

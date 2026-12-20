import type { Metadata } from "next";
import { CapacityCalculator } from "@/components/forms/capacity-calculator";
import { StabilizerArt } from "@/components/home/hero-art";
import { SimplePage } from "@/components/layout/simple-page";
import { getCategoryListing } from "@/server/catalog";

/** Đọc MySQL mỗi lần mở: máy build không nối được MySQL nên không dựng sẵn được */
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Tính công suất ổn áp cho gia đình",
  description: "Chọn thiết bị đang dùng để biết nên mua ổn áp bao nhiêu kVA.",
  alternates: { canonical: "/chon-cong-suat" },
};

export default async function CapacityPage() {
  const items = await getCategoryListing("on-ap-lioa-1-pha");
  const available = [...new Set(items.filter((i) => i.stock !== 0).flatMap((i) => i.kva ?? []))];
  return (
    <SimplePage
      title="Chọn công suất ổn áp"
      href="/chon-cong-suat"
      art={<StabilizerArt />}
      intro="Công suất ghi là mức tham khảo. Công thức: tải thường × 1,5, thiết bị có động cơ × 2. Với nhà xưởng 3 pha, hãy nhờ kỹ thuật viên khảo sát."
    >
      <CapacityCalculator availableKva={available} />
    </SimplePage>
  );
}

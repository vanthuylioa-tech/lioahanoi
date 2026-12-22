import type { IconName } from "@/components/ui/icons";

export const categoryIcons: Record<string, IconName> = {
  "on-ap-lioa-1-pha": "onePhase",
  "on-ap-3-pha-kho": "threePhase",
  "on-ap-3-pha-ngam-dau": "oil",
  "bien-ap-ha-ap-3-pha": "transformer",
  "o-cam-day-cap": "socket",
  "gia-thanh-ly": "tag",
};

export const supportLinks = [
  { label: "Bảng giá", href: "/bang-gia" },
  { label: "Tư vấn chọn máy", href: "/tu-van" },
  { label: "Hướng dẫn chọn công suất", href: "/chon-cong-suat" },
  { label: "Chính sách bảo hành", href: "/chinh-sach/bao-hanh" },
  { label: "Giao hàng & lắp đặt", href: "/chinh-sach/giao-hang-lap-dat" },
  { label: "Sửa chữa ổn áp", href: "/sua-chua-on-ap" },
  { label: "Thu cũ đổi mới", href: "/thu-mua-may-cu" },
  { label: "Cửa hàng & liên hệ", href: "/cua-hang" },
];

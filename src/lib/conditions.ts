import type { ConditionId } from "./types";

interface ConditionInfo {
  label: string;
  short: string;
  badgeClass: string;
  description: string;
  /** schema.org itemCondition */
  schema: "https://schema.org/NewCondition" | "https://schema.org/UsedCondition";
  /** Google Merchant Center */
  merchant: "new" | "used";
}

/** Thang tình trạng thống nhất: Mới 100% → Siêu lướt 99% → Loại A → Loại B (web này chỉ bán hàng mới) */
export const conditions: Record<ConditionId, ConditionInfo> = {
  moi: {
    label: "Mới 100% · Chính hãng",
    short: "Mới 100%",
    badgeClass: "bg-link-50 text-link-800",
    description: "Nguyên đai nguyên kiện, chưa qua sử dụng",
    schema: "https://schema.org/NewCondition",
    merchant: "new",
  },
  "sieu-luot": {
    label: "Siêu lướt 99%",
    short: "Siêu lướt 99%",
    badgeClass: "bg-success-50 text-success-800",
    description: "Dùng rất ít, hình thức gần như mới",
    schema: "https://schema.org/UsedCondition",
    merchant: "used",
  },
  "loai-a": {
    label: "Đã qua sử dụng · Loại A",
    short: "Loại A",
    badgeClass: "bg-volt-50 text-volt-800",
    description: "Vỏ trầy nhẹ, vận hành như mới",
    schema: "https://schema.org/UsedCondition",
    merchant: "used",
  },
  "loai-b": {
    label: "Đã qua sử dụng · Loại B",
    short: "Loại B",
    badgeClass: "bg-mist-200 text-body",
    description: "Vỏ có dấu hiệu sử dụng rõ, vận hành tốt",
    schema: "https://schema.org/UsedCondition",
    merchant: "used",
  },
};

export const conditionIds = Object.keys(conditions) as ConditionId[];

export function isConditionId(value: string | null | undefined): value is ConditionId {
  return !!value && value in conditions;
}

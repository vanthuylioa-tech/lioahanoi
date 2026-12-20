import { conditions } from "@/lib/conditions";
import type { ConditionId } from "@/lib/types";

export function ConditionBadge({ condition, className = "" }: { condition: ConditionId; className?: string }) {
  const info = conditions[condition];
  return (
    <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold lg:text-xs ${info.badgeClass} ${className}`}>
      {info.short}
    </span>
  );
}

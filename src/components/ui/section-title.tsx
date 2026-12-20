import type { ReactNode } from "react";

/** Tiêu đề khối: vạch đỏ, dòng nhỏ phía trên, và liên kết bên phải nếu có */
export function SectionTitle({ eyebrow, children, action }: { eyebrow: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="flex flex-col gap-1.5">
        <span className="flex items-center gap-2 text-xs font-bold tracking-wide text-action uppercase lg:text-[13px]">
          <span className="h-[3px] w-7 rounded-full bg-action" />
          {eyebrow}
        </span>
        <h2 className="text-[22px] leading-[30px] font-extrabold lg:text-[30px] lg:leading-10">{children}</h2>
      </div>
      {action}
    </div>
  );
}

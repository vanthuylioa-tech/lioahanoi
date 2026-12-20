"use client";

import type { ReactNode } from "react";
import { track } from "@/lib/tracking";

export const OPEN_EVENT = "lioa:open-assistant";

/** Nút mở khung chat tư vấn, đặt ở đâu cũng được miễn trang có <Assistant /> */
export function OpenAssistant({ placement, className, children }: { placement: string; className?: string; children: ReactNode }) {
  return (
    <button
      type="button"
      className={className}
      aria-haspopup="dialog"
      onClick={() => {
        track("open_assistant", { placement });
        window.dispatchEvent(new Event(OPEN_EVENT));
      }}
    >
      {children}
    </button>
  );
}

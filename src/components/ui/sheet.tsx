"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "./icons";

/**
 * Bảng trượt dùng <dialog> gốc nên có sẵn khoá focus và phím Esc.
 * Mobile trượt từ dưới lên, tablet trượt từ cạnh `side`.
 */
export function Sheet({
  open,
  onClose,
  title,
  icon,
  side = "right",
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Hình cạnh tiêu đề */
  icon?: ReactNode;
  side?: "left" | "right";
  children: ReactNode;
  footer?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      aria-label={title}
      data-side={side}
      className={`fixed inset-x-0 top-auto bottom-0 m-0 max-h-[88dvh] w-full max-w-none rounded-t-[20px] bg-white text-ink backdrop:bg-coal/70 md:inset-y-0 md:h-dvh md:max-h-none md:w-[380px] md:rounded-none ${
        side === "right" ? "md:right-0 md:left-auto" : "md:right-auto md:left-0"
      }`}
    >
      <div className="flex max-h-[88dvh] flex-col md:h-full md:max-h-none">
        <div className="flex items-center justify-between px-5 pt-4 pb-3">
          <b className="flex items-center gap-2.5 text-lg">
            {icon}
            {title}
          </b>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="flex size-11 items-center justify-center rounded-[10px] border-[1.5px] border-line"
          >
            <Icon name="close" size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 pb-5">{children}</div>
        {footer && <div className="border-t border-line p-4">{footer}</div>}
      </div>
    </dialog>
  );
}

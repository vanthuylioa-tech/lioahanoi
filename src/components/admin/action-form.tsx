"use client";

import { useActionState, type ReactNode } from "react";
import type { ActionState } from "@/app/quan-tri/actions";

type Action = (state: ActionState, form: FormData) => Promise<ActionState>;

/** Form gọi server action, hiện "Đang lưu…" và thông báo kết quả ngay cạnh nút */
export function ActionForm({
  action,
  children,
  submitLabel = "Lưu",
  className = "",
  confirmText,
  danger = false,
}: {
  action: Action;
  children?: ReactNode;
  submitLabel?: string;
  className?: string;
  confirmText?: string;
  danger?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form
      action={formAction}
      className={className}
      onSubmit={(e) => {
        if (confirmText && !window.confirm(confirmText)) e.preventDefault();
      }}
    >
      {children}
      <span className="flex flex-wrap items-center gap-2">
        <button
          type="submit"
          disabled={pending}
          className={`h-9 rounded-lg px-3.5 text-sm font-bold text-white disabled:opacity-60 ${danger ? "bg-action" : "bg-coal"}`}
        >
          {pending ? "Đang lưu…" : submitLabel}
        </button>
        {state && (
          <span role="status" className={`text-sm ${state.ok ? "text-success" : "text-action"}`}>
            {state.message}
          </span>
        )}
      </span>
    </form>
  );
}

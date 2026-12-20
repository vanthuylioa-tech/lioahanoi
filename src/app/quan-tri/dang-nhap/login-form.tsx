"use client";

import { useActionState } from "react";
import { loginAction } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, null);
  return (
    <form action={action} className="flex flex-col gap-3 rounded-2xl bg-white p-5 shadow-card">
      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        Mật khẩu
        <input
          name="password"
          type="password"
          required
          autoFocus
          autoComplete="current-password"
          className="h-11 rounded-lg border border-line-strong px-3 text-base font-normal"
        />
      </label>
      {state && !state.ok && <p className="text-sm text-action">{state.message}</p>}
      <button disabled={pending} className="h-11 rounded-lg bg-coal font-bold text-white disabled:opacity-60">
        {pending ? "Đang vào…" : "Đăng nhập"}
      </button>
    </form>
  );
}

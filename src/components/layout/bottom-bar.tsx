"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * Thanh dính đáy trên mobile và tablet. Với `autoHide`, kéo xuống đọc thì thanh trượt đi cho thoáng,
 * kéo lên hoặc tới cuối trang thì hiện lại.
 */
export function BottomBar({ children, autoHide = false }: { children: ReactNode; autoHide?: boolean }) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (!autoHide) return;
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const atEnd = y + window.innerHeight > document.documentElement.scrollHeight - 120;
      if (y < 80 || atEnd) setHidden(false);
      else if (Math.abs(y - last) < 8) return;
      else setHidden(y > last);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [autoHide]);

  // Nút trợ lý nổi đọc cờ này để hạ xuống sát đáy khi thanh trượt đi (globals.css, .assistant-fab)
  useEffect(() => {
    document.documentElement.toggleAttribute("data-bar-hidden", hidden);
    return () => document.documentElement.removeAttribute("data-bar-hidden");
  }, [hidden]);

  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-3 pt-1.5 pb-[max(6px,env(safe-area-inset-bottom))] backdrop-blur-sm transition-transform duration-300 focus-within:translate-y-0 motion-reduce:transition-none md:px-8 lg:hidden ${hidden ? "translate-y-full" : ""}`}
    >
      {children}
    </div>
  );
}

"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Cho các khối có `data-reveal` hiện dần khi cuộn tới ("block": cả khối, "items": lần lượt từng con).
 * Chỉ ẩn những khối đang nằm dưới màn hình, nên phần nhìn thấy ngay không bị chớp và khi
 * JavaScript chưa chạy thì nội dung vẫn hiện đủ.
 */
export function RevealOnScroll() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          (entry.target as HTMLElement).dataset.seen = "true";
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -60px 0px" },
    );
    const waiting = [...document.querySelectorAll<HTMLElement>("[data-reveal]:not([data-seen])")].filter(
      (element) => element.getBoundingClientRect().top > window.innerHeight,
    );
    for (const element of waiting) {
      element.dataset.seen = "false";
      observer.observe(element);
    }
    return () => {
      observer.disconnect();
      for (const element of waiting) if (element.dataset.seen === "false") delete element.dataset.seen;
    };
  }, [pathname]);

  return null;
}

"use client";

import { Children, useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Icon } from "@/components/ui/icons";

const INTERVAL = 5000;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void) {
  const mq = window.matchMedia(REDUCED_MOTION);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/**
 * Banner đầu trang chủ: tự chuyển 5 giây/slide, dừng khi rê chuột, khi đang thao tác bàn phím
 * trong banner hoặc khi tab bị ẩn; vuốt được trên điện thoại. Người bật "giảm chuyển động"
 * thì không tự chuyển. Slide nào không hiển thị thì `inert` để Tab không nhảy vào link ẩn.
 */
export function HeroCarousel({ children, label = "Khuyến mãi nổi bật" }: { children: ReactNode; label?: string }) {
  const slides = Children.toArray(children);
  const count = slides.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduced = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  );
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);

  const go = useCallback((next: number) => setIndex(((next % count) + count) % count), [count]);

  useEffect(() => {
    if (count < 2 || paused || reduced) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") setIndex((i) => (i + 1) % count);
    }, INTERVAL);
    return () => window.clearInterval(timer);
  }, [count, paused, reduced, index]);

  if (count === 1) return <>{slides}</>;

  return (
    <section
      aria-roledescription="carousel"
      aria-label={label}
      className="relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(index + 1);
        if (e.key === "ArrowLeft") go(index - 1);
      }}
    >
      <div
        className="overflow-hidden rounded-[24px] touch-pan-y"
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse") drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
        }}
        onPointerUp={(e) => {
          const start = drag.current;
          drag.current = null;
          if (!start || start.id !== e.pointerId) return;
          const dx = e.clientX - start.x;
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - start.y)) go(index + (dx < 0 ? 1 : -1));
        }}
        onPointerCancel={() => (drag.current = null)}
      >
        <div
          className="flex transition-transform duration-500 ease-out motion-reduce:transition-none"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {slides.map((slide, i) => (
            <div
              key={i}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} / ${count}`}
              data-active={i === index}
              aria-hidden={i !== index}
              inert={i !== index}
              className="w-full shrink-0"
            >
              {slide}
            </div>
          ))}
        </div>
      </div>

      <button
        type="button"
        aria-label="Banner trước"
        onClick={() => go(index - 1)}
        className="absolute top-1/2 left-3 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-action shadow-card transition hover:scale-110 hover:bg-white lg:flex"
      >
        <Icon name="back" size={22} />
      </button>
      <button
        type="button"
        aria-label="Banner sau"
        onClick={() => go(index + 1)}
        className="absolute top-1/2 right-3 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-action shadow-card transition hover:scale-110 hover:bg-white lg:flex"
      >
        <Icon name="back" size={22} className="rotate-180" />
      </button>

      <div className="mt-3 flex justify-center gap-1">
        {slides.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Xem banner ${i + 1}`}
            aria-current={i === index}
            onClick={() => go(i)}
            className="group flex h-6 items-center px-1"
          >
            <span
              className={`block h-1.5 overflow-hidden rounded-full transition-all duration-300 ${i === index ? "w-9 bg-action/25" : "w-2.5 bg-line-strong group-hover:bg-muted"}`}
            >
              {i === index && (
                <span
                  key={String(paused)}
                  className={`block h-full rounded-full bg-action ${paused ? "" : "dot-fill"}`}
                  style={{ animationDuration: `${INTERVAL}ms` }}
                />
              )}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

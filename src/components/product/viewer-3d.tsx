"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Icon } from "@/components/ui/icons";
import type { Machine } from "@/lib/machine/types";
import type { Product } from "@/lib/types";
import { Machine3D } from "./machine-3d";

/**
 * Có file GLB thì dùng file đó, không thì dựng mô hình từ hồ sơ ngoại hình của máy (product.look, lưu trong MySQL).
 * Khi có ảnh 360° hoặc ảnh bên trong máy thì hiện thêm tab.
 */
export function Viewer3D({ product, machine, still }: { product: Product; machine: Machine; still: string | null }) {
  const panel = useRef<HTMLDivElement>(null);
  const modes = [
    { id: "3d", label: "Mô hình 3D" },
    product.spinFrames.length > 1 && { id: "360", label: "Ảnh 360°" },
    product.interiorImages.length > 0 && { id: "inside", label: "Bên trong máy" },
  ].filter((m): m is { id: string; label: string } => !!m);
  const [mode, setMode] = useState("3d");
  const interior = product.interiorImages[0];

  return (
    <div ref={panel} className="flex min-w-0 flex-col overflow-hidden rounded-[18px] border border-line bg-white">
      <div className="flex items-center gap-2 p-3">
        {modes.length > 1 ? (
          modes.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={mode === m.id}
              onClick={() => setMode(m.id)}
              className="h-10 rounded-full px-3.5 text-sm font-semibold aria-pressed:bg-action aria-pressed:text-white"
            >
              {m.label}
            </button>
          ))
        ) : (
          <b className="px-2 text-lg">Mô hình 3D</b>
        )}
        <button
          type="button"
          aria-label="Xem toàn màn hình"
          onClick={() =>
            document.fullscreenElement ? document.exitFullscreen() : panel.current?.requestFullscreen?.()
          }
          className="ml-auto flex size-11 items-center justify-center rounded-full text-body transition-colors hover:bg-mist-200"
        >
          <Icon name="expand" />
        </button>
      </div>
      <div className="relative min-h-[420px] flex-1 lg:min-h-[470px]">
        {mode === "3d" && product.model3d && <ModelViewer product={product} model={product.model3d} />}
        {mode === "360" && <SpinViewer frames={product.spinFrames} name={product.name} />}
        {mode === "inside" && interior && (
          <Image src={interior.src} alt={interior.alt} fill sizes="(min-width: 1024px) 600px, 100vw" className="object-contain" />
        )}
        {mode === "3d" && !product.model3d && <Machine3D data={machine} name={product.shortName} still={still} />}
      </div>
    </div>
  );
}

function ModelViewer({ product, model }: { product: Product; model: NonNullable<Product["model3d"]> }) {
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  useEffect(() => {
    // Thư viện nặng nên chỉ tải khi trang thật sự có mô hình
    import("@google/model-viewer").then(
      () => setState("ready"),
      () => setState("error"),
    );
  }, []);
  if (state !== "ready") {
    return (
      <Centered>{state === "loading" ? "Đang tải mô hình 3D…" : "Không tải được mô hình 3D. Vui lòng tải lại trang."}</Centered>
    );
  }
  return (
    <model-viewer
      src={model.glb}
      ios-src={model.usdz ?? undefined}
      alt={`Mô hình 3D ${product.name}`}
      ar
      camera-controls
      touch-action="pan-y"
      shadow-intensity="1"
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
    />
  );
}

/** Kéo ngang bằng chuột/ngón tay hoặc dùng phím mũi tên; báo về số bước dịch chuyển */
function useDrag(onMove: (dx: number, dy: number) => void) {
  const last = useRef<{ x: number; y: number } | null>(null);
  return {
    onPointerDown: (e: PointerEvent) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      last.current = { x: e.clientX, y: e.clientY };
    },
    onPointerMove: (e: PointerEvent) => {
      if (!last.current) return;
      onMove(e.clientX - last.current.x, e.clientY - last.current.y);
      last.current = { x: e.clientX, y: e.clientY };
    },
    onPointerUp: () => (last.current = null),
    onPointerCancel: () => (last.current = null),
    onKeyDown: (e: KeyboardEvent) => {
      const step = { ArrowLeft: -24, ArrowRight: 24 }[e.key];
      if (!step) return;
      e.preventDefault();
      onMove(step, 0);
    },
  };
}

function SpinViewer({ frames, name }: { frames: string[]; name: string }) {
  const [offset, setOffset] = useState(0);
  const drag = useDrag((dx) => setOffset((o) => o + dx));
  const index = ((Math.round(offset / 12) % frames.length) + frames.length) % frames.length;

  useEffect(() => {
    frames.forEach((src) => {
      new window.Image().src = src;
    });
  }, [frames]);

  return (
    <div
      {...drag}
      tabIndex={0}
      role="img"
      aria-label={`Ảnh xoay 360 độ ${name}. Kéo ngang hoặc dùng phím mũi tên để xoay.`}
      className="absolute inset-0 cursor-grab touch-pan-y select-none active:cursor-grabbing"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- đổi khung liên tục nên cần đúng file đã tải trước */}
      <img src={frames[index]} alt="" draggable={false} className="size-full object-contain" />
      <DragHint />
    </div>
  );
}

function DragHint() {
  return (
    <span className="pointer-events-none absolute right-4 bottom-3 flex items-center gap-1.5 rounded-full bg-coal/70 px-3 py-1.5 text-xs text-white">
      <Icon name="rotate" size={14} />
      Kéo để xoay
    </span>
  );
}

function Centered({ children }: { children: ReactNode }) {
  return <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-body">{children}</p>;
}

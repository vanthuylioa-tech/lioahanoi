"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icons";
import { sizeText, type Machine } from "@/lib/machine/types";

type View = "corner" | "front" | "side";
interface Controller {
  look: (view: View) => void;
  turn: (dx: number) => void;
  zoom: (factor: number) => void;
  showDims: (on: boolean) => void;
  dispose: () => void;
}

const VIEWS: { id: View; label: string; angle: [azimuth: number, elevation: number] }[] = [
  { id: "corner", label: "Nghiêng", angle: [0.46, 0.24] },
  { id: "front", label: "Trước", angle: [0, 0.07] },
  { id: "side", label: "Hông", angle: [1.36, 0.16] },
];

/** three.js nặng nên chỉ tải khi khung hình lại gần màn hình; trước đó hiện ảnh tĩnh của chính mô hình */
async function mount(host: HTMLElement, data: Machine): Promise<Controller> {
  const [THREE, { OrbitControls }, { createEnvironment, createRenderer, createStage }, { disposeTree, fitDistance, placeCamera }] =
    await Promise.all([
      import("three"),
      import("three/addons/controls/OrbitControls.js"),
      import("@/lib/machine/stage"),
      import("@/lib/machine/build"),
    ]);
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canvas = document.createElement("canvas");
  canvas.className = "absolute inset-0 size-full";
  const renderer = createRenderer(canvas);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const environment = createEnvironment(renderer);
  const stage = createStage(data, environment);
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 300);
  host.append(canvas);

  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(stage.target);
  controls.enablePan = false;
  controls.enableDamping = !calm;
  controls.minPolarAngle = 0.5;
  controls.maxPolarAngle = Math.PI / 2 - 0.02;
  canvas.style.touchAction = "pan-y"; // vuốt dọc vẫn cuộn được trang

  let withDims = true;
  let angle = VIEWS[0].angle;
  let fit = 1;
  let zoom = 1;
  let glide: { from: [number, number, number]; to: [number, number, number]; start: number } | null = null;
  let intro = calm ? 0 : performance.now();
  let raf = 0;
  stage.dims.setProgress(calm ? 1 : 0);

  const here = (): [number, number, number] => {
    const v = camera.position.clone().sub(stage.target);
    return [Math.atan2(v.x, v.z), Math.asin(v.y / v.length()), v.length()];
  };
  const refit = () => {
    fit = fitDistance(camera, stage.target, stage.points(withDims), angle[0], angle[1]);
    controls.minDistance = fit * 0.45;
    controls.maxDistance = fit * 1.5;
  };
  const tick = (now: number) => {
    raf = 0;
    let moving = false;
    if (intro) {
      const t = (now - intro) / 1500;
      stage.dims.setProgress(Math.min(1, t));
      if (t < 1) moving = true;
      else intro = 0;
    }
    if (glide) {
      const t = Math.min(1, (now - glide.start) / 600);
      const e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      const [a, el, d] = glide.from.map((v, i) => v + (glide!.to[i] - v) * e);
      placeCamera(camera, stage.target, d, a, el);
      if (t === 1) glide = null;
      moving = true;
    }
    if (controls.update()) moving = true;
    renderer.render(stage.scene, camera);
    if (moving) wake();
  };
  const wake = () => {
    if (!raf) raf = requestAnimationFrame(tick);
  };
  const goTo = (a: number, el: number, d: number) => {
    if (calm) placeCamera(camera, stage.target, d, a, el);
    else {
      const from = here();
      // Quay theo chiều ngắn nhất
      from[0] = a + ((((from[0] - a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
      glide = { from, to: [a, el, d], start: performance.now() };
    }
    wake();
  };

  let placed = false;
  const resize = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const [a, el] = placed ? here() : angle;
    refit();
    placeCamera(camera, stage.target, fit * zoom, a, el);
    placed = true;
    // Vẽ ngay trong khung này để không nháy trắng
    cancelAnimationFrame(raf);
    tick(performance.now());
  });
  resize.observe(host);

  // Bánh xe chuột chỉ phóng to khi toàn màn hình, để không chặn việc cuộn trang
  const onFullscreen = () => (controls.enableZoom = !!document.fullscreenElement);
  onFullscreen();
  document.addEventListener("fullscreenchange", onFullscreen);
  const onStart = () => (glide = null);
  controls.addEventListener("start", onStart);
  controls.addEventListener("change", wake);

  return {
    look(view) {
      angle = VIEWS.find((v) => v.id === view)!.angle;
      zoom = 1;
      refit();
      goTo(angle[0], angle[1], fit);
    },
    turn(dx) {
      const [a, el, d] = glide?.to ?? here();
      goTo(a - dx, el, d);
    },
    zoom(factor) {
      zoom = Math.min(1.4, Math.max(0.5, zoom * factor));
      const [a, el] = glide?.to ?? here();
      goTo(a, el, fit * zoom);
    },
    showDims(on) {
      withDims = on;
      stage.dims.group.visible = on;
      if (on && !calm) intro = performance.now();
      else stage.dims.setProgress(1);
      wake();
    },
    dispose() {
      cancelAnimationFrame(raf);
      resize.disconnect();
      document.removeEventListener("fullscreenchange", onFullscreen);
      controls.dispose();
      disposeTree(stage.scene);
      environment.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}

export function Machine3D({ data, name, still }: { data: Machine; name: string; still: string | null }) {
  const host = useRef<HTMLDivElement>(null);
  const controller = useRef<Controller | null>(null);
  const [state, setState] = useState<"waiting" | "ready" | "error">("waiting");
  const [view, setView] = useState<View | null>("corner");
  const [dims, setDims] = useState(true);
  const measured = data.known.w || data.known.d || data.known.h;
  const label = `Mô hình 3D ${name}${measured ? `: ${sizeText(data)}` : ""}`;

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let alive = true;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        mount(el, data).then(
          (c) => {
            if (!alive) return c.dispose();
            controller.current = c;
            setState("ready");
          },
          () => alive && setState("error"),
        );
      },
      { rootMargin: "300px" },
    );
    seen.observe(el);
    return () => {
      alive = false;
      seen.disconnect();
      controller.current?.dispose();
      controller.current = null;
    };
    // Chỉ dựng một lần cho mỗi sản phẩm; trang khác là component khác
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const chip =
    "h-9 rounded-full border border-line-strong bg-white/90 px-3 text-[13px] font-semibold transition-colors hover:border-action aria-pressed:border-action aria-pressed:bg-action aria-pressed:text-white";
  const round = "flex size-9 items-center justify-center rounded-full border border-line-strong bg-white/90 text-lg font-bold transition-colors hover:border-action";

  return (
    <div className="absolute inset-0 flex flex-col">
      <div
        ref={host}
        role="img"
        aria-label={`${label}. Kéo ngang hoặc dùng phím mũi tên để xoay.`}
        tabIndex={0}
        onPointerDown={() => setView(null)}
        onKeyDown={(e) => {
          const step = { ArrowLeft: -0.25, ArrowRight: 0.25 }[e.key];
          if (!step) return;
          e.preventDefault();
          setView(null);
          controller.current?.turn(step);
        }}
        className="relative min-h-0 flex-1 cursor-grab overflow-hidden bg-[radial-gradient(80%_70%_at_50%_45%,#fff_55%,var(--color-mist-200)_100%)] select-none active:cursor-grabbing"
      >
        {state !== "ready" &&
          (still ? (
            // eslint-disable-next-line @next/next/no-img-element -- ảnh đã nén sẵn đúng cỡ khung
            <img src={still} alt="" loading="lazy" className="absolute inset-0 size-full object-contain mix-blend-multiply" />
          ) : (
            <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-body">
              {state === "error" ? "Trình duyệt này không mở được mô hình 3D." : "Đang dựng mô hình 3D…"}
            </p>
          ))}
        {state === "ready" && (
          <div className="absolute top-2 right-3 flex flex-col gap-1.5">
            <button type="button" aria-label="Phóng to" onClick={() => controller.current?.zoom(0.8)} className={round}>
              +
            </button>
            <button type="button" aria-label="Thu nhỏ" onClick={() => controller.current?.zoom(1.25)} className={round}>
              −
            </button>
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1.5 border-t border-line p-3">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            aria-pressed={view === v.id}
            disabled={state !== "ready"}
            onClick={() => {
              setView(v.id);
              controller.current?.look(v.id);
            }}
            className={chip}
          >
            {v.label}
          </button>
        ))}
        {measured && (
          <button
            type="button"
            aria-pressed={dims}
            disabled={state !== "ready"}
            onClick={() => {
              controller.current?.showDims(!dims);
              setDims(!dims);
            }}
            className={chip}
          >
            Kích thước
          </button>
        )}
        <p className="w-full text-xs leading-5 text-muted">
          <Icon name="rotate" size={13} className="mr-1 inline align-[-2px]" />
          Kéo ngang để xoay. {data.look.note ?? "Mô hình vẽ theo ảnh chụp máy"}
          {measured ? "." : "; hỏi cửa hàng số đo chính xác trước khi kê chỗ."}
        </p>
      </div>
    </div>
  );
}

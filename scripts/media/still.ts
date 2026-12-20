import * as THREE from "three";
import { disposeTree, fitDistance, placeCamera } from "@/lib/machine/build";
import { machineOf } from "@/lib/machine/look";
import { createEnvironment, createRenderer, createStage } from "@/lib/machine/stage";
import type { Product } from "@/lib/types";

/** Ảnh tĩnh của mô hình: hiện ngay khi mở trang, trước khi khung 3D tải xong */
const renderer = createRenderer();
const environment = createEnvironment(renderer);

async function still(product: Product, o: { w: number; h: number; azimuth?: number; elevation?: number; type?: string }) {
  renderer.setPixelRatio(1);
  renderer.setSize(o.w * 2, o.h * 2, false);
  const stage = createStage(machineOf(product), environment);
  stage.dims.setProgress(1);
  const camera = new THREE.PerspectiveCamera(26, o.w / o.h, 0.1, 300);
  const az = o.azimuth ?? 0.46;
  const el = o.elevation ?? 0.24;
  placeCamera(camera, stage.target, fitDistance(camera, stage.target, stage.points(true), az, el), az, el);
  renderer.render(stage.scene, camera);
  const out = new OffscreenCanvas(o.w, o.h);
  const ctx = out.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, o.w, o.h);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(renderer.domElement, 0, 0, o.w, o.h);
  disposeTree(stage.scene);
  const blob = await out.convertToBlob({ type: o.type ?? "image/webp", quality: 0.86 });
  await fetch(`/save/${product.slug}.${(o.type ?? "image/webp").split("/")[1]}`, { method: "POST", body: blob });
}
Object.assign(window, { still });

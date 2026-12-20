import { BufferTarget, CanvasSource, Mp4OutputFormat, Output } from "mediabunny";
import * as THREE from "three";
import { site, storeAddress } from "@/content/site";
import { disposeTree, fitDistance, placeCamera } from "@/lib/machine/build";
import { machineOf } from "@/lib/machine/look";
import { roundRect } from "@/lib/machine/panel";
import { createEnvironment, createRenderer, createStage } from "@/lib/machine/stage";
import type { Look, Machine } from "@/lib/machine/types";
import { blocksToText } from "@/lib/content-text";
import type { Product } from "@/lib/types";

/**
 * Video giới thiệu dựng từ mô hình 3D, thông số và ảnh thật của sản phẩm. Không có giá, tình trạng hay
 * tồn kho vì những thứ đó đổi trong trang quản trị mà video thì không tự đổi theo.
 */
const W = 1280;
const H = 720;
const FPS = 24;
const RED = "#c9332f";
const INK = "#231a1c";
const BODY = "#57504f";
const BLUE = "#17509f";
const FONT = "'Be Vietnam Pro', Arial, sans-serif";

const renderer = createRenderer();
renderer.setPixelRatio(1.5);
renderer.setSize(W, H, false);
const environment = createEnvironment(renderer);
const canvas = document.createElement("canvas");
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext("2d", { alpha: false })!;
ctx.imageSmoothingQuality = "high";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => 1 - (1 - clamp(t)) ** 3;
const inOut = (t: number) => ((t = clamp(t)), t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function font(weight: number, size: number) {
  ctx.font = `${weight} ${size}px ${FONT}`;
}

/** Chữ trượt nhẹ vào; trả về chiều rộng */
function say(s: string, x: number, y: number, size: number, o: { weight?: number; color?: string; t?: number; align?: CanvasTextAlign; max?: number } = {}) {
  const k = ease((o.t ?? 1) / 0.5);
  let px = size;
  font(o.weight ?? 600, px);
  while (o.max && ctx.measureText(s).width > o.max && px > 16) font(o.weight ?? 600, --px);
  ctx.save();
  ctx.globalAlpha *= k;
  ctx.fillStyle = o.color ?? INK;
  ctx.textAlign = o.align ?? "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(s, x, y + (1 - k) * 18);
  ctx.restore();
  return ctx.measureText(s).width;
}

function tag(s: string, x: number, y: number, t = 1) {
  font(700, 21);
  const w = ctx.measureText(s).width + 36;
  const k = ease(t / 0.5);
  ctx.save();
  ctx.globalAlpha *= k;
  roundRect(ctx, x + w / 2, y, w, 42, 21);
  ctx.fillStyle = RED;
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(s, x + 18, y + 1);
  ctx.restore();
}

function backdrop() {
  ctx.fillStyle = "#faf7f6";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#f1ebe9";
  ctx.beginPath();
  ctx.ellipse(880, 660, 560, 190, 0, 0, Math.PI * 2);
  ctx.fill();
}

function footer(phone = true) {
  ctx.fillStyle = RED;
  ctx.fillRect(0, H - 8, W, 8);
  say(site.name, 64, H - 34, 20, { weight: 800, color: RED });
  if (phone) say(site.hotline.display, W - 64, H - 34, 20, { weight: 700, color: BODY, align: "right" });
}

/** Những gì nhìn thấy trên máy, lấy từ hồ sơ ngoại hình */
function features(look: Look): string[] {
  const list: string[] = [];
  if (look.shape === "fans") return ["Ba quạt tản nhiệt phía sau", "Cọc đấu dây ra ngoài, dễ đi dây", "Móc cẩu trên nóc, bánh xe dưới đáy"];
  if (look.meters?.startsWith("led")) list.push("Đồng hồ điện tử báo vôn, ampe");
  else if (look.meters) list.push("Đồng hồ kim báo vôn và ampe");
  if (look.breaker?.startsWith("dual")) list.push("Hai át: A.V.S và DIRECT");
  else if (look.breaker) list.push("Át bảo vệ ngay mặt trước");
  if (look.sockets) list.push("Ổ cắm 220V và 110V ngay mặt trước");
  if (look.wheels) list.push("Bánh xe đẩy dưới đáy");
  else if (look.top) list.push("Quai xách trên nóc");
  if (look.vents && list.length < 4) list.push("Khe gió thoát nhiệt phía trước");
  return list.slice(0, 4);
}

/** Dải điện vào: ưu tiên thông số, không có thì lấy câu trong bài giới thiệu */
function inputRange(p: Product): [number, number] | null {
  if (p.inputMin && p.inputMax) return [p.inputMin, p.inputMax];
  const m = /(\d{2,3})V đến (\d{3})V/.exec(blocksToText(p.body));
  return m ? [Number(m[1]), Number(m[2])] : null;
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

interface Scene {
  seconds: number;
  draw: (t: number, k: number) => void;
}

function scenes(p: Product, data: Machine, photos: HTMLImageElement[]) {
  const stage = createStage(data, environment);
  stage.dims.setProgress(0);
  const camera = new THREE.PerspectiveCamera(24, W / H, 0.1, 400);
  const points = stage.points(false);
  const measured = data.known.h || data.known.w || data.known.d;
  const dimPoints = stage.points(true);
  // Khung 3D nằm ở 58% bên phải; chừa lề trái cho chữ
  const shot = (az: number, el: number, dist: number, focusY = stage.target.y, shift = 0.21) => {
    const target = stage.target.clone();
    target.y = focusY;
    placeCamera(camera, target, dist, az, el);
    camera.setViewOffset(W, H, -W * shift, 0, W, H);
    renderer.render(stage.scene, camera);
    ctx.drawImage(renderer.domElement, 0, 0, W, H);
  };
  const narrow = new THREE.PerspectiveCamera(24, (W * 0.49) / (H * 0.86), 0.1, 400);
  const fit = (pts: THREE.Vector3[], az: number, el: number) => fitDistance(narrow, stage.target, pts, az, el, 1.16);
  const middle = new THREE.PerspectiveCamera(24, (W * 0.34) / (H * 0.62), 0.1, 400);
  // Khoảng cách tính cho khung con, quy về khung đầy đủ theo chiều cao
  const centre = fitDistance(middle, stage.target, points, 0.3, 0.16, 1) / 0.62;
  const kind = p.categorySlug === "bien-ap-ha-ap-3-pha" ? "Biến áp 3 pha" : `Ổn áp ${p.phase ?? 1} pha`;
  const far = Math.max(fit(points, -0.5, 0.2), fit(points, 0.46, 0.24), fit(points, 0, 0.2));
  const dimFar = fit(dimPoints, 0.46, 0.24);
  const list: Scene[] = [];

  list.push({
    seconds: 3.6,
    draw(t, k) {
      backdrop();
      stage.dims.setProgress(0);
      shot(mix(-0.75, 0.46, inOut(k * 1.05)), mix(0.12, 0.24, ease(k)), far * mix(1.25, 1, ease(k * 1.5)));
      tag(kind, 64, 236, t - 0.15);
      say(p.shortName, 62, 322, 62, { weight: 800, t: t - 0.3, max: 520 });
      if (p.model && !p.shortName.includes(p.model)) say(`Mã máy ${p.model}`, 64, 376, 28, { color: BODY, t: t - 0.5, max: 500 });
      footer();
    },
  });

  if (measured) {
    const rows = [
      data.known.h && ["Cao", `${data.size.h} mm`],
      data.known.w && ["Rộng", `${data.size.w} mm`],
      data.known.d && ["Sâu", `${data.size.d} mm`],
      p.weightKg && ["Nặng", `${String(p.weightKg).replace(".", ",")} kg`],
    ].filter((r): r is string[] => !!r);
    list.push({
      seconds: 3.8,
      draw(t, k) {
        backdrop();
        stage.dims.setProgress((t - 0.3) / 1.7);
        shot(mix(0.46, 0.54, k), 0.24, mix(far, dimFar, inOut(t / 0.9)));
        tag("Kích thước", 64, 206, t);
        rows.forEach(([name, value], i) => {
          const y = 296 + i * 78;
          const s = t - 0.4 - i * 0.45;
          say(name, 64, y, 28, { color: BODY, t: s });
          say(value, 190, y + 3, 44, { weight: 800, t: s });
        });
        footer();
      },
    });
  }

  const items = features(data.look);
  const front = fit(points, 0, 0.07);
  const top = data.size.h * 0.01;
  const focus = data.look.shape === "half" ? stage.target.y + top * 0.16 : stage.target.y + top * (data.look.shape === "tower" ? 0.14 : 0);
  const close = data.look.shape === "half" || data.look.shape === "tower" ? 0.7 : 1.06;
  // Thân máy rộng thì lùi ra để không lấn sang cột chữ: mặt trước chiếm tối đa 44% bề ngang khung
  const clear = (data.size.d / 2 + (data.size.w + 30) / (0.44 * 2 * Math.tan(THREE.MathUtils.degToRad(12)) * (W / H))) * 0.01;
  const near = data.look.shape === "half" ? Math.max(front * close, clear) : front * close;
  list.push({
    seconds: 3.8,
    draw(t, k) {
      backdrop();
      stage.dims.setProgress(measured ? 1 - t / 0.5 : 0);
      const g = inOut(t / 1.3);
      shot(mix(measured ? 0.54 : 0.46, mix(0.16, -0.1, k), g), mix(0.24, 0.06, g), mix(measured ? dimFar : far, near, g), mix(stage.target.y, focus, g));
      tag("Mặt máy có gì", 64, 206, t);
      items.forEach((s, i) => {
        const y = 288 + i * 72;
        const at = t - 0.6 - i * 0.4;
        const r = ease(at / 0.4);
        ctx.fillStyle = RED;
        ctx.beginPath();
        ctx.arc(76, y - 9, 8 * r, 0, Math.PI * 2);
        ctx.fill();
        say(s, 104, y, 28, { weight: 600, t: at, max: 440 });
      });
      footer(false);
    },
  });

  const range = inputRange(p);
  if (p.categorySlug !== "bien-ap-ha-ap-3-pha" && range) {
    const out = p.phase === 3 ? 380 : 220;
    const wave = (x0: number, x1: number, y: number, amp: (x: number) => number, t: number, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 6;
      ctx.lineJoin = ctx.lineCap = "round";
      ctx.beginPath();
      for (let x = x0; x <= x1; x += 4) {
        const v = y + Math.sin(x / 21 - t * 7) * amp(x);
        if (x === x0) ctx.moveTo(x, v);
        else ctx.lineTo(x, v);
      }
      ctx.stroke();
    };
    list.push({
      seconds: 3.8,
      draw(t) {
        ctx.fillStyle = "#faf7f6";
        ctx.fillRect(0, 0, W, H);
        stage.dims.setProgress(0);
        shot(0.3, 0.16, centre, stage.target.y, 0);
        say("Điện vào lên xuống, điện ra giữ đều", W / 2, 108, 42, { weight: 800, align: "center", t });
        const open = ease(t / 0.8);
        ctx.save();
        ctx.globalAlpha = open;
        wave(70, 400, 360, (x) => 34 + 40 * Math.sin(x / 47 + t * 3.1) * Math.sin(x / 83 - t * 1.7), t, RED);
        if (t > 0.7) {
          ctx.globalAlpha = ease((t - 0.7) / 0.6);
          wave(880, 1210, 360, () => 44, t, "#0b8a4b");
        }
        ctx.restore();
        const swing = (Math.sin(t * 2.3) + Math.sin(t * 3.7 + 1)) / 4 + 0.5;
        say("Điện vào", 235, 486, 26, { color: BODY, align: "center", t: t - 0.2 });
        say(`${Math.round(mix(range[0], range[1], swing))}V`, 235, 546, 54, { weight: 800, color: RED, align: "center", t: t - 0.2 });
        say(`Dải ${range[0]}–${range[1]}V`, 235, 586, 22, { color: BODY, align: "center", t: t - 0.2 });
        say("Điện ra", 1045, 486, 26, { color: BODY, align: "center", t: t - 0.9 });
        say(`${out}V`, 1045, 546, 54, { weight: 800, color: "#0b8a4b", align: "center", t: t - 0.9 });
        say("Hình minh hoạ cách hoạt động", W / 2, 648, 18, { color: BODY, align: "center", t: t - 0.5 });
        footer();
      },
    });
  }

  photos.slice(0, 2).forEach((img, i, all) => {
    const blur = document.createElement("canvas");
    blur.width = 64;
    blur.height = 36;
    const b = blur.getContext("2d")!;
    const cover = Math.max(64 / img.width, 36 / img.height);
    b.filter = "blur(2px)";
    b.drawImage(img, 32 - (img.width * cover) / 2, 18 - (img.height * cover) / 2, img.width * cover, img.height * cover);
    list.push({
      seconds: all.length > 1 ? 2 : 2.8,
      draw(t, k) {
        ctx.drawImage(blur, 0, 0, W, H);
        ctx.fillStyle = "rgb(30 22 24 / 0.45)";
        ctx.fillRect(0, 0, W, H);
        const s = Math.min(760 / img.width, 640 / img.height) * mix(1, 1.05, k);
        ctx.save();
        roundRect(ctx, 860, H / 2, Math.min(760, (img.width * 640) / img.height), Math.min(640, (img.height * 760) / img.width), 20);
        ctx.clip();
        ctx.drawImage(img, 860 - (img.width * s) / 2, H / 2 - (img.height * s) / 2, img.width * s, img.height * s);
        ctx.restore();
        const first = i === 0 ? t : 9;
        tag("Ảnh chụp thật", 64, 290, first);
        say(p.shortName, 62, 372, 52, { weight: 800, color: "#fff", t: first - 0.15, max: 420 });
        if (p.model && !p.shortName.includes(p.model)) say(`Mã máy ${p.model}`, 64, 420, 26, { color: "#efe6e3", t: first - 0.3, max: 420 });
      },
    });
  });

  list.push({
    seconds: 3.4,
    draw(t) {
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = RED;
      ctx.fillRect(0, 0, W, 12);
      ctx.fillRect(0, H - 12, W, 12);
      say(site.name, W / 2, 188, 76, { weight: 800, color: RED, align: "center", t: t + 0.1 });
      say("Nhắn Zalo để nhận video máy đang chạy tải", W / 2, 258, 32, { align: "center", t: t - 0.2 });
      const k = ease((t - 0.4) / 0.5);
      ctx.save();
      ctx.globalAlpha = k;
      roundRect(ctx, W / 2, 370, 560, 118, 28);
      ctx.fillStyle = RED;
      ctx.fill();
      ctx.restore();
      say(site.hotline.display, W / 2, 392, 64, { weight: 800, color: "#fff", align: "center", t: t - 0.4 });
      site.stores.slice(0, 3).forEach((s, i) => say(storeAddress(s), W / 2, 492 + i * 42, 24, { color: i % 2 ? BODY : INK, align: "center", t: t - 0.7 - i * 0.12, max: 1100 }));
      say("Gọi hoặc nhắn Zalo cùng số", W / 2, 654, 22, { color: BLUE, align: "center", t: t - 1.1 });
    },
  });
  return { list, dispose: () => disposeTree(stage.scene) };
}

const ready = (async () => {
  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = "https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@600;700;800&display=swap";
  await new Promise((r) => {
    css.onload = css.onerror = r;
    document.head.append(css);
  });
  const sample = "Ổn áp ngâm dầu Cỡ Ưu đãi ệ ữ 0123";
  await Promise.all([600, 700, 800].map((w) => document.fonts.load(`${w} 40px 'Be Vietnam Pro'`, sample)));
  return document.fonts.check("700 40px 'Be Vietnam Pro'", sample);
})();

/** `only`: chỉ chụp vài mốc giây ra PNG để xem thử, không nén video */
async function film(p: Product, only?: number[]) {
  if (!(await ready)) console.log("Thiếu phông Be Vietnam Pro, dùng Arial");
  const photos = (await Promise.all(p.variants.flatMap((v) => v.images).slice(0, 2).map((i) => loadImage(i.src)))).filter((i) => !!i);
  const { list, dispose } = scenes(p, machineOf(p), photos);
  const total = list.reduce((s, x) => s + x.seconds, 0);
  const frameAt = (time: number) => {
    let start = 0;
    const i = list.findIndex((s) => time < (start += s.seconds));
    const scene = list[i < 0 ? list.length - 1 : i];
    const t = time - (i < 0 ? total - scene.seconds : start - scene.seconds);
    ctx.globalAlpha = 1;
    scene.draw(t, t / scene.seconds);
    // Chớp trắng rất ngắn che chỗ chuyển giữa 3D và ảnh
    const edge = Math.min(t, scene.seconds - t);
    if (edge < 0.12 && time > 0.2 && time < total - 0.2 && i >= (list.length > 5 ? 2 : 1)) {
      ctx.fillStyle = `rgb(255 255 255 / ${0.85 * (1 - edge / 0.12)})`;
      ctx.fillRect(0, 0, W, H);
    }
  };
  const save = async (name: string, type: string, quality?: number) => {
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, type, quality));
    await fetch(`/save/${name}`, { method: "POST", body: blob });
  };
  if (only) {
    for (const t of only) {
      frameAt(Math.min(t, total - 0.01));
      await save(`${p.slug}@${t}.png`, "image/png");
    }
    dispose();
    return { seconds: total };
  }

  frameAt(2.9);
  await save(`${p.slug}.webp`, "image/webp", 0.82);
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target: new BufferTarget() });
  const source = new CanvasSource(canvas, { codec: "avc", bitrate: 320_000, keyFrameInterval: 5, latencyMode: "quality", bitrateMode: "variable" });
  output.addVideoTrack(source, { frameRate: FPS });
  await output.start();
  const frames = Math.round(total * FPS);
  for (let f = 0; f < frames; f++) {
    frameAt(f / FPS);
    await source.add(f / FPS, 1 / FPS);
  }
  await output.finalize();
  dispose();
  await fetch(`/save/${p.slug}.mp4`, { method: "POST", body: output.target.buffer });
  return { seconds: Math.round(total) };
}
Object.assign(window, { film });

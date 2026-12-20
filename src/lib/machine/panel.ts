import type { Look } from "./types";

/**
 * Vẽ mặt máy bằng canvas, đơn vị mm. Chữ và hoa văn phẳng nằm trong ảnh; đồng hồ, át, đèn, ổ cắm là khối nổi
 * nên chỉ trả về vị trí để build.ts dựng.
 */
export interface Part {
  kind: "meter" | "breaker" | "rocker" | "mccb" | "lamp" | "socket" | "fan" | "knob" | "slider";
  x: number;
  y: number;
  w: number;
  h: number;
  color?: string;
  style?: string;
  letter?: "V" | "A";
  poles?: number;
}

export interface Sheet {
  w: number;
  h: number;
  paint: (ctx: CanvasRenderingContext2D) => void;
  parts: Part[];
}

export const RED = "#d42a2c";
export const BLUE = "#1d4fa3";
const INK = "#26262a";
const inkOf = (c?: string) => (c === "blue" ? BLUE : c === "black" ? INK : RED);

/** Bốn chữ LiOA, cùng nét với logo của web (khung 886 x 258) */
const LIOA = [
  "M10 25H131V55Q103 55 103 80V222H126Q148 221 162 204L198 158L232 171L196 262H10V230Q36 230 36 205V80Q36 55 10 55Z",
  "M256 44A34.5 34.5 0 0 1 325 44A34.5 34.5 0 0 1 256 44Z",
  "M238 99L308 83Q322 81 322 94V203Q322 226 349 226V262H238V230Q264 229 264 205V152Q264 129 238 129Z",
  "M489 15A134 126 0 0 1 489 267A134 126 0 0 1 489 15ZM489 54A60 87 0 0 0 489 228A60 87 0 0 0 489 54Z",
  "M731 25H787L857 203Q867 229 891 230V262H768V231Q800 230 792 211L781 187H710L700 211Q692 230 731 231V262H622V230Q646 228 656 205ZM745 93L725 144H764Z",
].join("");

function lioa(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, color: string) {
  ctx.save();
  const s = w / 886;
  ctx.translate(cx - w / 2, cy - (138 * w) / 886);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.fill(new Path2D(LIOA), "evenodd");
  ctx.restore();
}

interface TextOptions {
  color?: string;
  weight?: number;
  align?: CanvasTextAlign;
  /** Bóp ngang chữ cho giống chữ in trên máy */
  squeeze?: number;
  maxWidth?: number;
  family?: string;
}

export function text(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, o: TextOptions = {}) {
  ctx.save();
  ctx.font = `${o.weight ?? 700} 100px ${o.family ?? "Arial, Helvetica, sans-serif"}`;
  ctx.textAlign = o.align ?? "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = o.color ?? INK;
  let sx = (size / 100) * (o.squeeze ?? 1);
  const width = ctx.measureText(s).width * sx;
  if (o.maxWidth && width > o.maxWidth) sx *= o.maxWidth / width;
  ctx.translate(x, y);
  ctx.scale(sx, size / 100);
  ctx.fillText(s, 0, 0);
  ctx.restore();
}

export function roundRect(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, cy - h / 2, w, h, r);
}

function box(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, color: string, line = 1.1) {
  roundRect(ctx, cx, cy, w, h, 6);
  ctx.strokeStyle = color;
  ctx.lineWidth = line;
  ctx.stroke();
}

/** Nhãn bầu dục nền xanh, chữ trắng */
function oval(ctx: CanvasRenderingContext2D, s: string, cx: number, cy: number, w: number, color = BLUE) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(cx, cy, w / 2, w * 0.115, 0, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, s, cx, cy, w * 0.13, { color: "#fff", squeeze: 0.8, maxWidth: w * 0.82 });
}

function badge(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.fillStyle = "#c4183c";
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, "NEW!", cx, cy - r * 0.26, r * 0.55, { color: "#fff", weight: 800 });
  text(ctx, "2020", cx, cy + r * 0.34, r * 0.55, { color: "#fff", weight: 800 });
}

function slots(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number) {
  const n = Math.max(5, Math.round(w / 7.2));
  const step = w / n;
  ctx.fillStyle = "#15120f";
  for (let i = 0; i < n; i++) {
    ctx.beginPath();
    ctx.roundRect(cx - w / 2 + step * (i + 0.5) - step * 0.22, cy - h / 2, step * 0.44, h, step * 0.2);
    ctx.fill();
  }
}

/** Khe tản nhiệt "2x2", "3x2", "long"; y là mép dưới của cụm */
export function paintVents(ctx: CanvasRenderingContext2D, vents: string, w: number, bottom: number, slotH = 21) {
  if (vents === "long") return slots(ctx, w / 2, bottom - slotH / 2, w * 0.78, slotH * 0.8);
  const [cols, rows] = vents.split("x").map(Number);
  const gw = Math.min(82, (w * 0.76) / cols - 14);
  const pitch = cols === 2 ? w * 0.4 : (w * 0.8) / cols;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      slots(ctx, w / 2 + (c - (cols - 1) / 2) * pitch, bottom - slotH / 2 - r * slotH * 1.55, gw, slotH);
}

const METER: Record<string, [number, number]> = {
  std: [60, 57],
  clear: [62, 60],
  sq: [74, 74],
  box: [72, 47],
  led: [74, 46],
};

function parseMeters(look: Look) {
  const m = /^([a-z]+)(\d)x(\d)$/.exec(look.meters ?? "");
  return m && { style: m[1], cols: Number(m[2]), rows: Number(m[3]) };
}

/** Xếp lưới đồng hồ quanh (cx, cy); hàng trên là vôn, hàng dưới (hoặc cột cuối) là ampe */
function meterGrid(look: Look, cx: number, cy: number, scale: number, gapX = 1.28, gapY = 1.2): Part[] {
  const m = parseMeters(look);
  if (!m) return [];
  const [w, h] = METER[m.style].map((v) => v * scale);
  return Array.from({ length: m.cols * m.rows }, (_, i) => {
    const c = i % m.cols;
    const r = Math.floor(i / m.cols);
    const amp = m.rows > 1 ? r === 1 : c === m.cols - 1 && m.cols > 1;
    return {
      kind: "meter" as const,
      style: m.style === "led" && m.cols === 1 ? "led2" : m.style,
      color: look.trim,
      letter: amp ? ("A" as const) : ("V" as const),
      x: cx + (c - (m.cols - 1) / 2) * w * gapX,
      y: cy + (r - (m.rows - 1) / 2) * h * gapY,
      w,
      h,
    };
  });
}

/** Khối chữ thương hiệu + model, canh giữa tại cx, nằm trong [top, bottom] */
function brandBlock(ctx: CanvasRenderingContext2D, look: Look, cx: number, top: number, bottom: number, w: number, bigger = 1) {
  const h = bottom - top;
  const ink = inkOf(look.ink);
  const model = look.model ?? "";
  const brand = look.brand ?? "lioa";
  if (brand.startsWith("lioa")) {
    const color = brand === "lioa-blue" ? BLUE : brand === "lioa-gold" ? "#d98a4a" : RED;
    const lw = Math.min(w * 0.27 * bigger, h * 1.35);
    lioa(ctx, cx, top + h * 0.24, lw, color);
    text(ctx, look.sub ?? "AUTOMATIC VOLTAGE STABILIZER", cx, top + h * 0.57, h * 0.13, { color: look.ink === "red" && !model.endsWith("II") ? BLUE : ink === RED ? INK : ink, squeeze: 0.8, maxWidth: w * 0.46 });
    text(ctx, model, cx, top + h * 0.83, h * 0.25, { color: ink, weight: 800, squeeze: 0.74, maxWidth: w * 0.46 });
    return;
  }
  if (brand === "standa") {
    const s = Math.min(h * 0.4, w * 0.075);
    const half = s * 2.6;
    ctx.fillStyle = BLUE;
    ctx.fillRect(cx - half - s * 0.95, top + h * 0.22 - s * 0.4, s * 0.8, s * 0.8);
    ctx.fillStyle = RED;
    ctx.beginPath();
    ctx.moveTo(cx - half - s * 0.95, top + h * 0.22 - s * 0.4);
    ctx.lineTo(cx - half - s * 0.15, top + h * 0.22);
    ctx.lineTo(cx - half - s * 0.95, top + h * 0.22 + s * 0.4);
    ctx.fill();
    text(ctx, "STANDA", cx + s * 0.1, top + h * 0.22, s, { color: RED, weight: 900, maxWidth: half * 2 });
    text(ctx, "MÁY TỰ ĐỘNG ỔN ÁP", cx, top + h * 0.58, h * 0.16, { color: BLUE, squeeze: 0.85, maxWidth: w * 0.5 });
    text(ctx, model, cx, top + h * 0.86, h * 0.22, { color: ink, weight: 800, squeeze: 0.8, maxWidth: w * 0.5 });
    return;
  }
  if (brand.startsWith("standard")) {
    const gold = brand === "standard-gold";
    text(ctx, "STANDARD", cx, top + h * 0.24, Math.min(h * 0.36, w * 0.075), { color: gold ? "#b08d3c" : RED, weight: 900, family: "Georgia, serif" });
    text(ctx, gold ? "MÁY ỔN ÁP XOAY CHIỀU 1 PHA" : "AUTOMATIC VOLTAGE STABILIZER", cx, top + h * 0.57, h * 0.14, { color: BLUE, squeeze: 0.8, maxWidth: w * 0.5 });
    text(ctx, model, cx, top + h * 0.84, h * 0.23, { color: ink, weight: 800, squeeze: 0.78, maxWidth: w * 0.5 });
    return;
  }
  if (brand === "ruler") {
    const s = Math.min(h * 0.42, w * 0.09);
    ctx.fillStyle = "#b51f33";
    ctx.fillRect(cx - s * 2.5, top + h * 0.26 - s / 2, s, s);
    text(ctx, "R", cx - s * 2, top + h * 0.28, s * 0.85, { color: "#fff", weight: 900 });
    text(ctx, "RULER", cx + s * 0.55, top + h * 0.26, s * 0.82, { color: "#b51f33", weight: 900 });
    text(ctx, "MÁY TỰ ĐỘNG ỔN ÁP", cx, top + h * 0.62, h * 0.15, { color: BLUE, squeeze: 0.85, maxWidth: w * 0.5 });
    text(ctx, model, cx, top + h * 0.87, h * 0.2, { color: ink, weight: 800, squeeze: 0.8, maxWidth: w * 0.5 });
    return;
  }
  if (brand === "vitec") {
    text(ctx, "VITEC", cx, top + h * 0.24, Math.min(h * 0.36, w * 0.08), { color: RED, weight: 900, squeeze: 1.05 });
    text(ctx, "MÁY TỰ ĐỘNG ỔN ÁP BA PHA", cx, top + h * 0.58, h * 0.14, { color: BLUE, squeeze: 0.85, maxWidth: w * 0.5 });
    text(ctx, model, cx, top + h * 0.85, h * 0.22, { color: ink, weight: 800, squeeze: 0.8, maxWidth: w * 0.5 });
    return;
  }
  text(ctx, "FUSHIN", cx, top + h * 0.22, h * 0.32, { color: RED, weight: 900, squeeze: 1.1, maxWidth: w * 0.5 });
  text(ctx, "Transformer", cx, top + h * 0.56, h * 0.25, { color: ink, family: "Georgia, serif", maxWidth: w * 0.5 });
  text(ctx, model, cx, top + h * 0.87, h * 0.2, { color: ink, weight: 800, maxWidth: w * 0.5 });
}

/** Ba dòng thông số in nhỏ; chữ nhỏ tới mức chỉ còn là nét, nên không bịa con số */
function specLines(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
  ["INPUT", "OUTPUT", "CAP."].forEach((s, i) => {
    text(ctx, s, x, y + i * size * 1.35, size, { align: "left", color, squeeze: 0.75 });
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = color;
    ctx.fillRect(x + size * 3.6, y + i * size * 1.35 - size * 0.28, size * (3.4 - i * 0.4), size * 0.5);
    ctx.globalAlpha = 1;
  });
}

const company = (look: Look) =>
  look.brand?.startsWith("lioa") ? "LiOA - Nhat Linh Manufacturing Co.,Ltd.   MADE IN VIETNAM" : "MADE IN VIETNAM";

/** Tấm mặt của máy 1 pha (và 3 pha nhỏ có tấm mặt nửa trên), cả kiểu máy nằm */
export function halfSheet(look: Look, w: number, h: number): Sheet {
  const wide = look.shape === "wide";
  const parts: Part[] = [];
  const m = parseMeters(look);
  const line = look.ink === "black" || look.model?.endsWith("II") ? INK : "#2a63b8";
  const logoFirst = (look.brand !== "lioa" && m?.style === "std" && !look.brand?.startsWith("lioa")) || look.brand === "ruler";
  const ctrlX = w * (wide ? 0.87 : w < 260 ? 0.825 : 0.85);
  const dual = look.breaker?.startsWith("dual");

  let meterTop = 0;
  let meterBottom = h * 0.08;
  let meterX = 0;
  if (m) {
    const [mw, mh] = METER[m.style];
    const room = w * (dual ? 0.44 : 0.62);
    const tall = h * (m.rows > 1 ? (m.cols === 1 ? 0.78 : 0.56) : 0.4);
    const gap = m.style === "box" ? 1.05 : 1.22;
    const scale = Math.min(wide ? 1.15 : 1.05, room / (m.cols * mw * gap), tall / (m.rows * mh * 1.12));
    const gw = (m.cols - 1) * mw * scale * gap + mw * scale;
    const gh = (m.rows - 1) * mh * scale * 1.12 + mh * scale;
    meterX = m.cols === 3 ? w * 0.405 : Math.max(w * 0.105 + gw / 2, Math.min(w * 0.3, w * 0.13 + gw / 2));
    if (m.style === "sq" || logoFirst) meterX = w * 0.385;
    const cy = logoFirst ? h * 0.66 : h * 0.075 + gh / 2 + (wide ? h * 0.06 : 0);
    parts.push(...meterGrid(look, meterX, cy, scale, gap * (m.style === "sq" ? 1.18 : 1), 1.12));
    meterTop = cy - gh / 2;
    meterBottom = cy + gh / 2;
  }

  const lampColor = look.lamp ?? "green";
  const ph = Math.min(66, h * 0.34);
  if (dual) {
    const poles = look.breaker === "dual2" ? 2 : 1;
    const bw = ph * 0.31 * poles;
    const y = wide ? h * 0.62 : h * 0.36;
    const gap = Math.min(w * 0.19, bw + 34);
    const cx = w * (wide ? 0.84 : 0.755);
    parts.push({ kind: "breaker", x: cx - gap / 2, y, w: bw, h: ph, poles }, { kind: "breaker", x: cx + gap / 2, y, w: bw, h: ph, poles });
    parts.push({ kind: "slider", x: cx, y: y - ph * 0.18, w: Math.max(gap - bw, 10), h: ph * 0.2 });
    parts.push({ kind: "lamp", x: wide ? w * 0.8 : cx, y: wide ? h * 0.2 : Math.max(8, y - ph * 0.82), w: 9, h: 9, color: lampColor, style: look.lamp === "orange" ? "square" : "round" });
  } else if (look.breaker === "redpanel") {
    parts.push({ kind: "rocker", x: ctrlX, y: h * 0.62, w: 30, h: Math.min(74, h * 0.4) });
    parts.push({ kind: "lamp", x: ctrlX - w * 0.04, y: h * 0.16, w: 9, h: 9, color: "green" }, { kind: "lamp", x: ctrlX + w * 0.04, y: h * 0.16, w: 9, h: 9, color: "red" });
  } else if (look.breaker === "ruler") {
    parts.push({ kind: "rocker", x: ctrlX, y: h * 0.52, w: 26, h: Math.min(70, h * 0.4) }, { kind: "lamp", x: ctrlX + w * 0.03, y: h * 0.14, w: 9, h: 9, color: "red" });
  } else if (look.breaker === "yellow") {
    parts.push({ kind: "rocker", x: ctrlX, y: h * 0.42, w: 16, h: 34 }, { kind: "lamp", x: ctrlX, y: h * 0.14, w: 8, h: 8, color: lampColor });
  } else {
    const y = h * (wide ? 0.36 : look.lamp ? 0.6 : 0.46);
    const poles = look.breaker === "three" ? 3 : look.breaker === "two" ? 2 : 1;
    if (look.breaker === "black") parts.push({ kind: "rocker", x: ctrlX, y, w: 24, h: ph });
    else if (look.breaker === "black2") parts.push({ kind: "rocker", x: ctrlX - 14, y, w: 24, h: ph }, { kind: "rocker", x: ctrlX + 14, y, w: 24, h: ph });
    else parts.push({ kind: "breaker", x: ctrlX, y, w: Math.min(ph * 0.31 * poles, w * 0.15), h: ph * (poles > 1 ? 0.9 : 1), poles });
    if (look.lamp)
      parts.push({ kind: "lamp", x: wide ? w * 0.6 : ctrlX, y: h * 0.17, w: 11, h: 11, color: look.lamp, style: look.lamp === "orange" ? "square" : "round" });
    else parts.push({ kind: "lamp", x: ctrlX, y: h * 0.82, w: 6, h: 6, color: "dark" });
  }

  const paint = (ctx: CanvasRenderingContext2D) => {
    const side = m && m.cols === 1 && m.rows === 2;
    const cx = side ? w * 0.6 : wide ? w * 0.5 : w * (dual ? 0.58 : 0.49);
    const top = logoFirst ? h * 0.06 : side ? h * 0.64 : dual && !wide ? h * 0.56 : Math.max(meterBottom + h * 0.015, h * 0.4);
    const bottom = logoFirst ? meterTop - h * 0.03 : h * 0.885;
    brandBlock(ctx, look, cx, top, bottom, w, wide ? 1.05 : 1);
    specLines(ctx, w * 0.1, h * (side ? 0.83 : 0.75), Math.min(5, h * 0.03), look.ink === "black" ? INK : line);
    text(ctx, company(look), w * 0.47, h * 0.94, Math.min(7, h * 0.036), { color: line, squeeze: 0.85, maxWidth: w * 0.62 });
    if (wide && m) box(ctx, meterX, (meterTop + meterBottom) / 2 + 4, w * 0.3, meterBottom - meterTop + 34, line, 1.6);
    if (look.badge && wide) badge(ctx, w * 0.62, h * 0.2, Math.min(22, w * 0.05));

    if (dual) {
      const [a, b] = parts.filter((p) => p.kind === "breaker");
      text(ctx, "DIRECT", a.x, a.y - a.h * 0.64, 5, { squeeze: 0.8 });
      text(ctx, "A.V.S", b.x, b.y - b.h * 0.64, 5, { squeeze: 0.8 });
      if (!wide) text(ctx, "POWER", (a.x + b.x) / 2, a.y - a.h * 0.56, 4.5, { squeeze: 0.8 });
    } else if (look.breaker === "redpanel") {
      roundRect(ctx, ctrlX, h / 2, w * 0.19, h * 0.88, 2);
      ctx.fillStyle = RED;
      ctx.fill();
      roundRect(ctx, ctrlX, h * 0.3, w * 0.17, h * 0.12, 1);
      ctx.fillStyle = "#fff";
      ctx.fill();
      text(ctx, look.cap ?? "POWER", ctrlX, h * 0.305, h * 0.08, { color: BLUE, maxWidth: w * 0.15 });
    } else if (look.breaker === "ruler") {
      for (let i = 0; i < 7; i++) {
        ctx.fillStyle = i % 2 ? "#fff" : RED;
        ctx.fillRect(ctrlX - w * 0.095 + (w * 0.19 * i) / 7, h * 0.05, (w * 0.19) / 7 + 0.2, h * 0.88);
      }
      roundRect(ctx, ctrlX, h * 0.52, w * 0.1, h * 0.52, 2);
      ctx.fillStyle = BLUE;
      ctx.fill();
    } else if (look.breaker === "yellow") {
      roundRect(ctx, ctrlX, h * 0.42, Math.min(54, w * 0.22), 50, 2);
      ctx.fillStyle = "#f2c71b";
      ctx.fill();
      text(ctx, "ON", ctrlX - 17, h * 0.42 - 18, 5);
      text(ctx, "OFF", ctrlX + 17, h * 0.42 - 18, 5);
      text(ctx, "RELAY", ctrlX, h * 0.42 + 21, 4.5, { color: RED });
    } else if (look.breaker) {
      const bw = Math.max(w * 0.135, ...parts.filter((p) => p.kind !== "meter" && p.kind !== "lamp").map((p) => p.w + 12));
      const top0 = wide ? 0.12 : 0.07;
      const end = wide ? 0.62 : 0.91;
      box(ctx, ctrlX, (h * (top0 + end)) / 2, Math.max(bw, look.breaker === "black2" ? 64 : 0), h * (end - top0), line);
      text(ctx, "POWER", ctrlX, h * (wide ? 0.17 : look.lamp ? 0.29 : 0.15), Math.min(8, h * 0.05), { color: line, squeeze: 0.85 });
      const b = parts.find((p) => p.kind === "breaker" || p.kind === "rocker");
      if (b) text(ctx, "BREAKER", ctrlX, b.y + b.h / 2 + 7, 5, { color: line, squeeze: 0.85 });
    }
  };
  return { w, h, parts, paint };
}

/** Phần thân dưới tấm mặt: khe tản nhiệt, ổ cắm, tem NEW 2020 */
export function lowerSheet(look: Look, w: number, h: number): Sheet {
  const parts: Part[] = [];
  const strip = look.sockets === "small" ? 0 : look.sockets ? Math.min(h * 0.56, 100) : 0;
  const sy = h - strip / 2 - h * 0.05;
  if (strip)
    for (const x of [0.235, 0.765]) parts.push({ kind: "socket", x: w * x, y: sy + 5, w: Math.min(46, w * 0.2), h: Math.min(46, w * 0.2), color: "#2b2b2e" });
  if (look.sockets === "small")
    for (const x of [0.33, 0.67]) parts.push({ kind: "socket", x: w * x, y: h * 0.5, w: 32, h: 30, color: "#8d9094" });
  return {
    w,
    h,
    parts,
    paint: (ctx) => {
      if (strip) {
        roundRect(ctx, w / 2, sy, w * 0.94, strip, 3);
        ctx.fillStyle = look.sockets === "gold" ? "#d9c98a" : "rgb(255 255 255 / 0.1)";
        ctx.fill();
        ctx.strokeStyle = "rgb(0 0 0 / 0.25)";
        ctx.lineWidth = 0.8;
        ctx.stroke();
        const ty = sy - strip / 2 + 9;
        const color = look.body === "brown" ? "#f2ece4" : INK;
        text(ctx, "220V", w * 0.235, ty, 6.5, { color });
        text(ctx, "OUTPUT", w * 0.5, ty, 6.5, { color });
        text(ctx, "110V", w * 0.765, ty, 6.5, { color });
        ctx.fillStyle = color;
        ctx.fillRect(w * 0.32, ty - 0.5, w * 0.07, 1);
        ctx.fillRect(w * 0.61, ty - 0.5, w * 0.07, 1);
        slots(ctx, w / 2, sy + 6, w * 0.2, strip * 0.36);
      } else if (look.vents) paintVents(ctx, look.vents, w, h - Math.max(26, h * 0.12));
      if (look.badge) badge(ctx, w / 2, strip ? (h - strip) * 0.45 : h * 0.22, Math.min(24, h * 0.1));
    },
  };
}

/** Tấm mặt phủ kín của tủ đứng. `blank`: hai tủ biên của bộ ba tủ, chỉ có đèn và khe gió */
export function towerSheet(look: Look, w: number, h: number, blank = false): Sheet {
  const parts: Part[] = [];
  const m = blank ? null : parseMeters(look);
  const transformer = look.brand === "fushin";
  const scale = Math.max(0.8, Math.min(1.3, w / 400));
  if (look.lamp) {
    const three = look.lamp.endsWith("3");
    const color = look.lamp.replace("3", "");
    for (const x of three ? [0.2, 0.5, 0.8] : [0.5])
      parts.push({ kind: "lamp", x: w * x, y: h * 0.065, w: 20 * scale, h: 20 * scale, color, style: color === "red" && !look.eyes && !transformer ? "square" : "round" });
  }
  let y = h * 0.14;
  if (m) {
    const gap = transformer ? 1.75 : 1.5;
    const mh = METER[m.style][1] * scale;
    const gh = mh * (1 + (m.rows - 1) * 1.45);
    parts.push(...meterGrid(look, w / 2, y + gh / 2, scale * (m.style === "sq" ? 0.82 : 1), gap, 1.45));
    y += gh;
  }
  const brandTop = y + h * 0.045;
  const brandH = Math.min(h * 0.15, w * 0.42);
  const boxTop = brandTop + brandH + h * 0.035;
  const boxH = Math.min(h * 0.16, w * 0.42);
  const by = boxTop + boxH * 0.54;
  if (!blank && look.breaker) {
    if (look.breaker === "mccb") parts.push({ kind: "mccb", x: w / 2, y: by, w: boxH * 0.5, h: boxH * 0.56 });
    else if (look.breaker === "black3") parts.push({ kind: "mccb", style: "black", x: w / 2, y: by, w: 62 * scale, h: 42 * scale });
    else {
      const poles = look.breaker === "two" ? 2 : 3;
      parts.push({ kind: "breaker", x: w / 2, y: by, w: 17 * poles * scale, h: 46 * scale, poles });
    }
  }
  return {
    w,
    h,
    parts,
    paint: (ctx) => {
      const ink = look.ink === "black" ? INK : BLUE;
      if (!blank) {
        brandBlock(ctx, look, w / 2, brandTop, brandTop + brandH, w, 1.5);
        if (look.breaker) {
          if (!transformer) box(ctx, w / 2, boxTop + boxH / 2, Math.max(boxH * 0.82, 74 * scale), boxH, ink, 1.2);
          if (!transformer) text(ctx, "POWER", w / 2, boxTop + boxH * 0.12, 8 * scale, { color: ink, squeeze: 0.85 });
          if (!transformer) oval(ctx, m && (m.rows > 1 || m.style === "led") ? "3 PHASES" : "Auto reset", w / 2, boxTop + boxH * 0.92, boxH * 0.62, ink);
        }
        specLines(ctx, w * 0.17, h * (look.vents ? 0.79 : 0.86), 6.5 * scale, ink);
        if (look.badge) badge(ctx, w / 2, boxTop + boxH + h * 0.05, w * 0.05);
        text(ctx, company(look), w / 2, h * 0.975, 8 * scale, { color: ink, squeeze: 0.85, maxWidth: w * 0.8 });
      }
      if (look.vents) paintVents(ctx, look.vents, w, h * 0.945, Math.min(26, h * 0.024));
    },
  };
}

/** Mặt sau tủ nguồn: ba quạt và hàng cọc đấu dây, theo đúng ảnh chụp */
export function fanSheet(_look: Look, w: number, h: number): Sheet {
  const parts: Part[] = [0.23, 0.6, 0.87].map((y) => ({ kind: "fan" as const, x: w / 2, y: h * y, w: w * 0.28, h: w * 0.28 }));
  const ty = h * 0.43;
  for (let i = 0; i < 7; i++) parts.push({ kind: "knob", x: w * (0.17 + i * 0.11), y: ty, w: 17, h: 17 });
  return {
    w,
    h,
    parts,
    paint: (ctx) => {
      roundRect(ctx, w / 2, ty, w * 0.82, h * 0.09, 2);
      ctx.fillStyle = "#f4f2ea";
      ctx.fill();
      ctx.strokeStyle = "#8a8778";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      text(ctx, "INPUT", w * 0.28, ty - h * 0.032, 9, { color: RED });
      text(ctx, "OUTPUT", w * 0.72, ty - h * 0.032, 9, { color: BLUE });
    },
  };
}

/** Mặt đồng hồ / át / ổ cắm, vẽ phủ kín khung w x h */
export function paintFace(ctx: CanvasRenderingContext2D, p: Part) {
  const { w, h } = p;
  const cx = w / 2;
  if (p.kind === "meter") {
    if (p.style === "led" || p.style === "led2") {
      ctx.fillStyle = "#17181b";
      ctx.fillRect(0, 0, w, h);
      const digits = (s: string, y: number, size: number, color: string) =>
        text(ctx, s, cx, y, size, { color, family: "'Courier New', monospace", weight: 700 });
      if (p.style === "led2") {
        digits("220", h * 0.31, h * 0.42, "#ff4d42");
        digits("018", h * 0.72, h * 0.42, "#35d07f");
      } else {
        roundRect(ctx, cx, h * 0.5, w * 0.8, h * 0.62, 1.5);
        ctx.fillStyle = "#3a0f10";
        ctx.fill();
        digits(p.letter === "A" ? "018" : "220", h * 0.52, h * 0.58, "#ff4d42");
      }
      return;
    }
    const framed = p.style === "sq" || p.style === "box";
    const border = p.style === "box" ? w * 0.045 : w * 0.05;
    if (framed) {
      ctx.fillStyle = p.style === "sq" ? "#1d1d1f" : p.color === "cyan" ? "#1c93c4" : p.color === "blue" ? "#1f4fae" : "#1d1d22";
      ctx.fillRect(0, 0, w, h);
    }
    ctx.fillStyle = "#fbfbf8";
    ctx.fillRect(border, border, w - 2 * border, h - 2 * border);
    const isSq = p.style === "sq";
    const ox = isSq ? w * 0.78 : cx;
    const oy = isSq ? h * 0.78 : p.style === "box" ? h * 0.86 : h * 0.64;
    const r = isSq ? w * 0.56 : Math.min(w * 0.36, h * 0.6);
    const from = isSq ? Math.PI : Math.PI * 1.2;
    const to = isSq ? Math.PI * 1.5 : Math.PI * 1.8;
    ctx.strokeStyle = "#222";
    ctx.lineWidth = w * 0.011;
    ctx.beginPath();
    ctx.arc(ox, oy, r, from, to);
    ctx.stroke();
    for (let i = 0; i <= 10; i++) {
      const a = from + ((to - from) * i) / 10;
      const len = i % 5 ? 0.07 : 0.13;
      ctx.beginPath();
      ctx.moveTo(ox + Math.cos(a) * r, oy + Math.sin(a) * r);
      ctx.lineTo(ox + Math.cos(a) * r * (1 + len), oy + Math.sin(a) * r * (1 + len));
      ctx.stroke();
    }
    const at = from + (to - from) * (p.letter === "A" ? 0.22 : 0.72);
    ctx.strokeStyle = isSq ? "#222" : "#d8352f";
    ctx.lineWidth = w * 0.018;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(ox + Math.cos(at) * r * 0.97, oy + Math.sin(at) * r * 0.97);
    ctx.stroke();
    if (isSq) {
      text(ctx, p.letter ?? "V", w * 0.24, h * 0.24, h * 0.15);
      ctx.fillStyle = "#1d1d1f";
      ctx.beginPath();
      ctx.arc(ox, oy, w * 0.07, 0, Math.PI * 2);
      ctx.fill();
    } else {
      text(ctx, p.letter ?? "V", cx, oy - r * 0.42, h * 0.15);
      if (p.style === "std") {
        ctx.fillStyle = "#1a1a1c";
        ctx.fillRect(border, h * 0.66, w - 2 * border, h * 0.34 - border);
      } else {
        ctx.fillStyle = p.style === "box" ? "#1a1a1c" : "#c9ccd0";
        ctx.beginPath();
        ctx.arc(ox, oy, w * 0.1, Math.PI, 0);
        ctx.fill();
      }
    }
    return;
  }
  if (p.kind === "breaker") {
    const n = p.poles ?? 1;
    ctx.fillStyle = "#f3f1ea";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      const x = (w / n) * i;
      ctx.strokeStyle = "rgb(0 0 0 / 0.22)";
      ctx.lineWidth = w * 0.012;
      ctx.strokeRect(x, 0, w / n, h);
      ctx.fillStyle = "#e2ded2";
      ctx.fillRect(x + (w / n) * 0.18, h * 0.3, (w / n) * 0.64, h * 0.36);
    }
    lioa(ctx, cx, h * 0.15, Math.min(w * 0.72, h * 0.3), RED);
    ctx.fillStyle = "#2c9c62";
    ctx.fillRect(w * 0.18, h * 0.76, w * 0.28, h * 0.05);
    return;
  }
  if (p.kind === "rocker") {
    ctx.fillStyle = "#1b1b1d";
    ctx.fillRect(0, 0, w, h);
    text(ctx, "ON", cx, h * 0.16, h * 0.1, { color: "#ddd" });
    text(ctx, "OFF", cx, h * 0.86, h * 0.1, { color: "#ddd" });
    return;
  }
  if (p.kind === "mccb") {
    ctx.fillStyle = p.style === "black" ? "#1c1c1f" : "#2b2b30";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = p.style === "black" ? "#2f2f34" : "#b89d78";
    ctx.fillRect(w * 0.08, h * 0.1, w * 0.24, h * 0.8);
    ctx.fillRect(w * 0.68, h * 0.1, w * 0.24, h * 0.8);
    ctx.fillStyle = "#e9e6dc";
    ctx.fillRect(w * 0.38, h * 0.1, w * 0.24, h * 0.2);
    return;
  }
  if (p.kind === "socket") {
    ctx.fillStyle = p.color ?? "#2b2b2e";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#0b0b0c";
    const hole = (x: number, y: number, hw: number, hh: number) => {
      roundRect(ctx, w * x, h * y, w * hw, h * hh, w * 0.02);
      ctx.fill();
    };
    hole(0.5, 0.28, 0.12, 0.26);
    hole(0.3, 0.68, 0.22, 0.12);
    hole(0.7, 0.68, 0.22, 0.12);
    return;
  }
  if (p.kind === "fan") {
    ctx.fillStyle = "#17181a";
    ctx.beginPath();
    ctx.arc(cx, h / 2, w * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#c9c6b8";
    ctx.lineWidth = w * 0.014;
    for (const r of [0.14, 0.22, 0.3, 0.38, 0.46]) {
      ctx.beginPath();
      ctx.arc(cx, h / 2, w * r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 0; i < 4; i++) {
      const a = (Math.PI / 4) * i + Math.PI / 8;
      ctx.beginPath();
      ctx.moveTo(cx - Math.cos(a) * w * 0.46, h / 2 - Math.sin(a) * w * 0.46);
      ctx.lineTo(cx + Math.cos(a) * w * 0.46, h / 2 + Math.sin(a) * w * 0.46);
      ctx.stroke();
    }
  }
}

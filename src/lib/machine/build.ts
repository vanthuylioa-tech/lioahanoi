import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { Look, Machine } from "./types";
import { fanSheet, halfSheet, lowerSheet, paintFace, roundRect, towerSheet, type Part, type Sheet } from "./panel";

/**
 * Dựng máy từ hồ sơ ngoại hình. Bên trong dùng mm, gốc ở giữa đáy, mặt trước nhìn về +z;
 * nhóm trả về đã thu nhỏ 100 lần.
 */
export const UNIT = 0.01;

const COLORS: Record<string, string> = {
  brown: "#7f6557",
  bronze: "#715a48",
  maroon: "#4b2f2d",
  blue: "#3567a0",
  royal: "#2b4a9c",
  navy: "#2c3a6b",
  ink: "#23283a",
  black: "#26262a",
  gray: "#c3c6c3",
  white: "#eceeea",
  cream: "#e0dccf",
  ivory: "#e9e3d0",
  mint: "#d3ddcf",
  taupe: "#82796c",
};
const colorOf = (name: string | undefined, fallback = "white") => COLORS[name ?? fallback] ?? name ?? COLORS.white;

function canvasTexture(w: number, h: number, ppm: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(2, Math.round(w * ppm));
  canvas.height = Math.max(2, Math.round(h * ppm));
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.scale(canvas.width / w, canvas.height / h);
    paint(ctx);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

const metal = (color: string, roughness = 0.42) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.12 });
const black = () => new THREE.MeshStandardMaterial({ color: "#1f1f22", roughness: 0.5 });
const steel = () => new THREE.MeshStandardMaterial({ color: "#c9ccd0", roughness: 0.25, metalness: 0.85 });

function mesh(geometry: THREE.BufferGeometry, material: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
const rounded = (w: number, h: number, d: number, r = 3) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

/** Khối nổi có mặt trước vẽ bằng canvas */
function faceBlock(p: Part, depth: number, side: THREE.Material) {
  const g = new THREE.Group();
  g.add(mesh(rounded(p.w, p.h, depth, 2), side, 0, 0, depth / 2));
  const inset = 0.96;
  const face = mesh(
    new THREE.PlaneGeometry(p.w * inset, p.h * inset),
    new THREE.MeshStandardMaterial({ map: canvasTexture(p.w, p.h, 6, (ctx) => paintFace(ctx, p)), roughness: 0.35 }),
    0,
    0,
    depth + 0.2,
  );
  face.castShadow = false;
  g.add(face);
  return g;
}

const LAMP: Record<string, string> = { green: "#1d9c5b", red: "#e0302b", orange: "#ff8a1f", dark: "#3a3a3d" };

function buildPart(p: Part): THREE.Object3D {
  if (p.kind === "meter") {
    const led = p.style?.startsWith("led");
    const dark = led || p.style === "sq" || p.style === "box";
    return faceBlock(p, p.style === "box" ? 4 : 11, dark ? black() : metal("#e8ebec", 0.2));
  }
  if (p.kind === "breaker") {
    const g = faceBlock(p, 13, metal("#f3f1ea"));
    const n = p.poles ?? 1;
    const tw = (p.w / n) * 0.5;
    for (let i = 0; i < n; i++) {
      const t = mesh(rounded(tw, p.h * 0.2, 9, 1.5), metal("#d63a2c"), (p.w / n) * (i + 0.5) - p.w / 2, p.h * 0.05, 16);
      t.rotation.x = -0.35;
      g.add(t);
    }
    return g;
  }
  if (p.kind === "rocker") {
    const g = faceBlock(p, 10, black());
    const t = mesh(rounded(p.w * 0.46, p.h * 0.26, 12, 2), metal("#34343a"), 0, p.h * 0.08, 13);
    t.rotation.x = -0.35;
    g.add(t);
    return g;
  }
  if (p.kind === "mccb") {
    const g = faceBlock(p, 18, black());
    g.add(mesh(rounded(p.w * 0.16, p.h * 0.2, 14, 2), metal(p.style === "black" ? "#e8e8ea" : "#3f7fd0"), 0, p.h * 0.02, 24));
    return g;
  }
  if (p.kind === "socket") return faceBlock(p, 5, metal(p.color ?? "#2b2b2e"));
  if (p.kind === "fan") return faceBlock({ ...p }, 2, metal("#d9d5c6"));
  if (p.kind === "slider") return mesh(rounded(p.w, p.h, 6, 1.5), metal("#d9dad6"), 0, 0, 5);

  const g = new THREE.Group();
  const color = LAMP[p.color ?? "red"] ?? LAMP.red;
  const glow = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: p.kind === "lamp" && p.color !== "dark" ? 0.55 : 0,
    roughness: 0.25,
  });
  if (p.kind === "knob") {
    const body = mesh(new THREE.CylinderGeometry(p.w / 2, p.w / 2, 26, 20), black(), 0, 0, 13);
    body.rotation.x = Math.PI / 2;
    g.add(body);
  } else if (p.style === "square") {
    g.add(mesh(rounded(p.w * 1.3, p.h * 1.3, 5, 1.2), p.w > 14 ? metal("#f4f4f2") : black(), 0, 0, 2.5), mesh(rounded(p.w * 0.9, p.h * 0.9, 5, 1), glow, 0, 0, 5));
  } else {
    const ring = mesh(new THREE.CylinderGeometry(p.w * 0.68, p.w * 0.72, 4, 28), p.w > 14 ? steel() : black(), 0, 0, 2);
    ring.rotation.x = Math.PI / 2;
    const dome = mesh(new THREE.SphereGeometry(p.w * 0.46, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), glow, 0, 0, 3.5);
    dome.rotation.x = Math.PI / 2;
    g.add(ring, dome);
  }
  return g;
}

/** Một tấm mặt: tấm tôn + hình in + các khối nổi. Tâm tấm đặt tại (x, y), mặt sau tại z */
function buildSheet(sheet: Sheet, color: string, thickness: number, x: number, y: number, z: number) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  if (thickness > 0) g.add(mesh(rounded(sheet.w, sheet.h, thickness, 1.5), metal(color, 0.34), 0, 0, thickness / 2));
  const ppm = Math.min(5, 2048 / Math.max(sheet.w, sheet.h));
  const print = mesh(
    new THREE.PlaneGeometry(sheet.w, sheet.h),
    new THREE.MeshStandardMaterial({
      map: canvasTexture(sheet.w, sheet.h, ppm, sheet.paint),
      transparent: true,
      roughness: 0.4,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
    0,
    0,
    thickness + 0.3,
  );
  print.castShadow = false;
  g.add(print);
  for (const p of sheet.parts) {
    const o = buildPart(p);
    o.position.x += p.x - sheet.w / 2;
    o.position.y += sheet.h / 2 - p.y;
    o.position.z += thickness;
    g.add(o);
  }
  return g;
}

function screw(x: number, y: number, z: number, r = 4) {
  const s = mesh(new THREE.CylinderGeometry(r, r, 2.4, 14), steel(), x, y, z);
  s.rotation.x = Math.PI / 2;
  return s;
}

/** Tay cầm hai bên: grip (nhựa đen bản to), slim (bản mảnh), rod (thanh tròn) */
function sideHandle(kind: string, length: number) {
  const g = new THREE.Group();
  if (kind === "rod") {
    g.add(mesh(new THREE.CylinderGeometry(4, 4, length * 0.86, 14), metal("#3b3d42", 0.3), 0, 0, 24));
    for (const y of [-1, 1]) {
      const arm = mesh(new THREE.CylinderGeometry(5.5, 5.5, 28, 14), black(), 0, (y * length * 0.86) / 2, 14);
      arm.rotation.x = Math.PI / 2;
      g.add(arm);
    }
    return g;
  }
  const L = length;
  const reach = kind === "slim" ? 20 : Math.min(30, length * 0.2);
  const shape = new THREE.Shape();
  shape.moveTo(0, -L / 2);
  shape.lineTo(reach, -L / 2 + reach * 0.45);
  shape.lineTo(reach, L / 2 - reach * 0.45);
  shape.lineTo(0, L / 2);
  shape.closePath();
  const hole = new THREE.Path();
  hole.moveTo(0.5, -L / 2 + 24);
  hole.lineTo(reach - 14, -L / 2 + 30);
  hole.lineTo(reach - 14, L / 2 - 30);
  hole.lineTo(0.5, L / 2 - 24);
  hole.closePath();
  if (L > 80) shape.holes.push(hole);
  const width = kind === "slim" ? 10 : Math.min(20, length * 0.12);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: width - 4, bevelEnabled: true, bevelSize: 2, bevelThickness: 2, bevelSegments: 2 });
  geometry.translate(0, 0, -(width - 4) / 2);
  geometry.rotateY(-Math.PI / 2);
  g.add(mesh(geometry, black()));
  return g;
}

/** Quai xách trên nóc, vắt ngang máy */
function topHandle(width: number) {
  const g = new THREE.Group();
  const half = width / 2;
  const rise = Math.min(30, width * 0.14);
  const curve = new THREE.CatmullRomCurve3(
    [
      [-half, 6],
      [-half * 0.72, 10],
      [-half * 0.35, rise],
      [half * 0.35, rise],
      [half * 0.72, 10],
      [half, 6],
    ].map(([x, y]) => new THREE.Vector3(x, y, 0)),
  );
  const strap = mesh(new THREE.TubeGeometry(curve, 40, 6, 10), black());
  strap.scale.z = 1.9;
  g.add(strap);
  for (const x of [-1, 1]) g.add(mesh(rounded(34, 12, 28, 4), black(), x * half, 6, 0));
  return g;
}

function caster(radius: number, color: string) {
  const g = new THREE.Group();
  const tyre = mesh(new THREE.CylinderGeometry(radius, radius, radius * 0.7, 28), metal(color, 0.6), 0, radius, 0);
  tyre.rotation.z = Math.PI / 2;
  const hub = mesh(new THREE.CylinderGeometry(radius * 0.36, radius * 0.36, radius * 0.78, 16), steel(), 0, radius, 0);
  hub.rotation.z = Math.PI / 2;
  g.add(tyre, hub);
  for (const x of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(2.5, radius * 1.15, radius * 0.9), steel(), x * radius * 0.44, radius * 1.45, 0));
  g.add(mesh(new THREE.BoxGeometry(radius * 1.5, 3, radius * 1.5), steel(), 0, radius * 2.05, 0));
  return g;
}

const WHEEL: Record<string, string> = { black: "#2b2b2e", white: "#eceae4", red: "#d5423c", gray: "#9a9b9c" };

function eyebolts(w: number, d: number, y: number) {
  return [-1, 1].flatMap((x) =>
    [-1, 1].map((z) => {
      const g = new THREE.Group();
      g.position.set(x * w * 0.42, y, z * d * 0.4);
      g.add(mesh(new THREE.CylinderGeometry(6, 8, 14, 14), steel(), 0, 7, 0), mesh(new THREE.TorusGeometry(15, 4, 12, 28), steel(), 0, 28, 0));
      return g;
    }),
  );
}

function halfBody(look: Look, w: number, d: number, h: number) {
  const g = new THREE.Group();
  const body = colorOf(look.body);
  const lidH = h * 0.11;
  const sheetH = h * (h <= 320 ? 0.46 : h > 700 ? 0.34 : 0.4);
  const lowerH = h - lidH - sheetH;
  g.add(mesh(rounded(w - 4, h - lidH, d - 4, 3), metal(body), 0, (h - lidH) / 2, 0));
  g.add(mesh(rounded(w, lidH, d, 4), metal(colorOf(look.lid, look.body)), 0, h - lidH / 2, 0));
  for (const x of [-0.42, -0.14, 0.14, 0.42]) {
    const s = mesh(new THREE.SphereGeometry(3.6, 12, 8), steel(), x * w, h, d / 2 - 14);
    g.add(s);
  }
  const front = d / 2 - 2;
  const sheetColor = look.panel ? colorOf(look.panel) : ["gray", "cream", "white"].includes(look.body) ? shade(body, look.model?.endsWith("II") ? 0.95 : 1.03) : "#f4f5f2";
  const sheetY = lowerH + sheetH / 2;
  g.add(buildSheet(halfSheet(look, w, sheetH), sheetColor, 5, 0, sheetY, front));
  g.add(buildSheet(lowerSheet(look, w - 6, lowerH), body, 0, 0, lowerH / 2, front));
  if (look.side)
    for (const x of [-1, 1]) {
      const handle = sideHandle(look.side, sheetH * 0.9);
      handle.position.set(x * (w / 2 - (look.side === "grip" ? 9 : 5)), sheetY, front + 5);
      g.add(handle);
    }
  return g;
}

function shade(hex: string, k: number) {
  const c = new THREE.Color(hex);
  return `#${c.multiplyScalar(k).getHexString()}`;
}

function wideBody(look: Look, w: number, d: number, h: number) {
  const g = new THREE.Group();
  const body = colorOf(look.body);
  g.add(mesh(rounded(w, h, d, 4), metal(body), 0, h / 2, 0));
  const sheetH = h * 0.82;
  const light = ["gray", "cream"].includes(look.body);
  g.add(buildSheet(halfSheet(look, w - 8, sheetH), light ? shade(body, 1.03) : "#f4f5f2", 4, 0, h * 0.49, d / 2));
  for (const x of [-1, 1]) {
    for (const y of [0.04, 0.14, 0.95]) g.add(screw(x * (w / 2 - 16), h * y, d / 2 + (y > 0.9 || y < 0.1 ? 1 : 5), 6));
    const handle = sideHandle("grip", sheetH * 0.56);
    handle.position.set(x * (w / 2 - 12), h * 0.62, d / 2 + 4);
    g.add(handle);
  }
  return g;
}

function towerBody(look: Look, w: number, d: number, h: number, sheetFor: (look: Look, w: number, h: number) => Sheet) {
  const g = new THREE.Group();
  const frame = colorOf(look.frame, look.body);
  const lidH = Math.max(16, h * 0.025);
  g.add(mesh(rounded(w - 6, h - lidH, d - 6, 3), metal(frame), 0, (h - lidH) / 2, 0));
  g.add(mesh(rounded(w, lidH, d, 3), metal(colorOf(look.lid, look.frame ?? look.body)), 0, h - lidH / 2, 0));
  const sw = w * 0.88;
  const sh = (h - lidH) * 0.965;
  const y = (h - lidH) / 2;
  g.add(buildSheet(sheetFor(look, sw, sh), colorOf(look.body), 4, 0, y, d / 2 - 3));
  for (const x of [-1, 1]) for (const t of [-0.475, -0.16, 0.16, 0.475]) g.add(screw(x * sw * 0.47, y + t * sh, d / 2 + 2, 4));
  if (look.side)
    for (const x of [-1, 1]) {
      const handle = sideHandle(look.side, h * 0.28);
      handle.position.set(x * sw * 0.47, h * 0.76, d / 2 + 1);
      g.add(handle);
    }
  return g;
}

/** Máy hoàn chỉnh. `size` trong userData là khối thân (mm), `lift` là chiều cao bánh xe hoặc chân đế */
export function buildMachine({ look, size }: Pick<Machine, "look" | "size">) {
  const { w, d, h } = size;
  const root = new THREE.Group();
  const inner = new THREE.Group();
  const count = look.shape === "triple" ? 3 : 1;
  const radius = look.wheels ? (w >= 450 || h > 900 ? 34 : 26) : 0;
  const lift = look.wheels ? radius * 2.1 : 7;

  for (let i = 0; i < count; i++) {
    const cab = new THREE.Group();
    cab.position.x = (i - (count - 1) / 2) * (w + 8);
    const body =
      look.shape === "half"
        ? halfBody(look, w, d, h)
        : look.shape === "wide"
          ? wideBody(look, w, d, h)
          : look.shape === "fans"
            ? towerBody(look, w, d, h, fanSheet)
            : towerBody(look, w, d, h, (l, sw, sh) => towerSheet(l, sw, sh, count === 3 && i !== 1));
    body.position.y = lift;
    cab.add(body);
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        const px = x * (w / 2 - Math.max(34, w * 0.12));
        const pz = z * (d / 2 - Math.max(40, d * 0.1));
        if (look.wheels) {
          const c = caster(radius, WHEEL[look.wheels] ?? WHEEL.black);
          c.position.set(px, 0, pz);
          c.rotation.y = x * 0.35;
          cab.add(c);
        } else cab.add(mesh(new THREE.CylinderGeometry(11, 13, 7, 18), black(), px, 3.5, pz));
      }
    if (look.eyes) cab.add(...eyebolts(w, d, lift + h));
    const handles = look.top ?? 0;
    for (let k = 0; k < handles; k++) {
      const t = topHandle(w * 0.56);
      t.position.set(0, lift + h, handles === 1 ? d * 0.12 : (k ? -1 : 1) * d * 0.27);
      cab.add(t);
    }
    inner.add(cab);
  }
  inner.scale.setScalar(UNIT);
  root.add(inner);
  root.userData = { lift, totalWidth: count * w + (count - 1) * 8 };
  return root;
}

const ORANGE = "#ea8421";

function pill(label: string, height: number) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  const font = "700 64px Arial, Helvetica, sans-serif";
  ctx.font = font;
  const w = Math.ceil(ctx.measureText(label).width) + 76;
  canvas.width = w;
  canvas.height = 116;
  ctx.font = font;
  roundRect(ctx, w / 2, 58, w - 10, 104, 34);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#c8702a";
  ctx.stroke();
  ctx.fillStyle = "#3a2417";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, w / 2, 62);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, toneMapped: false, transparent: true }));
  sprite.scale.set((height * w) / 116, height, 1);
  sprite.renderOrder = 10;
  return sprite;
}

export interface Dimensions {
  group: THREE.Group;
  /** 0 → ẩn, 1 → hiện đủ; ba đường lần lượt mọc ra */
  setProgress: (t: number) => void;
}

/** Đường kích thước cam có mũi tên, đường gióng và nhãn "Cao 520 mm" */
export function buildDimensions({ size, known }: Machine, lift: number): Dimensions {
  const { w, d, h } = { w: size.w * UNIT, d: size.d * UNIT, h: size.h * UNIT };
  const y0 = lift * UNIT;
  const big = Math.max(w, d, h);
  const off = big * 0.13;
  const r = big * 0.0045;
  const group = new THREE.Group();
  const material = new THREE.MeshBasicMaterial({ color: ORANGE, toneMapped: false });
  const stick = (a: THREE.Vector3, b: THREE.Vector3, radius: number) => {
    const dir = b.clone().sub(a);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, dir.length(), 8), material);
    m.position.copy(a).lerp(b, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return m;
  };
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const pushX = V(off, 0, 0);
  const lines = [
    known.h && { label: `Cao ${size.h} mm`, a: V(-w / 2, y0, d / 2), b: V(-w / 2, y0 + h, d / 2), push: V(-off * 1.3, 0, 0) },
    known.w && { label: `Rộng ${size.w} mm`, a: V(-w / 2, 0, d / 2), b: V(w / 2, 0, d / 2), push: V(0, 0, off * 1.25) },
    known.d && { label: `Sâu ${size.d} mm`, a: V(w / 2, 0, d / 2), b: V(w / 2, 0, -d / 2), push: pushX },
  ].filter((l) => !!l);

  const items = lines.map(({ label, a, b, push }) => {
    const g = new THREE.Group();
    const p = a.clone().add(push);
    const q = b.clone().add(push);
    const mid = p.clone().lerp(q, 0.5);
    const line = new THREE.Group();
    line.position.copy(mid);
    const from = p.sub(mid);
    const to = q.sub(mid);
    line.add(stick(from, to, r));
    const dir = to.clone().normalize();
    for (const [end, sign] of [
      [to, 1],
      [from, -1],
    ] as const) {
      const size = r * 7;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(size * 0.42, size, 16), material);
      cone.position.copy(end).addScaledVector(dir, (-sign * size) / 2);
      cone.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().multiplyScalar(sign));
      line.add(cone);
    }
    const over = 1.22;
    for (const e of [a, b]) g.add(stick(e.clone().addScaledVector(push, 0.12), e.clone().addScaledVector(push, over), r * 0.5));
    const tag = pill(label, big * 0.075);
    tag.position.copy(mid);
    g.add(line, tag);
    group.add(g);
    return { g, line, tag };
  });

  return {
    group,
    setProgress(t) {
      items.forEach(({ g, line, tag }, i) => {
        const k = Math.min(1, Math.max(0, t * items.length - i));
        const e = 1 - (1 - k) ** 3;
        g.visible = k > 0;
        line.scale.setScalar(Math.max(0.001, e));
        tag.material.opacity = Math.min(1, Math.max(0, k * 2 - 1));
      });
    },
  };
}

/** Các điểm cần lọt khung: góc thân máy, cộng hai đầu và nhãn của từng đường kích thước */
export function framePoints({ size, known }: Machine, totalWidth: number, lift: number, withDims: boolean) {
  const big = Math.max(size.w, size.d, size.h);
  const x = totalWidth / 2 + 14;
  const z = size.d / 2;
  const front = z + 34;
  const top = size.h + lift + 36;
  const points = [-x, x].flatMap((a) => [0, top].flatMap((b) => [-z, front].map((c) => [a, b, c])));
  if (withDims) {
    const tag = big * 0.17;
    const mid = lift + size.h / 2;
    if (known.h) points.push([-size.w / 2 - big * 0.17 - tag, mid, z]);
    if (known.w) points.push([-size.w / 2, 0, z + big * 0.2], [size.w / 2, 0, z + big * 0.2], [0, -big * 0.04, z + big * 0.18]);
    if (known.d) points.push([size.w / 2 + big * 0.13 + tag, 0, 0], [size.w / 2 + big * 0.16, 0, -z], [size.w / 2 + big * 0.16, 0, z]);
  }
  return points.map(([a, b, c]) => new THREE.Vector3(a, b, c).multiplyScalar(UNIT));
}

/** Khoảng cách camera nhỏ nhất để mọi điểm nằm trong khung, nhìn từ hướng (azimuth, polar) */
export function fitDistance(camera: THREE.PerspectiveCamera, target: THREE.Vector3, points: THREE.Vector3[], azimuth: number, elevation: number, margin = 1.06) {
  const back = new THREE.Vector3(Math.sin(azimuth) * Math.cos(elevation), Math.sin(elevation), Math.cos(azimuth) * Math.cos(elevation));
  const right = new THREE.Vector3(Math.cos(azimuth), 0, -Math.sin(azimuth));
  const up = new THREE.Vector3().crossVectors(back, right);
  const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / margin;
  return Math.max(
    ...points.map((p) => {
      const v = p.clone().sub(target);
      return v.dot(back) + Math.max(Math.abs(v.dot(up)) / tan, Math.abs(v.dot(right)) / (tan * camera.aspect));
    }),
  );
}

export function placeCamera(camera: THREE.PerspectiveCamera, target: THREE.Vector3, distance: number, azimuth: number, elevation: number) {
  camera.position.set(
    target.x + distance * Math.sin(azimuth) * Math.cos(elevation),
    target.y + distance * Math.sin(elevation),
    target.z + distance * Math.cos(azimuth) * Math.cos(elevation),
  );
  camera.lookAt(target);
}

export function disposeTree(root: THREE.Object3D) {
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh || o instanceof THREE.Sprite)) return;
    if (o instanceof THREE.Mesh) o.geometry.dispose();
    for (const m of [o.material].flat() as (THREE.Material & { map?: THREE.Texture | null })[]) {
      m.map?.dispose();
      m.dispose();
    }
  });
}

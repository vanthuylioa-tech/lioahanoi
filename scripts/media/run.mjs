/**
 * npm run media -- <slug> …            dựng ảnh 3D và video giới thiệu cho vài máy: đọc máy và hồ sơ 3D qua API
 *                                       của web, dựng xong tải lên thư mục ảnh của web (MEDIA_DIR) và lưu vào MySQL.
 *                                       Dựng lại thì ảnh 3D và video giới thiệu cũ bị thay. Không ghi gì vào git.
 * npm run media -- --preview <slug>    chỉ dựng ảnh 3D vào thư mục tạm để so với ảnh gốc, không tải lên
 *
 * Cần CONTENT_API_URL và CONTENT_API_KEY trong .env.local, và Chrome (đặt CHROME_PATH nếu cài chỗ khác).
 * `--api` vẫn nhận cho lệnh cũ, không đổi gì.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { openPage } from "./browser.mjs";

const args = process.argv.slice(2);
const preview = args.includes("--preview");
const only = args.filter((a) => !a.startsWith("--"));

/** Sản phẩm thêm qua API (kể cả đang ẩn), đọc từ web thật */
const api = async (pathname, init = {}) => {
  const res = await fetch(`${process.env.CONTENT_API_URL}${pathname}`, {
    ...init,
    headers: { Authorization: `Bearer ${process.env.CONTENT_API_KEY}`, ...init.headers },
  });
  const body = await res.json().catch(() => null);
  if (!body?.ok) {
    const detail = body?.fieldErrors ? ` ${JSON.stringify(body.fieldErrors)}` : "";
    throw new Error(`${pathname}: ${body?.error ?? `HTTP ${res.status}`}${detail}`);
  }
  return body.data;
};

async function apiProducts(slugs) {
  if (!slugs.length) throw new Error("Thiếu slug: npm run media -- --api <slug>");
  if (!process.env.CONTENT_API_URL || !process.env.CONTENT_API_KEY) {
    throw new Error("Thiếu CONTENT_API_URL hoặc CONTENT_API_KEY trong .env.local");
  }
  return Promise.all(slugs.map((slug) => api(`/api/content/products/${slug}`)));
}

/** Tải một file đã dựng lên thư mục ảnh của web, trả về đường dẫn /media/… */
async function upload(file) {
  const name = path.basename(file);
  const data = await api(`/api/content/media?name=${encodeURIComponent(name)}`, {
    method: "PUT",
    body: fs.readFileSync(file),
    headers: { "Content-Type": "application/octet-stream" },
  });
  return data.url;
}

const todo = await apiProducts(only);

// Dựng vào thư mục tạm rồi tải lên web
const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "lioa-media-"));
for (const dir of ["3d", "videos"]) fs.mkdirSync(path.join(outDir, dir), { recursive: true });
const saveTo = (dir) => (name, data) => fs.writeFileSync(path.join(outDir, dir, path.basename(name)), data);

const stills = await openPage("scripts/media/still.ts", { onSave: saveTo("3d") });
for (const p of todo) await stills.evaluate(`still(${JSON.stringify(p)}, { w: 1040, h: 760 })`);
await stills.close();
if (preview) {
  for (const p of todo) console.log(path.join(outDir, "3d", `${p.slug}.webp`));
  process.exit(0);
}

const films = await openPage("scripts/media/film.ts", { onSave: saveTo("videos") });
for (const [i, p] of todo.entries()) {
  const { seconds } = await films.evaluate(`film(${JSON.stringify(p)})`);
  const mp4 = path.join(outDir, "videos", `${p.slug}.mp4`);
  const kb = Math.round(fs.statSync(mp4).size / 1024);
  const [stillImage, src, poster] = await Promise.all(
    [path.join(outDir, "3d", `${p.slug}.webp`), mp4, path.join(outDir, "videos", `${p.slug}.webp`)].map(upload),
  );
  await api(`/api/content/products/${p.slug}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ stillImage, introVideo: { src, poster, seconds } }),
  });
  console.log(`${i + 1}/${todo.length}  ${seconds}s  ${kb} KB  ${p.slug}\n     3D: ${stillImage}\n     video: ${src}\n     ảnh bìa: ${poster}`);
}
await films.close();
fs.rmSync(outDir, { recursive: true, force: true });

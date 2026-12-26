import { access, mkdir, mkdtemp, readdir, rm, stat, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { GET } from "@/app/media/[...path]/route";
import { imageVariant, warmImageVariants } from "./image-variants";

let root: string;
let source: string;

beforeAll(async () => {
  root = await mkdtemp(path.join(tmpdir(), "lioa-media-"));
  vi.stubEnv("MEDIA_DIR", root);
  source = path.join(root, "image/2026/may.webp");
  await mkdir(path.dirname(source), { recursive: true });
  await sharp({ create: { width: 1000, height: 500, channels: 3, background: "#c9332f" } }).webp().toFile(source);
});
afterAll(async () => {
  vi.unstubAllEnvs();
  await rm(root, { recursive: true, force: true });
});

const get = (query: string, accept = "image/avif,image/webp") =>
  GET(new Request(`https://x.vn/media/image/2026/may.webp${query}`, { headers: { accept } }), {
    params: Promise.resolve({ path: ["image", "2026", "may.webp"] }),
  });

it("nén một lần rồi dùng lại; ảnh gốc đổi thì nén lại", async () => {
  const [a, b] = await Promise.all([imageVariant(source, 640, "avif"), imageVariant(source, 640, "avif")]);
  expect(a).toBe(b);
  expect((await sharp(a).metadata()).width).toBe(640);
  const first = (await stat(a)).mtimeMs;
  await imageVariant(source, 640, "avif");
  expect((await stat(a)).mtimeMs).toBe(first);
  const later = new Date(Date.now() + 5000);
  await utimes(source, later, later);
  await imageVariant(source, 640, "avif");
  expect((await stat(a)).mtimeMs).toBeGreaterThan(first);
  await utimes(source, new Date(0), new Date(0));
});

it("ảnh hỏng báo lỗi, không để lại file dở và không làm kẹt hàng chờ", async () => {
  const broken = path.join(root, "image/2026/hong.png");
  await writeFile(broken, "không phải ảnh");
  await expect(imageVariant(broken, 384, "webp")).rejects.toThrow();
  await expect(imageVariant(source, 384, "webp")).resolves.toContain("w384");
  const left = await readdir(path.join(root, ".cache"), { recursive: true });
  expect(left.filter((f) => f.endsWith(".tmp"))).toEqual([]);
});

it("/media chọn AVIF hoặc WebP theo trình duyệt, từ chối cỡ lạ, không có ?w thì trả ảnh gốc", async () => {
  const avif = await get("?w=640");
  expect([avif.headers.get("content-type"), avif.headers.get("vary")]).toEqual(["image/avif", "Accept"]);
  expect((await sharp(Buffer.from(await avif.arrayBuffer())).metadata()).width).toBe(640);
  expect((await get("?w=640", "image/webp,*/*")).headers.get("content-type")).toBe("image/webp");
  expect((await get("?w=641")).status).toBe(400);
  const original = await get("");
  expect(Number(original.headers.get("content-length"))).toBe((await stat(source)).size);
  await original.body?.cancel();
});

it("nén sẵn bỏ qua thư mục .cache và ảnh hỏng", async () => {
  await warmImageVariants(0);
  const files = await readdir(path.join(root, ".cache/w1080"), { recursive: true });
  expect(files.filter((f) => f.endsWith(".avif"))).toEqual([path.join("image", "2026", "may.webp.avif")]);
});

it("nén sẵn: khoá cũ của web đã tắt thì bỏ qua, xong thì trả khoá", async () => {
  const lock = path.join(root, ".cache/.dang-nen");
  await writeFile(lock, "1");
  const old = new Date(Date.now() - 10 * 60_000);
  await utimes(lock, old, old);
  await rm(path.join(root, ".cache/w1080"), { recursive: true });
  await warmImageVariants(0);
  expect(await readdir(path.join(root, ".cache/w1080/image/2026"))).toEqual(["may.webp.avif"]);
  await expect(access(lock)).rejects.toThrow();
});

import "server-only";
import { execFile } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdir, readdir, rename, rm, stat, utimes, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { DEVICE_SIZES, SMALL_SIZES } from "@/lib/image-sizes";
import { mediaRoot } from "./media";

/**
 * Ảnh thu nhỏ, nén một lần rồi giữ trên ổ đĩa. Hostinger cho ít RAM nhưng CPU và ổ đĩa gần như rảnh, nên:
 * - nén trong tiến trình con rồi tắt. Nén ngay trong web thì RAM phình 550–740 MB mỗi web và không trả lại;
 * - mỗi lúc chỉ nén một ảnh, một luồng;
 * - lưu trong MEDIA_DIR/.cache: deploy không mất, các web chung MEDIA_DIR chỉ phải nén một lần;
 * - lúc rảnh thì nén sẵn (warmImageVariants), khách mở trang không phải chờ; mỗi lúc chỉ một web nén sẵn.
 */
export type VariantFormat = "avif" | "webp";

const CACHE_DIR = ".cache";
/** Nén sẵn mọi cỡ, cỡ điện thoại và máy tính hay dùng nhất làm trước */
const COMMON_WIDTHS = [640, 384, 1080, 128];
const WARM_WIDTHS = [...new Set([...COMMON_WIDTHS, ...DEVICE_SIZES, ...SMALL_SIZES])];
const SOURCE = /\.(webp|jpe?g|png|avif)$/i;

type Job = { source: string; temp: string; width: number; format: VariantFormat };

/** Chạy trong tiến trình con: nén lần lượt, in ra 1 (được) hoặc 0 (ảnh hỏng) cho từng ảnh */
const ENCODER = `
const sharp = require("sharp");
sharp.cache(false);
sharp.concurrency(1);
(async () => {
  const done = [];
  for (const { source, temp, width, format } of JSON.parse(process.argv[1])) {
    const image = sharp(source).rotate().resize({ width, withoutEnlargement: true });
    const encoded = format === "avif" ? image.avif({ quality: 50, effort: 3 }) : image.webp({ quality: 75 });
    done.push(await encoded.toFile(temp).then(() => 1, () => 0));
  }
  process.stdout.write(JSON.stringify(done));
})();
`;
const run = promisify(execFile);

async function encode(jobs: Job[]): Promise<boolean[]> {
  const { stdout } = await run(process.execPath, ["-e", ENCODER, JSON.stringify(jobs)], {
    cwd: process.cwd(),
    // MALLOC_ARENA_MAX: glibc giữ ít RAM thừa hơn. NODE_OPTIONS của web không áp cho tiến trình con.
    env: { ...process.env, NODE_OPTIONS: "", MALLOC_ARENA_MAX: "2", UV_THREADPOOL_SIZE: "1" },
    timeout: 120_000,
  });
  return (JSON.parse(stdout) as number[]).map(Boolean);
}

let queue: Promise<unknown> = Promise.resolve();
const running = new Map<string, Promise<string>>();

/** Xếp hàng: việc sau chờ việc trước xong, kể cả khi việc trước lỗi */
function enqueue<T>(job: () => Promise<T>): Promise<T> {
  const result = queue.then(job, job);
  queue = result.catch(() => {});
  return result;
}

const modified = async (file: string) => (await stat(file).catch(() => null))?.mtimeMs ?? null;

const targetOf = (source: string, width: number, format: VariantFormat) =>
  path.join(mediaRoot(), CACHE_DIR, `w${width}`, `${path.relative(mediaRoot(), source)}.${format}`);

async function isFresh(source: string, target: string) {
  const [made, original] = await Promise.all([modified(target), modified(source)]);
  return made !== null && original !== null && made >= original;
}

/** Nén một loạt ảnh trong một tiến trình con. Trả về từng ảnh có nén được không. */
async function makeVariants(wanted: { source: string; target: string; width: number; format: VariantFormat }[]) {
  const jobs = wanted.map((w) => ({ ...w, temp: `${w.target}.${randomBytes(4).toString("hex")}.tmp` }));
  try {
    for (const { target } of jobs) await mkdir(path.dirname(target), { recursive: true });
    const made = await encode(jobs.map(({ source, temp, width, format }) => ({ source, temp, width, format })));
    // Đổi tên sau khi ghi xong, để web khác không đọc phải file dở
    for (const [i, { temp, target }] of jobs.entries()) if (made[i]) await rename(temp, target);
    return made;
  } finally {
    await Promise.all(jobs.map(({ temp }) => rm(temp, { force: true })));
  }
}

/** Đường dẫn file ảnh rộng `width` của ảnh gốc `source` (nằm trong MEDIA_DIR); chưa có thì nén */
export async function imageVariant(source: string, width: number, format: VariantFormat): Promise<string> {
  const target = targetOf(source, width, format);
  if (await isFresh(source, target)) return target;

  // Nhiều khách mở cùng một ảnh thì chờ chung một lần nén
  let job = running.get(target);
  if (!job) {
    job = enqueue(async () => {
      const [made] = await makeVariants([{ source, target, width, format }]);
      if (!made) throw new Error(`Không nén được ${source}`);
      return target;
    }).finally(() => running.delete(target));
    running.set(target, job);
  }
  return job;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms).unref());
/** Web giữ khoá bị tắt giữa chừng (deploy) thì sau chừng này web khác được nén tiếp */
const LOCK_STALE_MS = 3 * 60_000;

/** Khoá bằng file, chung cho mọi tiến trình và mọi web dùng chung MEDIA_DIR */
async function takeLock(lock: string) {
  const held = await modified(lock);
  if (held !== null && Date.now() - held > LOCK_STALE_MS) await rm(lock, { force: true });
  await mkdir(path.dirname(lock), { recursive: true });
  return writeFile(lock, String(process.pid), { flag: "wx" }).then(
    () => true,
    () => false,
  );
}

/** Nén sẵn mọi ảnh trong MEDIA_DIR, mỗi loạt `batch` ảnh một tiến trình con. Ảnh hỏng thì bỏ qua. */
export async function warmImageVariants(pauseMs = 2000, batch = 10) {
  const root = mediaRoot();
  const lock = path.join(root, CACHE_DIR, ".dang-nen");
  while (!(await takeLock(lock))) await sleep(LOCK_STALE_MS);
  try {
    const entries = await readdir(root, { recursive: true, withFileTypes: true }).catch(() => []);
    const sources = entries
      .filter((e) => e.isFile() && SOURCE.test(e.name) && !e.name.startsWith("."))
      .map((e) => path.join(e.parentPath, e.name))
      .filter((file) => !path.relative(root, file).split(path.sep).some((part) => part.startsWith(".")));
    const missing = [];
    for (const width of WARM_WIDTHS) {
      for (const source of sources) {
        const target = targetOf(source, width, "avif");
        if (!(await isFresh(source, target))) missing.push({ source, target, width, format: "avif" as const });
      }
    }
    for (let i = 0; i < missing.length; i += batch) {
      await utimes(lock, new Date(), new Date()).catch(() => {});
      await makeVariants(missing.slice(i, i + batch)).catch(() => {});
      await sleep(pauseMs);
    }
  } finally {
    await rm(lock, { force: true });
  }
}

/**
 * Dọn bài mô tả của các sản phẩm chuyển từ web WordPress cũ (quy tắc ở scripts/mo-ta/clean.ts).
 *
 *   npm run don:mo-ta                 xem trước: ghi .data/don-mo-ta/xem-truoc.txt, không sửa gì trên web
 *   npm run don:mo-ta -- --ghi        ghi thật, sau khi lưu bản cũ vào .data/don-mo-ta/ban-cu-<giờ>.json
 *   npm run don:mo-ta -- --khoi-phuc=<file bản cũ>   trả lại nguyên như trước khi dọn
 *   thêm --chi=<slug>                 chỉ làm một sản phẩm
 *
 * Đọc, ghi qua API nội dung: cần CONTENT_API_URL, CONTENT_API_KEY trong .env.local. Chạy lại nhiều lần là an toàn.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ContentBlock, Product } from "../src/lib/types";
import { cleanBlocks, cleanText, tidy } from "./mo-ta/clean";

type Text = Pick<Product, "headline" | "description" | "body">;

const args = process.argv.slice(2);
const option = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = path.resolve(import.meta.dirname, "../.data/don-mo-ta");
const base = (process.env.CONTENT_API_URL || "").replace(/\/$/, "");
const headers = { Authorization: `Bearer ${process.env.CONTENT_API_KEY}`, "Content-Type": "application/json" };

async function api<T>(pathname: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${base}${pathname}`, { ...init, headers });
  const json = (await res.json().catch(() => null)) as { ok: boolean; data: T; error?: string; fieldErrors?: unknown } | null;
  if (!json?.ok) throw new Error(`${pathname}: ${json?.error ?? `HTTP ${res.status}`} ${JSON.stringify(json?.fieldErrors ?? "")}`);
  return json.data;
}

const save = (slug: string, text: Text) =>
  api(`/api/content/products/${slug}`, { method: "PATCH", body: JSON.stringify(text) });

const lines = (blocks: ContentBlock[]) =>
  blocks.flatMap((b) => (b.type === "list" ? b.items.map((i) => `  • ${i}`) : [b.type === "heading" ? `# ${b.text}` : b.text]));

/** So theo chữ hiện ra: MySQL trả JSON với thứ tự trường khác nên không so nguyên khối được */
const same = (a: Text, b: Text) =>
  a.headline === b.headline && a.description === b.description && lines(a.body).join("\n") === lines(b.body).join("\n");

/** Bài chép nhầm mã của máy khác */
const WRONG_MODEL: Record<string, [string, string]> = {
  "on-ap-lioa-15kva-15kw-the-he-2-dri-15000-ii-doi-moi-nhat-2023-2024-day-dong-100": ["DRI – 20000 II", "DRI – 15000 II"],
};

function cleaned(p: Product): Text {
  const [wrong, right] = WRONG_MODEL[p.slug] ?? [];
  const fix = (text: string) => (wrong && right ? text.replaceAll(wrong, right) : text);
  return {
    headline: tidy(p.headline),
    // Mô tả ngắn không được để trống: hỏng hết thì dùng tiêu đề
    description: cleanText(p.description) ?? tidy(p.headline),
    body: cleanBlocks(p.body).map((b) => (b.type === "list" ? { ...b, items: b.items.map(fix) } : { ...b, text: fix(b.text) })),
  };
}

async function restore(file: string) {
  const backup = JSON.parse(await readFile(file, "utf8")) as Record<string, Text>;
  for (const [slug, text] of Object.entries(backup)) {
    await save(slug, text);
    console.log("Đã trả lại", slug);
  }
}

async function main() {
  if (!base || !process.env.CONTENT_API_KEY) throw new Error("Thiếu CONTENT_API_URL hoặc CONTENT_API_KEY trong .env.local");
  const backupFile = option("khoi-phuc");
  if (backupFile) return restore(backupFile);

  const only = option("chi");
  const slugs = only
    ? [only]
    : [...(await (await fetch(`${base}/sitemap.xml`)).text()).matchAll(/\/san-pham\/([a-z0-9-]+)</g)].map((m) => m[1]);
  if (slugs.length === 0) throw new Error("Không đọc được danh sách sản phẩm trong sitemap");

  const backup: Record<string, Text> = {};
  const updates: Record<string, Text> = {};
  const report: string[] = [];
  for (const slug of slugs) {
    const p = await api<Product>(`/api/content/products/${slug}`);
    const before: Text = { headline: p.headline, description: p.description, body: p.body };
    const after = cleaned(p);
    if (same(before, after)) continue;
    backup[slug] = before;
    updates[slug] = after;
    const kept = new Set(lines(after.body));
    const old = new Set(lines(before.body));
    report.push(
      `=== ${p.name} — /san-pham/${slug}`,
      ...(before.headline === after.headline ? [] : [`Tiêu đề: ${before.headline}`, `     → ${after.headline}`]),
      ...(before.description === after.description ? [] : [`Mô tả: ${before.description}`, `   → ${after.description}`]),
      ...lines(before.body).filter((l) => !kept.has(l)).map((l) => `- ${l}`),
      ...lines(after.body).filter((l) => !old.has(l)).map((l) => `+ ${l}`),
      "",
    );
  }

  await mkdir(OUT, { recursive: true });
  await writeFile(path.join(OUT, "xem-truoc.txt"), report.join("\n"));
  console.log(`${slugs.length} sản phẩm, ${Object.keys(updates).length} cần dọn. Xem ${path.join(OUT, "xem-truoc.txt")}`);
  if (!args.includes("--ghi")) return;

  const file = path.join(OUT, `ban-cu-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  await writeFile(file, JSON.stringify(backup, null, 1));
  console.log("Bản cũ:", file);
  for (const [slug, text] of Object.entries(updates)) {
    await save(slug, text);
    console.log("Đã dọn", slug);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});

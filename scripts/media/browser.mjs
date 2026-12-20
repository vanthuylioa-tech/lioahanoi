/**
 * Mở Chrome ẩn và chạy một trang dựng từ TypeScript trong src/ (gói bằng esbuild).
 * Dùng cho `npm run media`: vẽ ảnh 3D và quay video giới thiệu.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { build } from "esbuild";

const root = path.resolve(import.meta.dirname, "../..");
const chromePath = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

/** `onSave(name, buffer)` nhận file trang gửi về bằng `fetch("/save/<tên>", { method: "POST" })` */
export async function openPage(entry, { onSave }) {
  const bundle = await build({
    entryPoints: [path.join(root, entry)],
    bundle: true,
    write: false,
    format: "iife",
    target: "chrome120",
    tsconfig: path.join(root, "tsconfig.json"),
    define: { "process.env.NODE_ENV": '"production"', "process.env": "{}" },
    logLevel: "error",
  });
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (req.method === "POST" && url.startsWith("/save/")) {
      const chunks = [];
      req.on("data", (c) => chunks.push(c));
      req.on("end", () => {
        onSave(url.slice(6), Buffer.concat(chunks));
        res.end("ok");
      });
      return;
    }
    if (url === "/") return res.setHeader("content-type", "text/html; charset=utf-8").end('<!doctype html><meta charset="utf-8"><body><script src="/app.js"></script>');
    if (url === "/app.js") return res.setHeader("content-type", "text/javascript; charset=utf-8").end(bundle.outputFiles[0].text);
    // Ảnh tải lên web thật (ví dụ ảnh từ nhóm Telegram) nằm ở MEDIA_DIR trên máy chủ: lấy qua mạng
    if (url.startsWith("/media/")) {
      const origin = process.env.CONTENT_API_URL || "https://lioahanoi.com";
      fetch(origin + url)
        .then(async (r) => {
          if (!r.ok) return res.writeHead(404).end();
          res.setHeader("content-type", r.headers.get("content-type") ?? "application/octet-stream");
          res.end(Buffer.from(await r.arrayBuffer()));
        })
        .catch(() => res.writeHead(502).end());
      return;
    }
    const file = path.join(root, "public", path.normalize(url));
    if (!file.startsWith(path.join(root, "public") + path.sep) || !fs.existsSync(file)) return res.writeHead(404).end();
    res.end(fs.readFileSync(file));
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));

  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "media-"));
  const chrome = spawn(chromePath, ["--headless=new", "--remote-debugging-port=0", "--no-first-run", "--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", `--user-data-dir=${profile}`, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  const wsUrl = await new Promise((resolve, reject) => {
    let log = "";
    chrome.stderr.on("data", (d) => {
      log += d;
      const m = log.match(/ws:\/\/\S+/);
      if (m) resolve(m[0]);
    });
    chrome.once("error", reject);
    setTimeout(() => reject(new Error("Không mở được Chrome")), 20000).unref();
  });
  const ws = new WebSocket(wsUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const pending = new Map();
  let loaded;
  const ready = new Promise((r) => (loaded = r));
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id) {
      const [resolve, reject] = pending.get(m.id);
      pending.delete(m.id);
      return m.error ? reject(new Error(m.error.message)) : resolve(m.result);
    }
    if (m.method === "Page.loadEventFired") loaded();
    if (m.method === "Runtime.exceptionThrown") console.error("Lỗi trong trang:", m.params.exceptionDetails.exception?.description);
    if (m.method === "Runtime.consoleAPICalled" && m.params.type !== "debug") console.log(...m.params.args.map((a) => a.value ?? a.description));
  };
  const send = (method, params = {}, sessionId) =>
    new Promise((a, b) => {
      pending.set(++id, [a, b]);
      ws.send(JSON.stringify({ id, method, params, sessionId }));
    });
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  await send("Page.enable", {}, sessionId);
  await send("Runtime.enable", {}, sessionId);
  await send("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/` }, sessionId);
  await ready;

  return {
    async evaluate(expression) {
      const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }, sessionId);
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
      return r.result.value;
    },
    async close() {
      const gone = new Promise((r) => chrome.once("exit", r));
      await send("Browser.close").catch(() => {});
      await gone;
      server.close();
      server.closeAllConnections();
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
    },
  };
}

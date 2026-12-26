import "server-only";

/**
 * Hostinger tắt web sau 5 phút không có khách; người vào kế tiếp phải chờ web khởi động lại.
 * Ba web gọi nhau (và tự gọi mình) mỗi 4 phút: không web nào bị tắt, web lỡ tắt thì web khác đánh thức.
 */
const SITES = ["https://lioacu.com", "https://lioahanoi.com", "https://lioachinhhang.com"];
const EVERY_MS = 4 * 60 * 1000;

export async function pingSites() {
  await Promise.allSettled(
    SITES.map(async (site) => {
      const response = await fetch(`${site}/api/health`, { cache: "no-store", signal: AbortSignal.timeout(20_000) });
      await response.body?.cancel();
    }),
  );
}

export function startKeepAlive() {
  setInterval(() => void pingSites(), EVERY_MS).unref();
}

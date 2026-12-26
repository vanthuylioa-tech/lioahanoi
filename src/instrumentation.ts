/** Chạy một lần khi máy chủ khởi động. Chỉ làm trên máy chủ thật (có MySQL), không làm khi chạy thử hay build. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "production") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  if (!process.env.DATABASE_URL && !process.env.DB_HOST) return;

  const [{ startKeepAlive }, { warmPages }, { warmImageVariants }] = await Promise.all([
    import("@/server/keep-alive"),
    import("@/server/warm-pages"),
    import("@/server/image-variants"),
  ]);
  startKeepAlive();
  // Chờ web phục vụ khách ổn định, rồi dùng CPU rảnh dựng sẵn trang và nén sẵn ảnh, lần lượt từng việc
  setTimeout(() => void warmPages().then(() => warmImageVariants()), 60_000).unref();
}

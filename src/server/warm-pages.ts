import "server-only";
import { site } from "@/content/site";

/**
 * Mở lần lượt mọi trang trong sitemap để Next dựng sẵn và ghi ra ổ đĩa. Deploy xoá các trang đã dựng,
 * nên không làm việc này thì khách đầu tiên của mỗi trang phải chờ đọc MySQL và dựng trang.
 */
export async function warmPages(pauseMs = 300) {
  const open = (url: string) => fetch(url, { cache: "no-store", signal: AbortSignal.timeout(20_000) });
  const sitemap = await open(`${site.url}/sitemap.xml`)
    .then((r) => (r.ok ? r.text() : ""))
    .catch(() => "");
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).filter((url) => url.startsWith(site.url));
  for (const url of urls) {
    // Đọc hết nội dung để trang được dựng xong rồi mới sang trang sau
    await open(url)
      .then((r) => r.arrayBuffer())
      .catch(() => {});
    await new Promise((resolve) => setTimeout(resolve, pauseMs));
  }
  return urls.length;
}

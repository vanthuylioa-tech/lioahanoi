import { afterEach, expect, it, vi } from "vitest";
import { site } from "@/content/site";
import { warmPages } from "./warm-pages";

afterEach(() => vi.unstubAllGlobals());

it("mở lần lượt từng trang của web mình, trang lỗi không làm dừng", async () => {
  const opened: string[] = [];
  let active = 0;
  vi.stubGlobal("fetch", async (url: string) => {
    if (url.endsWith("/sitemap.xml")) {
      return new Response(["/a", "/b", "/c"].map((p) => `<loc>${site.url}${p}</loc>`).join("") + "<loc>https://khac.vn/x</loc>");
    }
    expect(++active).toBe(1);
    await new Promise((resolve) => setTimeout(resolve, 1));
    active--;
    opened.push(url);
    if (url.endsWith("/b")) throw new Error("mất mạng");
    return new Response("ok");
  });
  expect(await warmPages(0)).toBe(3);
  expect(opened).toEqual(["/a", "/b", "/c"].map((p) => `${site.url}${p}`));
});

it("không đọc được sitemap thì thôi, không báo lỗi", async () => {
  vi.stubGlobal("fetch", async () => new Response("", { status: 503 }));
  expect(await warmPages(0)).toBe(0);
});

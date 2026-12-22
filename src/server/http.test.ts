import { describe, expect, it } from "vitest";
import { clientIp, isRateLimited } from "./http";

const from = (forwarded: string) => new Request("https://x.test", { headers: { "x-forwarded-for": forwarded } });

describe("giới hạn số lần gửi", () => {
  it("lấy IP do máy chủ ghi ở cuối, bỏ qua phần người gửi tự khai", () => {
    expect(clientIp(from("1.2.3.4").headers)).toBe("1.2.3.4");
    expect(clientIp(from("9.9.9.9, 1.2.3.4").headers)).toBe("1.2.3.4");
    expect(clientIp(new Headers())).toBe("unknown");
  });
  it("đổi IP giả mỗi lần gửi vẫn bị chặn, khách khác thì không", () => {
    const results = Array.from({ length: 11 }, (_, i) => isRateLimited(from(`203.0.113.${i}, 1.2.3.4`), "test-ip"));
    expect(results).toEqual([...Array(10).fill(false), true]);
    expect(isRateLimited(from("5.6.7.8"), "test-ip")).toBe(false);
  });
});
